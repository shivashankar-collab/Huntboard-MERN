import { useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowUpRight,
  Bookmark,
  CalendarDays,
  Check,
  CircleCheckBig,
  Clock3,
  Ellipsis,
  FileText,
  MapPin,
  MessagesSquare,
  Pencil,
  Plus,
  Send,
  Trash2,
  Trophy,
} from 'lucide-react';
import { stages, localDay } from '../../../shared/application.js';
import { dayLabel } from '../jobs.js';
import { Brand } from './Brand.jsx';
import { Popover } from './Primitives.jsx';

const symbols = { Saved: Bookmark, Applied: Send, Interview: MessagesSquare, Offer: Trophy };

function JobOptions({ job, actions }) {
  return (
    <Popover
      label={'Options for ' + job.company + ' ' + job.role}
      trigger={<Ellipsis />}
      disabled={actions.busy}
    >
      {(close) => {
        const run = (callback) => () => {
          close();
          callback();
        };
        return (
          <>
            <button onClick={run(() => actions.edit(job))}>
              <Pencil />
              Edit application
            </button>
            {!job.archived && (
              <>
                <p className="menu-label">Move to</p>
                {stages.map((stage) => {
                  const Icon = symbols[stage];
                  return (
                    <button
                      key={stage}
                      disabled={job.stage === stage}
                      onClick={run(() => actions.move(job, stage))}
                    >
                      <Icon />
                      {stage}
                      {job.stage === stage && <Check />}
                    </button>
                  );
                })}
              </>
            )}
            <hr />
            {job.followUp && !job.archived && (
              <button onClick={run(() => actions.complete(job))}>
                <CircleCheckBig />
                Complete follow-up
              </button>
            )}
            <button onClick={run(() => actions.archive(job))}>
              {job.archived ? <ArchiveRestore /> : <Archive />}
              {job.archived ? 'Restore' : 'Archive'}
            </button>
            <button className="danger" onClick={run(() => actions.remove(job))}>
              <Trash2 />
              Delete
            </button>
          </>
        );
      }}
    </Popover>
  );
}

function JobDate({ job, today }) {
  if (job.followUp && !job.archived) {
    const status = job.followUp < today ? 'late' : job.followUp === today ? 'today' : '';
    return (
      <span className={'job-date ' + status} title={'Follow up on ' + job.followUp}>
        <CalendarDays />
        {status === 'late' ? 'Overdue · ' : ''}
        {dayLabel(job.followUp, today)}
      </span>
    );
  }
  const day = localDay(new Date(job.updatedAt));
  const label = dayLabel(day, today);
  return (
    <span className="job-date" title={'Last updated ' + day}>
      <Clock3 />
      Updated {label === 'Today' ? 'today' : label}
    </span>
  );
}

function JobTitle({ job, edit }) {
  return (
    <button className="job-title" onClick={() => edit(job)}>
      <Brand company={job.company} />
      <span className="names">
        <strong title={job.role}>{job.role}</strong>
        <span>{job.company}</span>
      </span>
    </button>
  );
}

function Card({ job, actions, today, drag, setDrag }) {
  return (
    <article
      className={'card ' + (drag === job ? 'dragging' : '')}
      draggable={!actions.busy}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', job._id);
        setDrag(job);
      }}
      onDragEnd={() => setDrag(null)}
    >
      <div className="card-top">
        <JobTitle job={job} edit={actions.edit} />
        <JobOptions job={job} actions={actions} />
      </div>
      {job.location && (
        <div className="location">
          <MapPin size={15} />
          <span>{job.location}</span>
        </div>
      )}
      <div className="tags">
        <span>{job.mode}</span>
        <span>{job.type}</span>
      </div>
      <div className="card-foot">
        <JobDate job={job} today={today} />
        <div className="extras">
          {job.notes && (
            <button
              className="icon"
              title="View notes"
              aria-label={'Notes for ' + job.company}
              onClick={() => actions.edit(job)}
            >
              <FileText />
            </button>
          )}
          {job.url && (
            <a
              className="icon"
              aria-label={'Open ' + job.company + ' job link'}
              title="Open job link"
              href={job.url}
              target="_blank"
              rel="noreferrer"
              draggable="false"
            >
              <ArrowUpRight />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function Board({ jobs, actions, today, stageFilter }) {
  const [drag, setDrag] = useState(null);
  const [target, setTarget] = useState('');
  const clear = () => {
    setTarget('');
    setDrag(null);
  };
  return (
    <div className="board">
      {stages
        .filter((stage) => !stageFilter || stage === stageFilter)
        .map((stage) => {
          const items = jobs.filter((j) => j.stage === stage);
          const Icon = symbols[stage];
          return (
            <section
              key={stage}
              aria-label={stage}
              className={'lane ' + stage + (target === stage ? ' drop' : '')}
              onDragOver={(e) => {
                if (drag) {
                  e.preventDefault();
                  setTarget(stage);
                }
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setTarget('');
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (drag && drag.stage !== stage) actions.move(drag, stage);
                clear();
              }}
            >
              <div className="lane-header">
                <span className="stage-icon">
                  <Icon />
                </span>
                <h2>{stage}</h2>
                <span className="count">{items.length}</span>
                <button
                  className="icon"
                  aria-label={'Add to ' + stage}
                  onClick={() => actions.add(stage)}
                >
                  <Plus />
                </button>
              </div>
              {items.map((job) => (
                <Card
                  key={job._id}
                  {...{ job, actions, today, drag }}
                  setDrag={(job) => (job ? setDrag(job) : clear())}
                />
              ))}
              <button className="add-here" onClick={() => actions.add(stage)}>
                <Plus size={16} />
                Add job
              </button>
            </section>
          );
        })}
    </div>
  );
}

export function List({ jobs, actions, today, tab }) {
  return (
    <section className="list" aria-label="Application list">
      {jobs.map((job) => (
        <article key={job._id} className={'row ' + job.stage}>
          <JobTitle job={job} edit={actions.edit} />
          <span className="stage-chip">{job.stage}</span>
          <div className="location">
            <MapPin size={15} />
            <span>{[job.location, job.mode].filter(Boolean).join(' · ')}</span>
          </div>
          <JobDate job={job} today={today} />
          {tab === 'Follow-ups' && (
            <button disabled={actions.busy} className="btn" onClick={() => actions.complete(job)}>
              <Check />
              Done
            </button>
          )}
          {tab === 'Archive' && (
            <button disabled={actions.busy} className="btn" onClick={() => actions.archive(job)}>
              <ArchiveRestore />
              Restore
            </button>
          )}
          <JobOptions job={job} actions={actions} />
        </article>
      ))}
    </section>
  );
}
