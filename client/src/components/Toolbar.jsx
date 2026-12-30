import { Columns3, List, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { modes, stages, types } from '../../../shared/application.js';
import { defaults } from '../jobs.js';
import { Popover, Select } from './Primitives.jsx';

export function Toolbar({ view, setView, tab, search, setSearch, filters, setFilters, add }) {
  const change = (key, value) => setFilters((previous) => ({ ...previous, [key]: value }));
  const count = Object.keys(defaults).filter((k) => defaults[k] !== filters[k]).length;
  return (
    <div className="toolbar">
      {tab === 'Applications' && (
        <div className="segment">
          <button aria-pressed={view === 'board'} onClick={() => setView('board')}>
            <Columns3 />
            Board
          </button>
          <button aria-pressed={view === 'list'} onClick={() => setView('list')}>
            <List />
            List
          </button>
        </div>
      )}
      <div className="search">
        <Search />
        <input
          type="search"
          placeholder="Search jobs…"
          aria-label="Search jobs"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button className="icon" aria-label="Clear search" onClick={() => setSearch('')}>
            <X />
          </button>
        )}
      </div>
      <Popover
        className="filters"
        buttonClass={'btn' + (count ? ' filtered' : '')}
        label="Filters and sorting"
        trigger={
          <>
            <SlidersHorizontal />
            Filters{count > 0 && <span>{count}</span>}
          </>
        }
      >
        {(close) => (
          <>
            <Select
              label="Stage"
              options={stages}
              all="All stages"
              value={filters.stage}
              onChange={(v) => change('stage', v)}
            />
            <Select
              label="Work mode"
              options={modes}
              all="All work modes"
              value={filters.mode}
              onChange={(v) => change('mode', v)}
            />
            <Select
              label="Job type"
              options={types}
              all="All job types"
              value={filters.type}
              onChange={(v) => change('type', v)}
            />
            <label>
              Sort by
              <select value={filters.order} onChange={(e) => change('order', e.target.value)}>
                <option value="updated">
                  {tab === 'Follow-ups' ? 'Follow-up date' : 'Recently updated'}
                </option>
                {tab !== 'Follow-ups' && <option value="date">Follow-up date</option>}
                <option value="company">Company A–Z</option>
              </select>
            </label>
            <div className="actions">
              <button className="btn" onClick={() => setFilters(defaults)}>
                Reset
              </button>
              <button className="btn primary" onClick={close}>
                Done
              </button>
            </div>
          </>
        )}
      </Popover>
      {tab === 'Applications' && (
        <button className="btn primary add" onClick={() => add('Saved')}>
          <Plus />
          Add job
        </button>
      )}
    </div>
  );
}
