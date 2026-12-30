import { AlertTriangle, RefreshCw } from 'lucide-react';

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-brand-sage bg-white p-8 text-center sm:p-10">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-obsidian text-brand-lime">
        <Icon size={24} />
      </div>
      <h2 className="mt-4 font-bold text-brand-obsidian">{title}</h2>
      <p className="mt-1 max-w-md text-sm leading-6 text-slate-600">
        {children}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Shown instead of an empty state when loading failed, so the two are never confused. */
export function ErrorState({ title, message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center rounded-3xl border border-brand-coral/40 bg-white p-8 text-center sm:p-10"
    >
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-coralWash text-brand-coralInk">
        <AlertTriangle size={24} />
      </div>
      <h2 className="mt-4 font-bold text-brand-obsidian">{title}</h2>
      <p className="mt-1 max-w-md text-sm leading-6 text-slate-600">
        {message}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-obsidian px-4 py-2 text-sm font-bold text-brand-lime transition hover:bg-brand-obsidianHover"
      >
        <RefreshCw size={15} />
        Try again
      </button>
    </div>
  );
}
