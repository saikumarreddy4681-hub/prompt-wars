import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, CheckCircle2, AlertTriangle, Send } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import api, { resolveAssetUrl } from '../services/api';

export default function OwnershipVerificationPage() {
  const { matchId } = useParams();
  const navigate = useNavigate();
  const [match, setMatch] = useState(null);
  const [verification, setVerification] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedResult, setSubmittedResult] = useState(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        // Fetch or generate verification session
        try {
          const { data } = await api.get(`/verification/${matchId}`);
          setMatch(data.match);
          setVerification(data.verification);
        } catch (err) {
          if (err.response?.status === 404) {
            const gen = await api.post(`/verification/${matchId}/questions`);
            const matchRes = await api.get(`/ai/matches/${matchId}`);
            setMatch(matchRes.data.match);
            setVerification(gen.data.verification);
          } else {
            throw err;
          }
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load verification session.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [matchId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const payload = (verification?.questions || []).map((q) => ({
        questionId: q.questionId,
        answer: answers[q.questionId] || '',
      }));
      const { data } = await api.post(`/verification/${matchId}/submit`, { answers: payload });
      setSubmittedResult(data);
      setVerification(data.verification);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit verification answers.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Private Ownership Verification"
      subtitle="Agent 5 (Verification & Recovery Agent) tests private ownership clues without exposing secrets"
    >
      {loading ? (
        <div className="text-center py-16 text-slate-400 text-sm">Loading verification challenge...</div>
      ) : error ? (
        <div className="max-w-xl mx-auto glass-card rounded-2xl p-6 text-rose-300 text-sm flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold mb-1">Access Notice</p>
            <p className="text-xs text-slate-300">{error}</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Privacy-Safe Candidate Summary */}
          <div className="glass-card rounded-2xl p-6 space-y-4 h-fit">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Candidate Match Summary</h3>
              <span className="text-lg font-extrabold text-cyan-300">{match?.overallScore}/100</span>
            </div>

            {match?.foundItemId?.imageUrl && (
              <img
                src={resolveAssetUrl(match.foundItemId.imageUrl)}
                alt={match.foundItemId.itemName}
                className="w-full h-44 object-cover rounded-xl border border-slate-800"
              />
            )}

            <div className="space-y-2 text-xs">
              <div>
                <span className="text-slate-400">Found Item:</span>{' '}
                <strong className="text-white">{match?.foundItemId?.itemName}</strong>
              </div>
              <div>
                <span className="text-slate-400">Found Location:</span>{' '}
                <span className="text-slate-200">{match?.foundItemId?.foundLocation}</span>
              </div>
              <div>
                <span className="text-slate-400">Custody Desk:</span>{' '}
                <span className="text-cyan-300">{match?.foundItemId?.custodyStatus?.replace(/_/g, ' ')}</span>
              </div>
              <div className="pt-2">
                <StatusBadge status={match?.classification} />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-[11px] text-emerald-200 flex items-start gap-2">
              <Lock className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Your answers are encrypted in transit and never shared with the finder. Only the AI Verification Agent
                and authorized campus administrators inspect them.
              </span>
            </div>
          </div>

          {/* Private Questions or Result */}
          <div className="lg:col-span-2 glass-card-strong rounded-2xl p-6">
            {submittedResult || verification?.status === 'SUBMITTED' || verification?.status === 'FLAGGED' || verification?.status === 'ADMIN_APPROVED' ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6 text-emerald-300" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-white">Verification Answers Recorded</h2>
                      <p className="text-xs text-slate-400">
                        Consistency Score: <strong className="text-cyan-300">{verification.consistencyScore}/100</strong>
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={verification.verificationResult} />
                </div>

                <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-300 leading-relaxed">
                  <strong className="text-cyan-300 block mb-1">Agent 5 Assessment &amp; Next Step</strong>
                  {verification.aiRecommendation}
                </div>

                {verification.flaggedInconsistencies?.length > 0 && (
                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-1">
                    <strong className="block">Flagged Notes for Admin Review:</strong>
                    {verification.flaggedInconsistencies.map((f, i) => (
                      <div key={i}>• {f}</div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => navigate('/recoveries')}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Track Recovery Progress
                  </button>
                  <button
                    onClick={() => navigate('/matches')}
                    className="px-5 py-2.5 rounded-xl glass-card text-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    Back to Matches
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-800">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <div>
                    <h2 className="text-base font-bold text-white">Answer Private Ownership Questions</h2>
                    <p className="text-xs text-slate-400">
                      Provide specific details only the true owner would know.
                    </p>
                  </div>
                </div>

                {(verification?.questions || []).map((q, idx) => (
                  <div key={q.questionId} className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-200">
                      {idx + 1}. {q.prompt}
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={answers[q.questionId] || ''}
                      onChange={(e) => setAnswers({ ...answers, [q.questionId]: e.target.value })}
                      placeholder="Enter specific private detail..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                ))}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Evaluating & Submitting...' : 'Submit Private Verification for Admin Review'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
