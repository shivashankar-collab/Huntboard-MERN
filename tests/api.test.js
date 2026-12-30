import { seedIfEmpty } from '../server/seedData.js';
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { ObjectId, MongoNetworkError } from 'mongodb';
import { createApp } from '../server/app.js';
import { testDatabase } from './mongo.js';

const base = '/api/applications';
const sample = { role: '  Engineer ', company: 'Fictional', followUp: '2028-02-29' };
let db, api;
before(async () => {
  db = await testDatabase();
  api = request(createApp(db.jobs));
});
beforeEach(async () => {
  await db.jobs.deleteMany({});
});
after(async () => {
  await db?.close();
});

test('create, read, move, archive, restore and delete persist in MongoDB', async () => {
  const res = await api.post(base).send(sample).expect(201).expect('ETag', '"1"');
  const path = res.headers.location;
  const id = new ObjectId(res.body._id);
  assert.equal(path, base + '/' + id);
  assert.equal((await db.jobs.findOne({ _id: id })).role, 'Engineer');
  assert.equal(res.body.stage, 'Saved');
  const list = await api.get(base).expect(200);
  assert.deepEqual(list.body, [res.body]);
  const move = await api
    .patch(path)
    .set('If-Match', '"1"')
    .send({ stage: 'Applied' })
    .expect(200)
    .expect('ETag', '"2"');
  assert.equal(move.body.version, 2);
  assert.equal((await api.get(path)).body.stage, 'Applied');
  await api.patch(path).set('If-Match', '"2"').send({ archived: true }).expect(200);
  assert.equal((await db.jobs.findOne({ _id: id })).archived, true);
  await api.patch(path).set('If-Match', '"3"').send({ archived: false, followUp: '' }).expect(200);
  assert.equal((await api.get(path)).body.followUp, '');
  await api.delete(path).set('If-Match', '"4"').expect(204);
  assert.equal(await db.jobs.countDocuments(), 0);
  await api.get(path).expect(404);
});

test('two simultaneous writes have exactly one winner, a stale delete fails', async () => {
  const {
    headers: { location },
  } = await api.post(base).send(sample);
  const attempts = await Promise.all(
    ['Applied', 'Interview'].map((stage) =>
      api.patch(location).set('If-Match', '"1"').send({ stage }),
    ),
  );
  assert.deepEqual(attempts.map((r) => r.status).sort(), [200, 412]);
  await api.delete(location).set('If-Match', '"1"').expect(412);
  assert.equal((await db.jobs.findOne()).version, 2);
});

test('invalid input and unexpected fields never reach the collection', async () => {
  for (const change of [
    { company: '  ' },
    { role: 'x'.repeat(91) },
    { mode: 'Anywhere' },
    { stage: 'Other' },
    { salary: 5 },
    { url: 'javascript:alert(1)' },
    { url: 'https://user:pass@example.org' },
    { followUp: '2026-02-29' },
    { archived: 1 },
    { company: { $gt: '' } },
    { version: 1 },
    { _id: 'manual' },
    { notes: 'a'.repeat(3001) },
  ]) {
    const result = await api
      .post(base)
      .send({ ...sample, ...change })
      .expect(422);
    assert.ok(result.body.fields);
  }
  assert.equal(await db.jobs.countDocuments(), 0);
});

test('invalid IDs, stale preconditions, missing records and empty edits', async () => {
  const path = base + '/' + new ObjectId();
  await api.get(base + '/bad').expect(400);
  await api.get(path).expect(404);
  await api.patch(path).send({ role: 'Test' }).expect(428);
  await api.delete(path).set('If-Match', 'wrong').expect(400);
  await api.patch(path).set('If-Match', '"1"').send({}).expect(422);
  await api.patch(path).set('If-Match', '"1"').send({ $set: {} }).expect(422);
  await api.patch(path).set('If-Match', '"1"').send({ role: 'Test' }).expect(404);
  await api.delete(path).set('If-Match', '"1"').expect(404);
});
test('malformed, oversized, wrong content type, and unknown endpoint return JSON errors', async () => {
  await api.post(base).type('json').send('{').expect(400).expect('Content-Type', /json/);
  await api
    .post(base)
    .send({ notes: 'a'.repeat(50000) })
    .expect(413);
  await api.post(base).type('text').send('hi').expect(415);
  await api.get('/api/unknown').expect(404).expect('Content-Type', /json/);
});
test('database outages return 503 without internal details', async () => {
  const broken = request(
    createApp({
      find() {
        throw new MongoNetworkError('secret');
      },
    }),
  );
  const response = await broken.get(base).expect(503);
  assert.doesNotMatch(response.text, /secret/);
});

test('a client can use the single-record ETag for a conditional edit', async () => {
  const {
    headers: { location },
  } = await api.post(base).send(sample).expect(201);
  const current = await api.get(location).expect(200).expect('ETag', '"1"');
  await api
    .patch(location)
    .set('If-Match', current.headers.etag)
    .send({ notes: 'Send portfolio' })
    .expect(200)
    .expect('ETag', '"2"');
  const stored = await db.jobs.findOne();
  assert.equal(stored.notes, 'Send portfolio');
  assert.equal(stored.version, 2);
});
test('seed runs once on an empty test database and preserves existing jobs and indexes', async () => {
  assert.equal(db.jobs.dbName, 'huntboard_test');
  assert.equal(await seedIfEmpty(db.jobs), 12);
  const {
    headers: { location },
  } = await api.post(base).send(sample).expect(201);
  assert.equal(await seedIfEmpty(db.jobs), 0);
  assert.equal(await db.jobs.countDocuments(), 13);
  await api.get(location).expect(200);
  const indexes = await db.jobs.indexes();
  assert.ok(indexes.some(({ key }) => key.updatedAt === -1 && key._id === -1));
});
