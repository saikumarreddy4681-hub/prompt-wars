import { useEffect, useState } from 'react';
import { ShieldCheck, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import api from '../services/api';

export default function AdminVerificationsPage() {
  const [verifications, setVerifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadVerifications = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/verifications');
      setVerifications(data.verifications || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVerifications();
  }, []);

  const handleDecision = async (id, decision) => {
    const adminNotes = window.prompt(
      `Enter review notes for ${decision}:`,
      decision === 'APPROVED' ? 'Ownership details verified by administrator.' : 'Insufficient ownership match.'
    );
    if (adminNotes === null) return;
    await api.patch(`/admin/verifications/${id}`, { decision, adminNotes });
    loadVerifications();
  };

  return (
    <DashboardLayout
      title="Verification Requests"
      subtitle="Inspect private claimant answers and approve or reject ownership claims"
    >
      {loading ? (
        <div className="py-14 text-center text-xs text-[#94A3B8]">Loading verification requests...</div>
      ) : verifications.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-xs text-[#94A3B8]">
          No verification sessions recorded yet.
        </div>
      ) : (
        <div className="space-y-4">
          {verifications.map((v) => (
            <div key={v._id} className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
                    <span className="text-sm font-bold text-[#F8FAFC]">
                      {v.matchId?.lostItemId?.itemName || 'Lost Item'} ↔{' '}
                      {v.matchId?.foundItemId?.itemName || 'Found Item'}
                    </span>
                    <StatusBadge status={v.verificationResult} />
                  </div>
                  <p className="text-xs text-[#94A3B8]">
                    Claimant: {v.claimantId?.name} ({v.claimantId?.registrationNumber || v.claimantId?.email})
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-xl font-extrabold text-[#22D3EE] font-display">
                      {v.consistencyScore}/100
                    </div>
                    <div className="text-[11px] text-[#94A3B8]">Consistency Score</div>
                  </div>

                  {v.status !== 'ADMIN_APPROVED' && v.status !== 'ADMIN_REJECTED' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleDecision(v._id, 'APPROVED')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#22C55E]/20 border border-[#22C55E]/40 text-[#22C55E] text-xs font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        onClick={() => handleDecision(v._id, 'REJECTED')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {v.privateAnswers?.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[#080D1B]/80 border border-slate-800 text-xs space-y-1.5">
                  <div className="font-semibold text-[#8B5CF6]">Private Answers Submitted by Claimant:</div>
                  {v.privateAnswers.map((a, idx) => (
                    <div key={idx} className="text-slate-300">
                      <span className="text-slate-500">{a.questionId}:</span> {a.answer}
                    </div>
                  ))}
                </div>
              )}

              <div className="text-xs text-[#94A3B8]">{v.aiRecommendation}</div>

              {v.flaggedInconsistencies?.length > 0 && (
                <div className="text-xs text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  {v.flaggedInconsistencies.join(' ')}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
