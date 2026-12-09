import { useEffect, useState } from 'react';
import { GitMerge, ShieldCheck, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import api from '../services/api';

export default function AdminMatchesPage() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadMatches = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/matches');
      setMatches(data.matches || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMatches();
  }, []);

  const updateMatch = async (matchId, verificationStatus) => {
    await api.patch(`/admin/matches/${matchId}`, { verificationStatus });
    loadMatches();
  };

  return (
    <DashboardLayout
      title="AI Matches Management"
      subtitle="Review candidate similarity explanations and approve or reject AI match suggestions"
    >
      {loading ? (
        <div className="py-14 text-center text-xs text-[#94A3B8]">Loading AI matches...</div>
      ) : matches.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-xs text-[#94A3B8]">
          No matches generated yet.
        </div>
      ) : (
        <div className="space-y-4">
          {matches.map((m) => (
            <div key={m._id} className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <GitMerge className="w-4 h-4 text-[#22D3EE]" />
                    <span className="text-sm font-bold text-[#F8FAFC]">
                      {m.lostItemId?.itemName} ↔ {m.foundItemId?.itemName}
                    </span>
                    <StatusBadge status={m.classification} />
                    <StatusBadge status={m.verificationStatus} />
                  </div>
                  <p className="text-xs text-[#94A3B8]">
                    Lost: {m.lostItemId?.lastSeenLocation} • Found: {m.foundItemId?.foundLocation} (
                    {m.foundItemId?.custodyStatus?.replace(/_/g, ' ')})
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-2xl font-extrabold text-[#22D3EE] font-display">{m.overallScore}/100</div>
                    <div className="text-[11px] text-[#94A3B8]">
                      Img:{m.imageScore} • Desc:{m.descriptionScore} • Loc:{m.locationScore} • Date:{m.dateScore}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <button
                      onClick={() => updateMatch(m._id, 'VERIFIED')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#22C55E]/20 border border-[#22C55E]/40 text-[#22C55E] text-[11px] font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      Approve Match
                    </button>
                    <button
                      onClick={() => updateMatch(m._id, 'REJECTED')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-semibold cursor-pointer"
                    >
                      <XCircle className="w-3 h-3" />
                      Reject Match
                    </button>
                  </div>
                </div>
              </div>

              {m.verification && (
                <div className="p-3.5 rounded-xl bg-[#080D1B]/80 border border-slate-800 text-xs space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#22C55E]">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verification Status: {m.verification.verificationResult} (Consistency:{' '}
                      {m.verification.consistencyScore}/100)
                    </span>
                    <span className="text-[#94A3B8]">
                      Claimant: {m.verification.claimantId?.name} ({m.verification.claimantId?.email})
                    </span>
                  </div>
                  {m.verification.privateAnswers?.length > 0 && (
                    <div className="pt-1 text-slate-300 space-y-0.5">
                      {m.verification.privateAnswers.map((a, idx) => (
                        <div key={idx}>
                          <span className="text-slate-500">{a.questionId}:</span> {a.answer}
                        </div>
                      ))}
                    </div>
                  )}
                  {m.verification.flaggedInconsistencies?.length > 0 && (
                    <div className="text-amber-300 flex items-center gap-1.5 pt-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      {m.verification.flaggedInconsistencies[0]}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
