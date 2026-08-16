import React from "react";

function cx(...parts: Array<string | false | undefined>) {
  return parts.filter(Boolean).join(" ");
}

/* ------------------------------- Button -------------------------------- */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

export function Button({
  variant = "secondary",
  className,
  disabled,
  loading,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; loading?: boolean }) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-[8px] text-[13px] font-medium px-4 py-2.5 transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]";
  const styles: Record<ButtonVariant, string> = {
    primary: "bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]",
    secondary: "bg-[var(--bg-hover)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--border-strong)]",
    ghost: "text-[var(--text-dim)] hover:text-[var(--text)] hover:bg-[var(--bg-hover)]",
    danger: "bg-transparent text-[var(--danger)] border border-[var(--danger)]/30 hover:bg-[var(--danger)]/10",
  };
  return (
    <button className={cx(base, styles[variant], className)} disabled={disabled || loading} {...rest}>
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function Spinner({ size = 14 }: { size?: number }) {
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        border: "2px solid currentColor",
        borderTopColor: "transparent",
        display: "inline-block",
        animation: "spin 0.7s linear infinite",
        opacity: 0.9,
      }}
    />
  );
}

/* -------------------------------- Card ---------------------------------- */

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx("rounded-[var(--radius)] border border-[var(--border)] bg-[var(--bg-panel)]", className)}
      {...rest}
    >
      {children}
    </div>
  );
}

/* ------------------------------- Inputs ---------------------------------- */

const fieldBase =
  "w-full rounded-[8px] bg-[var(--bg-raised)] border border-[var(--border)] px-3.5 py-2.5 text-[13.5px] text-[var(--text)] placeholder:text-[var(--text-faint)] outline-none transition-colors focus:border-[var(--accent)]";

export function Input({ className, ...rest }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(fieldBase, className)} {...rest} />;
}

export function Textarea({ className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(fieldBase, "resize-y leading-relaxed", className)} {...rest} />;
}

export function Select({ className, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx(fieldBase, "cursor-pointer", className)} {...rest}>
      {children}
    </select>
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return (
    <label className="block mono text-[11px] tracking-wider uppercase text-[var(--text-faint)] mb-1.5">
      {children}
    </label>
  );
}

/* -------------------------------- Badge ---------------------------------- */

type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger";

export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: React.ReactNode }) {
  const tones: Record<BadgeTone, string> = {
    neutral: "bg-[var(--bg-hover)] text-[var(--text-dim)] border-[var(--border)]",
    accent: "bg-[var(--accent)]/10 text-[var(--accent-soft)] border-[var(--accent)]/30",
    success: "bg-[var(--success)]/10 text-[var(--success)] border-[var(--success)]/30",
    warning: "bg-[var(--warning)]/10 text-[var(--warning)] border-[var(--warning)]/30",
    danger: "bg-[var(--danger)]/10 text-[var(--danger)] border-[var(--danger)]/30",
  };
  return (
    <span className={cx("inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium mono", tones[tone])}>
      {children}
    </span>
  );
}

/* -------------------------------- Tabs ------------------------------------ */

export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: string; label: string }[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex gap-1 border-b border-[var(--border)]">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={cx(
            "px-3.5 py-2.5 text-[13px] font-medium border-b-2 -mb-px transition-colors",
            active === t.id
              ? "border-[var(--accent)] text-[var(--text)]"
              : "border-transparent text-[var(--text-dim)] hover:text-[var(--text)]"
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/* -------------------------------- Modal ------------------------------------ */

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="fade-in w-full max-w-lg rounded-[var(--radius)] border border-[var(--border)] bg-[var(--bg-panel)] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[16px] font-semibold">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Close"
            className="text-[var(--text-dim)] hover:text-[var(--text)] text-lg leading-none"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
