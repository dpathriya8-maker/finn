"use client";

/** A whole row you can tap, with a switch on the right. Large touch target; the row text is its accessible name. */
export function SwitchRow({
  label,
  hint,
  checked,
  onChange,
  ariaLabel,
  dim = false,
  tag,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  /** What a screen reader says instead of the visible text, when the visible text alone would leave "on" ambiguous. */
  ariaLabel?: string;
  /** The row is switched off and shown grey, with `tag` beside the name. */
  dim?: boolean;
  tag?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={`flex min-h-14 w-full items-center justify-between gap-4 px-4 py-2 text-left ${dim ? "bg-backdrop" : ""}`}
    >
      <span className="min-w-0">
        <span className={`block text-sm font-medium ${dim ? "text-ink-faint" : ""}`}>
          {label}
          {tag && <span className="ml-2 rounded-full bg-line px-1.5 py-0.5 text-xs font-medium text-ink-soft">{tag}</span>}
        </span>
        {hint && <span className="block text-xs leading-5 text-ink-faint">{hint}</span>}
      </span>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors motion-reduce:transition-none ${
          checked ? "bg-accent-bg" : "bg-line"
        }`}
      >
        <span
          className={`absolute size-5 rounded-full shadow-card transition-transform motion-reduce:transition-none ${
            checked ? "translate-x-6 bg-on-accent" : "translate-x-1 bg-ink-faint"
          }`}
        />
      </span>
    </button>
  );
}

/** A labelled slider with its current value, its range and its default shown, so nothing is a guess. */
export function RangeSetting({
  id,
  label,
  unit,
  min,
  max,
  step,
  value,
  defaultValue,
  hint,
  onChange,
}: {
  id: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
  defaultValue: number;
  hint: string;
  onChange: (next: number) => void;
}) {
  return (
    <div className="px-4 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <output htmlFor={id} className="text-base font-semibold tabular-nums">
          {value}
          {unit}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={`${value}${unit}`}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1 h-11 w-full accent-[var(--accent)]"
      />
      <div className="flex justify-between text-xs tabular-nums text-ink-faint">
        <span>
          {min}
          {unit}
        </span>
        <span>
          default {defaultValue}
          {unit}
        </span>
        <span>
          {max}
          {unit}
        </span>
      </div>
      <p className="mt-2 text-xs leading-5 text-ink-soft">{hint}</p>
    </div>
  );
}
