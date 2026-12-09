import { useEffect, useState } from 'react';
import { Route, CheckCircle2, MapPin, XCircle } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import api from '../services/api';

const WORKFLOW_STAGES = [
  'REPORTED',
  'MATCH_FOUND',
  'VERIFICATION_PENDING',
  'ADMIN_REVIEW',
  'APPROVED',
  'RECOVERED',
];

const stageIndex = (status) => {
  if (status === 'VERIFICATION_PENDING') return 2;
  if (status === 'ADMIN_REVIEW') return 3;
  if (status === 'APPROVED') return 4;
  if (status === 'RECOVERED') return 5;
  return 1;
};

export default function RecoveryTrackingPage() {
  const [recoveries, setRecoveries] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadRecoveries = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/recovery');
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

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this recovery request?')) return;
    await api.patch(`/recovery/${id}/status`, {
      recoveryStatus: 'CANCELLED',
      notes: 'Cancelled by claimant.',
    });
    loadRecoveries();
  };

  return (
    <DashboardLayout
      title="Recovery Tracking"
      subtitle="Full lifecycle from report submission through private verification, admin approval, and handover"
    >
      {loading ? (
        <div className="text-center py-14 text-slate-400 text-sm">Loading recovery requests...</div>
      ) : recoveries.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-slate-400 text-sm">
          No recovery workflows started yet. Answer verification questions on a match to begin recovery.
        </div>
      ) : (
        <div className="space-y-6">
          {recoveries.map((rec) => {
            const currentIdx = stageIndex(rec.recoveryStatus);
            const isTerminalNegative = rec.recoveryStatus === 'REJECTED' || rec.recoveryStatus === 'CANCELLED';

            return (
              <div key={rec._id} className="glass-card rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Route className="w-4 h-4 text-cyan-400" />
                      <h3 className="text-base font-bold text-white">
                        {rec.lostItemId?.itemName || 'Reported Item'}
                      </h3>
                      <StatusBadge status={rec.recoveryStatus} />
                    </div>
                    <div className="text-xs text-slate-400 flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        Handover Desk: {rec.handoverLocation}
                      </span>
                      {rec.matchId?.overallScore && (
                        <span>Match Score: {rec.matchId.overallScore}/100</span>
                      )}
                    </div>
                  </div>

                  {!isTerminalNegative && rec.recoveryStatus !== 'RECOVERED' && (
                    <button
                      onClick={() => handleCancel(rec._id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancel Request
                    </button>
                  )}
                </div>

                {/* 6-Stage Stepper */}
                {!isTerminalNegative && (
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                    {WORKFLOW_STAGES.map((stage, idx) => {
                      const done = idx <= currentIdx;
                      return (
                        <div
                          key={stage}
                          className={`p-2.5 rounded-xl border text-center ${
                            done
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                              : 'bg-slate-900/60 border-slate-800 text-slate-500'
                          }`}
                        >
                          <CheckCircle2
                            className={`w-4 h-4 mx-auto mb-1 ${done ? 'text-emerald-400' : 'text-slate-600'}`}
                          />
                          <div className="text-[10px] font-semibold leading-tight">
                            {stage.replace(/_/g, ' ')}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Timeline Log */}
                <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                  <div className="text-xs font-semibold text-slate-300">Audit Timeline</div>
                  {(rec.timeline || []).map((t, i) => (
                    <div key={i} className="text-xs flex flex-wrap items-center justify-between gap-2 text-slate-400">
                      <span>
                        <strong className="text-cyan-300">{t.stage?.replace(/_/g, ' ')}</strong> — {t.note}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {t.actor} • {new Date(t.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
