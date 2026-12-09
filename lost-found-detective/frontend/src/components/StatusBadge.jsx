const STATUS_STYLES = {
  REPORTED: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  MATCH_FOUND: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  VERIFICATION_PENDING: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  ADMIN_REVIEW: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  APPROVED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  RECOVERED: 'bg-green-500/20 text-green-300 border-green-500/40',
  REJECTED: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  CANCELLED: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
  EXPIRED: 'bg-slate-600/20 text-slate-400 border-slate-600/30',
  UNCLAIMED: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  'Strong potential match': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  'Possible match': 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  'Weak match': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  'Low priority': 'bg-slate-500/15 text-slate-400 border-slate-500/30',
};

export default function StatusBadge({ status, className = '' }) {
  const style = STATUS_STYLES[status] || 'bg-slate-700/40 text-slate-300 border-slate-600/40';
  const label = String(status || 'UNKNOWN').replace(/_/g, ' ');
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style} ${className}`}
    >
      {label}
    </span>
  );
}
