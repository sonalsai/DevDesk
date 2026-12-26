import React, { useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle, Check, Copy } from 'lucide-react';
import { useToast } from '@/hooks';
import { parseColor, rgbToHex } from '@/services/color';

interface ToolPanelProps {
  title: string;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/** A box with a name, buttons beside it, and a line of facts below. */
export const ToolPanel: React.FC<ToolPanelProps> = ({ title, actions, footer, children }) => (
  <section className="tool-panel" aria-label={title}>
    <div className="tool-panel-header">
      <span className="tool-panel-title">{title}</span>
      {actions && <div className="tool-panel-actions">{actions}</div>}
    </div>
    {children}
    {footer && <div className="tool-panel-footer">{footer}</div>}
  </section>
);

interface CopyButtonProps {
  text: string;
  /** What is copied, for the button and the message */
  label?: string;
  className?: string;
  /** Says only "Copy", or shows only the icon, where the label is already beside it */
  size?: 'full' | 'short' | 'icon';
}

export const CopyButton: React.FC<CopyButtonProps> = ({ text, label = '', className = 'btn-subtle', size = 'full' }) => {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const name = `Copy ${label}`.trim();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      showToast('The browser did not allow copying', 'error', 2500);
      return;
    }
    setCopied(true);
    showToast(label ? `Copied ${label}` : 'Copied to clipboard', 'success', 1500);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      className={size === 'icon' ? 'btn-icon' : `btn btn-sm ${className}`}
      onClick={copy}
      disabled={!text}
      aria-label={size === 'full' ? undefined : name}
      title={size === 'icon' ? name : undefined}
    >
      {copied ? <Check size={16} /> : <Copy size={16} />}
      {size !== 'icon' && <span>{copied ? 'Copied' : size === 'short' ? 'Copy' : name}</span>}
    </button>
  );
};

/** One result: its name, its value and a copy button. */
export const ValueRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="value-row">
    <span className="value-row-label">{label}</span>
    <code>{value || '-'}</code>
    <CopyButton text={value} label={label} size="short" />
  </div>
);

/** A control with its name above it, and its current value at the right when that helps. */
export const Field: React.FC<{ label: string; value?: string; children: React.ReactNode }> = ({ label, value, children }) => (
  <label className="field">
    <span className="field-label">
      {label}
      {value && <strong>{value}</strong>}
    </span>
    {children}
  </label>
);

interface SegmentedProps<T extends string> {
  label: string;
  options: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
  /** Shows the name above the buttons; otherwise only screen readers say it */
  showLabel?: boolean;
}

export function Segmented<T extends string>({ label, options, value, onChange, showLabel }: SegmentedProps<T>) {
  const buttons = (
    <div className="segmented" role="group" aria-label={label}>
      {(Object.keys(options) as T[]).map((key) => (
        <button key={key} type="button" className={`btn btn-sm ${key === value ? 'btn-on' : ''}`} aria-pressed={key === value} onClick={() => onChange(key)}>
          {options[key]}
        </button>
      ))}
    </div>
  );
  if (!showLabel) return buttons;
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      {buttons}
    </div>
  );
}

interface SliderProps {
  label: string;
  value: number;
  min?: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}

export const Slider: React.FC<SliderProps> = ({ label, value, min = 0, max, step = 1, unit = '', onChange }) => (
  <Field label={label} value={`${value}${unit}`}>
    <input type="range" min={min} max={max} step={step} value={value} aria-valuetext={`${value}${unit}`} onChange={(e) => onChange(Number(e.target.value))} />
  </Field>
);

interface NumberFieldProps {
  label: string;
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
}

/** Can be empty while you type. Only a number between min and max is passed on. */
export const NumberField: React.FC<NumberFieldProps> = ({ label, value, min = 1, max, onChange }) => {
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? String(value);
  const isValid = (t: string) => /^-?\d+$/.test(t) && Number(t) >= min && Number(t) <= max;
  return (
    <Field label={label}>
      <input
        type="text"
        inputMode="numeric"
        value={text}
        aria-invalid={!isValid(text)}
        title={`${min} to ${max}`}
        onChange={(e) => {
          setDraft(e.target.value);
          if (isValid(e.target.value)) onChange(Number(e.target.value));
        }}
        onBlur={() => setDraft(null)}
      />
    </Field>
  );
};

interface ColorFieldProps {
  label: string;
  /** Always a color that works, such as #2F5FE0 */
  value: string;
  onChange: (hex: string) => void;
}

/** Pick a color, or type it as HEX, rgb(), hsl() or oklch(). */
export const ColorField: React.FC<ColorFieldProps> = ({ label, value, onChange }) => {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? value;
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className="color-field">
        <input type="color" aria-label={`${label}: pick a color`} value={value} onChange={(e) => onChange(e.target.value.toUpperCase())} />
        <input
          id={id}
          type="text"
          spellCheck={false}
          value={text}
          aria-invalid={!parseColor(text)}
          onChange={(e) => {
            setDraft(e.target.value);
            const color = parseColor(e.target.value);
            if (color) onChange(rgbToHex(color));
          }}
          onBlur={() => setDraft(null)}
        />
      </div>
    </div>
  );
};

export const CheckField: React.FC<{ label: string; checked: boolean; onChange: (checked: boolean) => void }> = ({ label, checked, onChange }) => (
  <label className="check-field">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span>{label}</span>
  </label>
);

/** Shows a picture that was made here. The browser gets its memory back when the picture changes. */
export const BlobImage: React.FC<{ blob: Blob } & React.ComponentProps<'img'>> = ({ blob, alt, ...props }) => {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(blob);
    ref.current!.src = url;
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  return <img ref={ref} alt={alt} {...props} />;
};

export const ErrorNote: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="note note-error" role="status">
    <AlertTriangle size={16} aria-hidden="true" />
    <span>{children}</span>
  </p>
);
