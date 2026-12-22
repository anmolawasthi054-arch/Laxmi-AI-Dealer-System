import React from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../../lib/i18n';

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-5 border-b border-slate-800/90">
      <div className="min-w-0">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-50 text-balance">{title}</h2>
        <p className="mt-1 text-sm text-slate-400 max-w-2xl leading-relaxed">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="bg-navy-950 border border-slate-800/90 rounded-xl px-6 py-12 text-center">
      <h3 className="text-base font-semibold text-slate-100">{title}</h3>
      <p className="mt-1.5 text-sm text-slate-400 max-w-md mx-auto leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-4 py-2 text-sm font-semibold bg-gold-500 text-navy-950 rounded-lg hover:bg-gold-400 transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/80 backdrop-blur-sm p-4 overflow-y-auto print:bg-white print:p-0 print:static">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`w-full ${maxWidth} bg-navy-950 border border-slate-700/80 rounded-xl my-auto max-h-[90vh] flex flex-col print:border-0 print:max-h-none print:bg-white print:text-slate-900`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-800 shrink-0 print:hidden">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-slate-50">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto flex-1 print:overflow-visible print:p-0">{children}</div>
      </div>
    </div>
  );
}

export function StatusText({ status, label }: { status: string; label?: string }) {
  const { statusText } = useLanguage();
  const s = status.toLowerCase();
  let colorClass = 'text-slate-300';
  if (
    s === 'verified' ||
    s === 'approved' ||
    s === 'active' ||
    s === 'active_paid' ||
    s === 'converted' ||
    s === 'completed' ||
    s === 'resolved' ||
    s === 'granted' ||
    s === 'using_daily'
  ) {
    colorClass = 'text-emerald-400';
  } else if (
    s === 'pending' ||
    s === 'pending_approval' ||
    s === 'awaiting_approval' ||
    s === 'awaiting_verification' ||
    s === 'expiring_soon' ||
    s === 'renewal_pending' ||
    s === 'in_progress' ||
    s === 'requested' ||
    s === 'medium'
  ) {
    colorClass = 'text-gold-400';
  } else if (
    s === 'rejected' ||
    s === 'expired' ||
    s === 'refunded' ||
    s === 'failed' ||
    s === 'lost' ||
    s === 'opted_out' ||
    s === 'do_not_contact' ||
    s === 'urgent' ||
    s === 'high' ||
    s === 'churned' ||
    s === 'stalled'
  ) {
    colorClass = 'text-rose-400';
  } else if (s === 'qualified' || s === 'interested' || s === 'demo_sent' || s === 'trial_active' || s === 'trial') {
    colorClass = 'text-sky-400';
  }

  const text = label ?? statusText(status);
  return <span className={`font-medium whitespace-nowrap ${colorClass}`}>{text}</span>;
}

export function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-slate-300 mb-1.5">
        {label}
        {required && <span className="text-gold-400 ml-0.5">*</span>}
      </span>
      {children}
      {hint && <span className="block text-xs text-slate-500 mt-1">{hint}</span>}
    </label>
  );
}

export const inputClass =
  'w-full rounded-lg border border-slate-700/90 bg-obsidian px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-gold-500/30 focus:border-gold-500 transition-colors';

export const btnPrimaryClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-gold-500 text-navy-950 hover:bg-gold-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer';

export const btnSecondaryClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-700/90 bg-navy-900 text-slate-100 hover:bg-navy-800 hover:border-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer';

export const btnDangerClass =
  'inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-500/30 bg-rose-950/40 text-rose-300 hover:bg-rose-900/50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer';
