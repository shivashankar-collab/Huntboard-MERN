import express from 'express';
import { ObjectId, MongoError } from 'mongodb';
import { fileURLToPath } from 'node:url';
import { createJob, changeJob } from '../shared/application.js';

function validate(schema) {
  return (req, res, next) => {
    if (!req.is('application/json'))
      return res.status(415).json({ error: 'Send application/json' });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const fields = Object.fromEntries(
        parsed.error.issues.map((i) => [i.path[0] || 'form', i.message]),
      );
      return res.status(422).json({ error: 'Check the application details.', fields });
    }
    req.validated = parsed.data;
    next();
  };
}

function requireRevision(req, res, next) {
  const revision = req.get('If-Match');
  if (!revision) return res.status(428).json({ error: 'An If-Match revision is required.' });
  if (!/^"[1-9]\d{0,9}"$/.test(revision))
    return res.status(400).json({ error: 'Invalid revision.' });
  req.version = Number(revision.slice(1, -1));
  next();
}

const missing = (res) => res.status(404).json({ error: 'Application no longer exists.' });

export function createApp(jobs) {
  const app = express();
  app.disable('x-powered-by');
  app.use(
    '/api',
    (req, res, next) => {
      res.set('Cache-Control', 'no-store');
      next();
    },
    express.json({ limit: '48kb' }),
  );
  const router = express.Router();
  router.param('id', (req, res, next, id) => {
    if (!/^[a-f0-9]{24}$/i.test(id))
      return res.status(400).json({ error: 'Invalid application ID.' });
    req.jobId = new ObjectId(id);
    next();
  });

  router.get('/', async (req, res) => {
    res.json(await jobs.find().sort({ updatedAt: -1, _id: -1 }).toArray());
  });

  router.get('/:id', async (req, res) => {
    const job = await jobs.findOne({ _id: req.jobId });
    if (!job) return missing(res);
    res.set('ETag', '"' + job.version + '"').json(job);
  });

  router.post('/', validate(createJob), async (req, res) => {
    const now = new Date();
    const job = { ...req.validated, version: 1, createdAt: now, updatedAt: now };
    const { insertedId } = await jobs.insertOne(job);
    res
      .location('/api/applications/' + insertedId)
      .set('ETag', '"1"')
      .status(201)
      .json({ ...job, _id: insertedId });
  });

  // Distinguish a stale write from a deleted job only after the atomic operation failed.
  async function writeFailed(id, res) {
    const current = await jobs.findOne({ _id: id }, { projection: { _id: 1 } });
    if (!current) return missing(res);
    return res
      .status(412)
      .json({ error: 'This application changed in another tab. Reload before editing.' });
  }

  router.patch('/:id', requireRevision, validate(changeJob), async (req, res) => {
    const updated = await jobs.findOneAndUpdate(
      { _id: req.jobId, version: req.version },
      { $set: { ...req.validated, updatedAt: new Date() }, $inc: { version: 1 } },
      { returnDocument: 'after' },
    );
    if (!updated) return writeFailed(req.jobId, res);
    res.set('ETag', '"' + updated.version + '"').json(updated);
  });

  router.delete('/:id', requireRevision, async (req, res) => {
    const result = await jobs.deleteOne({ _id: req.jobId, version: req.version });
    if (!result.deletedCount) return writeFailed(req.jobId, res);
    res.sendStatus(204);
  });

  app.use('/api/applications', router);
  app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API route.' }));
  app.use(express.static(fileURLToPath(new URL('../dist/', import.meta.url))));
  // Keep database errors and connection details out of HTTP responses.
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.type === 'entity.too.large')
      return res.status(413).json({ error: 'Request is too large.' });
    if (err.status >= 400 && err.status < 500)
      return res.status(err.status).json({ error: 'Invalid request body.' });
    if (err instanceof MongoError)
      return res.status(503).json({ error: 'Database unavailable. Try again.' });
    console.error('Unhandled request error:', err.name);
    res.status(500).json({ error: 'Unexpected server error.' });
  });
  return app;
}
