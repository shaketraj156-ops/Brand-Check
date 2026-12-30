import { AlertTriangle, CheckCircle2, Clock, FileText } from 'lucide-react';

const STATUSES = {
  APPROVED: {
    label: 'Approved',
    icon: CheckCircle2,
    style: 'border-brand-sage bg-brand-sageLight text-brand-forest',
  },
  IN_REVIEW: {
    label: 'In Review',
    icon: Clock,
    style: 'border-brand-coral/30 bg-brand-coralWash text-brand-coralInk',
  },
  CHANGES_REQUESTED: {
    label: 'Changes Requested',
    icon: AlertTriangle,
    style: 'border-rose-200 bg-rose-50 text-rose-800',
  },
  DRAFT: {
    label: 'Draft',
    icon: FileText,
    style: 'border-slate-200 bg-slate-100 text-slate-700',
  },
};

export default function StatusBadge({ status }) {
  const { label, icon: Icon, style } = STATUSES[status] || STATUSES.DRAFT;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${style}`}
    >
      <Icon size={12} /> {label}
    </span>
  );
}
