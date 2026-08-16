import React, { createContext, useCallback, useContext, useState } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6 border border-dashed border-[var(--border)] rounded-[var(--radius)]">
      <h3 className="text-[15px] font-semibold text-[var(--text)] mb-1.5">{title}</h3>
      {description && <p className="text-[13px] text-[var(--text-dim)] max-w-sm mb-4">{description}</p>}
      {action}
    </div>
  );
}

const STEP_INTERVAL_MS = 1400;

/** Cycles through short, honest status lines instead of a fake progress bar (directive §26). */
export function LoadingState({ steps }: { steps: string[] }) {
  const [i, setI] = useState(0);
  React.useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, steps.length - 1)), STEP_INTERVAL_MS);
    return () => clearInterval(t);
  }, [steps.length]);
  return (
    <div className="flex flex-col items-center justify-center py-14 gap-3 fade-in">
      <span
        style={{
          width: 22,
          height: 22,
          borderRadius: "50%",
          border: "2.5px solid var(--border-strong)",
          borderTopColor: "var(--accent)",
          display: "inline-block",
          animation: "spin 0.8s linear infinite",
        }}
      />
      <p className="mono text-[12px] text-[var(--text-dim)]">{steps[i]}</p>
    </div>
  );
}

export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-[var(--bg-hover)] ${className}`} />;
}

/* --------------------------------- Toast ----------------------------------- */

type ToastTone = "default" | "success" | "error";
interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

const ToastContext = createContext<{ push: (message: string, tone?: ToastTone) => void }>({
  push: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = useCallback((message: string, tone: ToastTone = "default") => {
    const id = crypto.randomUUID();
    setItems((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 3200);
  }, []);

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2">
        {items.map((t) => (
          <div
            key={t.id}
            className={`fade-in mono text-[12.5px] rounded-[8px] border px-3.5 py-2.5 shadow-lg ${
              t.tone === "success"
                ? "bg-[var(--success)]/10 border-[var(--success)]/30 text-[var(--success)]"
                : t.tone === "error"
                ? "bg-[var(--danger)]/10 border-[var(--danger)]/30 text-[var(--danger)]"
                : "bg-[var(--bg-panel)] border-[var(--border)] text-[var(--text)]"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
