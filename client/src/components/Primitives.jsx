import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

export function Dialog({ title, children, close, locked = false, small = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      aria-labelledby="dialog-title"
      className={small ? 'small' : ''}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!locked) close();
      }}
    >
      <div className="dialog-title">
        <h2 id="dialog-title">{title}</h2>
        <button type="button" className="icon" aria-label="Close" disabled={locked} onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function Popover({
  label,
  trigger,
  children,
  buttonClass = 'icon',
  className = '',
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const parent = useRef(null);
  const button = useRef(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e) => {
      if (!parent.current?.contains(e.target)) setOpen(false);
    };
    const key = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', key);
    };
  }, [open]);
  return (
    <div className={'popover ' + className} ref={parent}>
      <button
        className={buttonClass}
        aria-label={label}
        title={label}
        aria-expanded={open}
        ref={button}
        disabled={disabled}
        onClick={() => setOpen(!open)}
      >
        {trigger}
      </button>
      {open && <div className="panel">{children(() => setOpen(false))}</div>}
    </div>
  );
}

export function Select({ label, value, options, onChange, all }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {all && <option value="">{all}</option>}
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}
