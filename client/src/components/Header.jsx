import {
  Archive,
  Bell,
  BriefcaseBusiness,
  CalendarClock,
  CircleHelp,
  Download,
  MessagesSquare,
  Trophy,
} from 'lucide-react';
import { isDue, exportJobs } from '../jobs.js';
import mark from '../mark.svg';

const links = { Applications: BriefcaseBusiness, 'Follow-ups': CalendarClock, Archive };
function total(count, word) {
  return count + ' ' + word + (count === 1 ? '' : 's');
}

export function Header({ tab, navigate, jobs, today, help }) {
  const active = jobs.filter((j) => !j.archived);
  const due = jobs.filter((j) => isDue(j, today)).length;
  const scheduled = active.filter((j) => j.followUp).length;
  const interviews = active.filter((j) => j.stage === 'Interview').length;
  const offers = active.filter((j) => j.stage === 'Offer').length;
  return (
    <>
      <header>
        <div className="wrap topbar">
          <button className="wordmark" onClick={() => navigate('Applications')}>
            <img src={mark} alt="" />
            Huntboard
          </button>
          <nav>
            {Object.entries(links).map(([label, Icon]) => (
              <button
                key={label}
                aria-current={label === tab ? 'page' : undefined}
                onClick={() => navigate(label)}
              >
                <Icon />
                {label}
                {label === 'Follow-ups' && !!due && <span>{due}</span>}
              </button>
            ))}
          </nav>
          <div className="utilities">
            <button
              title="Export all jobs as CSV"
              aria-label="Export all jobs as CSV"
              disabled={!jobs.length}
              onClick={() => exportJobs(jobs)}
            >
              <Download />
              <span>Export</span>
            </button>
            <button className="icon" aria-label="Help" title="Help" onClick={help}>
              <CircleHelp />
            </button>
          </div>
        </div>
      </header>
      <div className="hero">
        <div className="wrap">
          <h1>{tab === 'Applications' ? 'Job applications' : tab}</h1>
          <div className="metrics">
            {tab === 'Applications' ? (
              <>
                <span>
                  <BriefcaseBusiness />
                  {total(active.length, 'job')}
                </span>
                <span>
                  <MessagesSquare />
                  {total(interviews, 'interview')}
                </span>
                <span>
                  <Trophy />
                  {total(offers, 'offer')}
                </span>
              </>
            ) : tab === 'Follow-ups' ? (
              <>
                <span>
                  <CalendarClock />
                  {scheduled} scheduled
                </span>
                <span>
                  <Bell />
                  {due} due
                </span>
              </>
            ) : (
              <span>
                <Archive />
                {total(jobs.length - active.length, 'archived job')}
              </span>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
