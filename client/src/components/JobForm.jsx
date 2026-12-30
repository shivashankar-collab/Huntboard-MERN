import { useState } from 'react';
import { ArrowUpRight, Trash2 } from 'lucide-react';
import { application, blankJob, stages, modes, types } from '../../../shared/application.js';
import { Dialog, Select } from './Primitives.jsx';

export function JobForm({ job, stage, close, save, remove, busy, error }) {
  const [values, setValues] = useState(() =>
    job
      ? Object.fromEntries(Object.keys(blankJob).map((key) => [key, job[key]]))
      : { ...blankJob, stage },
  );
  const [invalid, setInvalid] = useState({});
  const change = (key, value) => {
    setValues((old) => ({ ...old, [key]: value }));
    setInvalid((old) => ({ ...old, [key]: null }));
  };
  function submit(event) {
    event.preventDefault();
    const parsed = application.safeParse(values);
    if (!parsed.success) {
      const errors = Object.fromEntries(parsed.error.issues.map((i) => [i.path[0], i.message]));
      setInvalid(errors);
      event.currentTarget.elements.namedItem(Object.keys(errors)[0])?.focus();
      return;
    }
    save(job, parsed.data);
  }
  function input(key, label, placeholder, options = {}) {
    const message = invalid[key] || error?.fields?.[key];
    return (
      <label>
        {label}
        <input
          name={key}
          value={values[key]}
          placeholder={placeholder}
          maxLength={90}
          onChange={(e) => change(key, e.target.value)}
          aria-invalid={!!message}
          {...options}
        />
        {message && <span role="alert">{message}</span>}
      </label>
    );
  }
  return (
    <Dialog title={job ? 'Edit application' : 'Add application'} close={close} locked={busy}>
      <form noValidate onSubmit={submit}>
        <fieldset disabled={busy} className="form-grid">
          {input('company', 'Company *', 'e.g. Acme', { required: true })}
          {input('role', 'Job title *', 'e.g. Software Engineer', { required: true })}
          <Select
            label="Stage"
            value={values.stage}
            options={stages}
            onChange={(v) => change('stage', v)}
          />
          {input('location', 'Location', 'City or region')}
          <Select
            label="Work mode"
            value={values.mode}
            options={modes}
            onChange={(v) => change('mode', v)}
          />
          <Select
            label="Job type"
            value={values.type}
            options={types}
            onChange={(v) => change('type', v)}
          />
          {input('salary', 'Compensation', 'e.g. ₹8–10 LPA', { maxLength: 50 })}
          {input('followUp', 'Follow-up date', '', { type: 'date' })}
          <div className="wide">
            {input('url', 'Job link', 'https://…', { type: 'url', maxLength: 2048 })}
            {job?.url && (
              <a className="inline-link" href={job.url} target="_blank" rel="noreferrer">
                Open saved link <ArrowUpRight size={14} />
              </a>
            )}
          </div>
          <label className="wide">
            Notes
            <textarea
              name="notes"
              rows="3"
              placeholder="Contacts, interview details, next steps…"
              maxLength={3000}
              value={values.notes}
              onChange={(e) => change('notes', e.target.value)}
            />
          </label>
        </fieldset>
        {error && <p role="alert">{error.message}</p>}
        <div className="actions">
          {job && (
            <button
              disabled={busy}
              className="icon danger"
              type="button"
              aria-label="Delete application"
              onClick={() => remove(job)}
            >
              <Trash2 />
            </button>
          )}
          <button disabled={busy} type="button" className="btn" onClick={close}>
            Cancel
          </button>
          <button disabled={busy} className="btn primary">
            {busy ? 'Saving…' : job ? 'Save changes' : 'Add application'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
