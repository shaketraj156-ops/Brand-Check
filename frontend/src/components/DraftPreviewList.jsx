import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import StatusBadge from './StatusBadge';

/** Compact list of links used on the creator and reviewer dashboards. */
export default function DraftPreviewList({ drafts }) {
  return (
    <ul className="divide-y divide-brand-line rounded-2xl border border-brand-line">
      {drafts.map((draft) => (
        <li key={draft.id}>
          <Link
            to={`/drafts/${draft.id}`}
            className="flex items-center gap-3 rounded-2xl px-4 py-3.5 transition hover:bg-brand-paper"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-brand-obsidian">
                {draft.title}
              </span>
              <span className="mt-0.5 block text-xs text-brand-muted">
                {draft.creator?.name
                  ? `${draft.creator.name}, updated `
                  : 'Updated '}
                {new Date(draft.updatedAt).toLocaleDateString()}
              </span>
            </span>
            <StatusBadge status={draft.status} />
            <ChevronRight size={16} className="shrink-0 text-brand-muted" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
