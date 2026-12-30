import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, SearchX, X } from 'lucide-react';
import { localDay } from '../../shared/application.js';
import { api } from './jobApi.js';
import { defaults, selectJobs } from './jobs.js';
import { Board, List } from './components/Board.jsx';
import { Header } from './components/Header.jsx';
import { JobForm } from './components/JobForm.jsx';
import { Dialog } from './components/Primitives.jsx';
import { Toolbar } from './components/Toolbar.jsx';

export default function App() {
  const [jobs, setJobs] = useState([]);
  const [loadState, setLoadState] = useState('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState(null);
  const [tab, setTab] = useState('Applications');
  const [view, setView] = useState('board');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState(defaults);
  const [today, setToday] = useState(() => localDay());

  const load = useCallback(async () => {
    setLoadState('loading');
    setError(null);
    try {
      setJobs(await api.list());
      setLoadState('ready');
    } catch (err) {
      setError(err);
      setLoadState('failed');
    }
  }, []);
  useEffect(() => {
    load();
    const timer = setInterval(() => setToday(localDay()), 30000);
    return () => clearInterval(timer);
  }, [load]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 3200);
    return () => clearTimeout(timer);
  }, [notice]);

  const visible = selectJobs(jobs, tab, search, filters);
  const filtered = search || filters.mode || filters.type || filters.stage;
  function reset() {
    setSearch('');
    setFilters(defaults);
  }
  function navigate(name) {
    reset();
    setTab(name);
  }
  function open(data) {
    setError(null);
    setModal(data);
  }
  function close() {
    open(null);
  }

  async function mutate(action, job, values, message) {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice('');
    try {
      const result =
        action === 'create'
          ? await api.create(values)
          : action === 'edit'
            ? await api.edit(job, values)
            : await api.remove(job);
      setJobs((old) => [...(result ? [result] : []), ...old.filter((j) => j._id !== job?._id)]);
      if (action === 'create') reset();
      setModal(null);
      setNotice(message);
    } catch (err) {
      if ([404, 412].includes(err.status)) setModal(null);
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  const actions = {
    busy,
    add: (stage) => open({ kind: 'form', stage }),
    edit: (job) => open({ kind: 'form', job }),
    remove: (job) => open({ kind: 'delete', job }),
    save: (job, values) =>
      mutate(job ? 'edit' : 'create', job, values, job ? 'Changes saved' : 'Application added'),
    move: (job, stage) => mutate('edit', job, { stage }, 'Moved to ' + stage),
    archive: (job) =>
      mutate(
        'edit',
        job,
        { archived: !job.archived },
        job.archived ? 'Application restored' : 'Application archived',
      ),
    complete: (job) => mutate('edit', job, { followUp: '' }, 'Follow-up completed'),
  };

  const board = tab === 'Applications' && view === 'board';
  return (
    <>
      <Header {...{ tab, navigate, jobs, today }} help={() => open({ kind: 'help' })} />
      <main className="wrap">
        {import.meta.env.MODE === 'demo' && (
          <div className="demo">Interactive demo · Changes last until you reload.</div>
        )}
        {error && !modal && (
          <div className="error" role="alert">
            <AlertCircle />
            {error.message}
            <button className="btn" onClick={load}>
              Reload
            </button>
          </div>
        )}
        {loadState === 'loading' && <p role="status">Loading applications…</p>}
        {loadState === 'ready' && (
          <>
            <Toolbar
              {...{ view, setView, tab, search, setSearch, filters, setFilters, add: actions.add }}
            />
            {!visible.length && (filtered || !board) ? (
              <div className="empty">
                <SearchX />
                <h2>
                  {filtered
                    ? 'No matching jobs'
                    : tab === 'Archive'
                      ? 'No archived jobs'
                      : tab === 'Follow-ups'
                        ? 'No follow-ups scheduled'
                        : 'No applications yet'}
                </h2>
                {filtered ? (
                  <button className="btn" onClick={reset}>
                    Clear search and filters
                  </button>
                ) : tab !== 'Applications' ? (
                  <button className="btn" onClick={() => navigate('Applications')}>
                    Back to applications
                  </button>
                ) : (
                  <p>Use Add job to track your first application.</p>
                )}
              </div>
            ) : board ? (
              <Board jobs={visible} {...{ actions, today }} stageFilter={filters.stage} />
            ) : (
              <List jobs={visible} {...{ actions, today, tab }} />
            )}
          </>
        )}
      </main>
      {modal?.kind === 'form' && (
        <JobForm
          {...{
            job: modal.job,
            stage: modal.stage,
            close,
            busy,
            error,
            save: actions.save,
            remove: actions.remove,
          }}
        />
      )}
      {modal?.kind === 'delete' && (
        <Dialog title="Delete application?" close={close} small locked={busy}>
          <p>
            This permanently deletes {modal.job.role} at {modal.job.company} and its notes.
          </p>
          {error && <p role="alert">{error.message}</p>}
          <div className="actions">
            <button className="btn" disabled={busy} onClick={close}>
              Cancel
            </button>
            <button
              className="btn destructive"
              disabled={busy}
              onClick={() => mutate('remove', modal.job, null, 'Application deleted')}
            >
              Delete permanently
            </button>
          </div>
        </Dialog>
      )}
      {modal?.kind === 'help' && (
        <Dialog title="Using Huntboard" close={close} small>
          <p>
            <b>Add a job</b> with a company and title. Select the title to change details or add
            notes.
          </p>
          <p>
            <b>Move a job</b> by dragging it to another stage or using its three-dot menu. That menu
            also lets you archive a job.
          </p>
          <p>
            <b>Set a follow-up</b> by choosing a date in the form. The badge counts jobs due today
            or earlier. Done clears the date.
          </p>
          <p>
            <b>Export</b> downloads every job, including the archive, as a CSV file.
          </p>
          <div className="actions">
            <button className="btn primary" onClick={close}>
              Got it
            </button>
          </div>
        </Dialog>
      )}
      {notice && (
        <div role="status" className="toast">
          <CheckCircle2 />
          {notice}
          <button aria-label="Dismiss" className="icon" onClick={() => setNotice('')}>
            <X />
          </button>
        </div>
      )}
    </>
  );
}
