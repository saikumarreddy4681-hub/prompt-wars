import { useEffect, useState } from 'react';
import { CheckCircle2, PackageCheck, XCircle, Route } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import api from '../services/api';

export default function AdminRecoveryPage() {
  const [recoveries, setRecoveries] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadRecoveries = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/recovery');
      setRecoveries(data.recoveries || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecoveries();
  }, []);

  const updateStatus = async (id, status) => {
    const note = window.prompt(`Enter administrator decision note for ${status}:`, `${status} by administrator.`);
    if (note === null) return;
    await api.patch(`/admin/recovery/${id}`, { recoveryStatus: status, notes: note });
    loadRecoveries();
  };

  return (
    <DashboardLayout
      title="Recovery Management"
      subtitle="Approve verified handovers, reject invalid claims, and record completed recoveries"
    >
      {loading ? (
        <div className="py-14 text-center text-xs text-[#94A3B8]">Loading recovery requests...</div>
      ) : recoveries.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-xs text-[#94A3B8]">
          No recovery requests recorded yet.
        </div>
      ) : (
        <div className="space-y-4">
          {recoveries.map((rec) => (
            <div key={rec._id} className="glass-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <Route className="w-4 h-4 text-[#22D3EE]" />
                  <span className="text-sm font-bold text-[#F8FAFC]">{rec.lostItemId?.itemName}</span>
                  <StatusBadge status={rec.recoveryStatus} />
                </div>
                <p className="text-xs text-[#94A3B8]">
                  Claimant: {rec.requestedBy?.name} ({rec.requestedBy?.email}) • Handover: {rec.handoverLocation}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {rec.recoveryStatus !== 'APPROVED' && rec.recoveryStatus !== 'RECOVERED' && (
                  <button
                    onClick={() => updateStatus(rec._id, 'APPROVED')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#22C55E]/20 border border-[#22C55E]/40 text-[#22C55E] text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve
                  </button>
                )}
                {rec.recoveryStatus !== 'RECOVERED' && (
                  <button
                    onClick={() => updateStatus(rec._id, 'RECOVERED')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#22D3EE]/20 border border-[#22D3EE]/40 text-[#22D3EE] text-xs font-semibold cursor-pointer"
                  >
                    <PackageCheck className="w-3.5 h-3.5" />
                    Mark Recovered
                  </button>
                )}
                {rec.recoveryStatus !== 'REJECTED' && rec.recoveryStatus !== 'RECOVERED' && (
                  <button
                    onClick={() => updateStatus(rec._id, 'REJECTED')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
