import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-[4px] border border-line bg-surface px-3 text-sm text-fg transition-[border-color,box-shadow] placeholder:text-subtle hover:border-subtle focus:border-fg focus:ring-2 focus:ring-signal/25 focus:outline-none disabled:opacity-60 aria-invalid:border-danger";

interface Wrap {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string;
  className?: string;
}

function Shell({ id, label, hint, error, className, children }: Wrap & { id: string; children: ReactNode }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label htmlFor={id} className="sign-label block text-muted">
          {label}
        </label>
      )}
      {children}
      {error ? <p className="text-xs font-medium text-danger">{error}</p> : hint ? <p className="text-xs text-subtle">{hint}</p> : null}
    </div>
  );
}

export function Input({ label, hint, error, className, ...props }: InputHTMLAttributes<HTMLInputElement> & Wrap) {
  const auto = useId();
  const id = props.id ?? auto;
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className}>
      <input id={id} aria-invalid={error ? true : undefined} className={cn(control, "h-9")} {...props} />
    </Shell>
  );
}

export function Textarea({ label, hint, error, className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & Wrap) {
  const auto = useId();
  const id = props.id ?? auto;
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className}>
      <textarea id={id} rows={3} className={cn(control, "resize-y py-2 leading-relaxed")} {...props} />
    </Shell>
  );
}

export function Select({ label, hint, error, className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & Wrap) {
  const auto = useId();
  const id = props.id ?? auto;
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className}>
      <select id={id} className={cn(control, "h-9 pr-8")} {...props}>
        {children}
      </select>
    </Shell>
  );
}

/** Pill-style single choice (interview type, mode, duration...) */
export function Segmented<T extends string | number>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; style?: React.CSSProperties }[];
  label?: string;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && <p className="sign-label text-muted">{label}</p>}
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={String(o.value)}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(o.value)}
              style={o.style}
              className={cn(
                "h-8 rounded-[4px] border px-3 text-[13px] font-medium transition-colors",
                o.style
                  ? active
                    ? "border-[var(--l)] bg-[var(--l)] text-[var(--on-l)]"
                    : "border-line bg-surface text-muted hover:border-[var(--l)] hover:text-fg"
                  : active
                    ? "border-fg bg-fg text-bg"
                    : "border-line bg-surface text-muted hover:border-subtle hover:text-fg"
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
