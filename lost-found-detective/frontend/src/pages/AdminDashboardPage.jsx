import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  PackageCheck,
  Sliders,
  AlertTriangle,
  BarChart3,
  Activity,
  Search,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import api from '../services/api';

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState(null);
  const [charts, setCharts] = useState({ categoryBreakdown: [], agentStats: [] });
  const [recoveries, setRecoveries] = useState([]);
  const [matches, setMatches] = useState([]);
  const [lostReports, setLostReports] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [reportSearch, setReportSearch] = useState('');
  const [reportStatus, setReportStatus] = useState('ALL');
  const [weights, setWeights] = useState({ image: 0.35, description: 0.25, category: 0.15, location: 0.15, date: 0.10 });
  const [savingWeights, setSavingWeights] = useState(false);
  const [weightMessage, setWeightMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdminData = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, recRes, matchRes, weightRes, lostRes, actRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/recovery'),
        api.get('/admin/matches'),
        api.get('/admin/weights'),
        api.get(`/admin/lost-reports?search=${encodeURIComponent(reportSearch)}&status=${reportStatus}&limit=6`),
        api.get('/admin/agents/activity?limit=6'),
      ]);
      setMetrics(dashRes.data.metrics);
      setCharts(dashRes.data.charts || { categoryBreakdown: [], agentStats: [] });
      setRecoveries(recRes.data.recoveries || []);
      setMatches(matchRes.data.matches || []);
      setLostReports(lostRes.data.items || []);
      setRecentActivities(actRes.data.activities || []);
      if (weightRes.data?.config?.weights) setWeights(weightRes.data.config.weights);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load administrator overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [reportStatus]);

  const handleRecoveryDecision = async (recoveryId, status) => {
    const note = window.prompt(`Enter administrator note for marking ${status}:`, `${status} after verification review.`);
    if (note === null) return;
    await api.patch(`/admin/recovery/${recoveryId}`, { recoveryStatus: status, notes: note });
    loadAdminData();
  };

  const handleSaveWeights = async (e) => {
    e.preventDefault();
    setSavingWeights(true);
    setWeightMessage('');
    try {
      await api.put('/admin/weights', { weights });
      setWeightMessage('Matching Engine weights updated successfully.');
    } catch (err) {
      setWeightMessage(err.response?.data?.message || 'Failed to update weights.');
    } finally {
      setSavingWeights(false);
    }
  };

  const pendingReviews = recoveries.filter((r) =>
    ['VERIFICATION_PENDING', 'ADMIN_REVIEW', 'APPROVED'].includes(r.recoveryStatus)
  );

  return (
    <DashboardLayout
      title="Administrator Overview"
      subtitle="Monitor campus reports, private verifications, AI agent activity, and recovery handovers"
    >
      {error && (
        <div className="mb-5 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* Top 6 KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        {[
          { label: 'Total Students', value: metrics?.totalStudents ?? '—', color: 'text-[#22D3EE]' },
          { label: 'Lost Reports', value: metrics?.totalLost ?? '—', color: 'text-[#3B82F6]' },
          { label: 'Found Reports', value: metrics?.totalFound ?? '—', color: 'text-indigo-300' },
          { label: 'Potential Matches', value: metrics?.totalMatches ?? '—', color: 'text-[#8B5CF6]' },
          { label: 'Pending Verifications', value: metrics?.pendingVerifications ?? '—', color: 'text-amber-300' },
          { label: 'Recovered Items', value: metrics?.recoveredCount ?? '—', color: 'text-[#22C55E]' },
        ].map((k) => (
          <div key={k.label} className="glass-card rounded-2xl p-4">
            <div className="text-xs text-[#94A3B8] mb-1">{k.label}</div>
            <div className={`text-2xl font-bold font-display ${k.color}`}>{loading ? '—' : k.value}</div>
          </div>
        ))}
      </div>

      {/* Charts + Recent Agent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#22D3EE]" />
              Lost Reports by Category
            </h3>
            <Link to="/admin/analytics" className="text-xs text-[#22D3EE] hover:underline">
              Full Analytics
            </Link>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.categoryBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="category" stroke="#94A3B8" fontSize={10} />
                <YAxis stroke="#94A3B8" fontSize={10} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0D1426', borderColor: '#334155', borderRadius: 12 }} />
                <Bar dataKey="count" fill="#3B82F6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#8B5CF6]" />
              Recent AI Detective Activity
            </h3>
            <Link to="/admin/agents" className="text-xs text-[#22D3EE] hover:underline">
              Agent Monitor
            </Link>
          </div>
          <div className="space-y-2.5">
            {recentActivities.length === 0 ? (
              <p className="text-xs text-[#94A3B8] py-10 text-center">No recent agent activity.</p>
            ) : (
              recentActivities.slice(0, 5).map((act) => (
                <div key={act._id} className="p-2.5 rounded-xl bg-[#080D1B]/75 border border-slate-800 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#22D3EE]">{act.agentName}</span>
                    <span className="font-mono text-[10px] text-[#94A3B8]">{act.executionTime} ms</span>
                  </div>
                  <div className="text-[#94A3B8] truncate mt-0.5">{act.outputSummary}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Pending Recovery Reviews */}
      <div className="glass-card-strong rounded-2xl p-6 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-base font-bold text-[#F8FAFC] flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#8B5CF6]" />
            Admin Recovery Review Queue ({pendingReviews.length})
          </h2>
          <Link to="/admin/recovery" className="text-xs text-[#22D3EE] hover:underline">
            Manage All Recoveries →
          </Link>
        </div>

        {pendingReviews.length === 0 ? (
          <p className="text-xs text-[#94A3B8] py-6 text-center">No recovery requests awaiting action.</p>
        ) : (
          <div className="space-y-4">
            {pendingReviews.map((rec) => {
              const linkedMatch = matches.find((m) => m._id === rec.matchId?._id || m._id === rec.matchId);
              const ver = linkedMatch?.verification;
              return (
                <div key={rec._id} className="p-4 rounded-xl bg-[#080D1B]/80 border border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#F8FAFC]">{rec.lostItemId?.itemName}</span>
                        <StatusBadge status={rec.recoveryStatus} />
                        {ver && (
                          <span className="text-xs px-2 py-0.5 rounded bg-[#22D3EE]/15 text-[#22D3EE]">
                            Consistency: {ver.consistencyScore}/100
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#94A3B8] mt-0.5">
                        Claimant: {rec.requestedBy?.name} ({rec.requestedBy?.email}) • Custody: {rec.handoverLocation}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {rec.recoveryStatus !== 'APPROVED' && (
                        <button
                          onClick={() => handleRecoveryDecision(rec._id, 'APPROVED')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#22C55E]/20 hover:bg-[#22C55E]/30 border border-[#22C55E]/40 text-[#22C55E] text-xs font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approve
                        </button>
                      )}
                      <button
                        onClick={() => handleRecoveryDecision(rec._id, 'RECOVERED')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#22D3EE]/20 hover:bg-[#22D3EE]/30 border border-[#22D3EE]/40 text-[#22D3EE] text-xs font-semibold cursor-pointer"
                      >
                        <PackageCheck className="w-3.5 h-3.5" />
                        Mark Recovered
                      </button>
                      <button
                        onClick={() => handleRecoveryDecision(rec._id, 'REJECTED')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>

                  {ver?.privateAnswers?.length > 0 && (
                    <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 text-xs space-y-1">
                      <div className="text-[#8B5CF6] font-semibold">Claimant Private Verification Answers:</div>
                      {ver.privateAnswers.map((a, idx) => (
                        <div key={idx} className="text-slate-300">
                          <span className="text-slate-500">{a.questionId}:</span> {a.answer}
                        </div>
                      ))}
                      {ver.flaggedInconsistencies?.length > 0 && (
                        <div className="text-amber-300 flex items-center gap-1 pt-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {ver.flaggedInconsistencies[0]}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Lost Reports Quick Table with Search & Status Filter */}
      <div className="glass-card rounded-2xl p-5 mb-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[#F8FAFC]">Recent Lost Reports</h3>
          <div className="flex flex-wrap items-center gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadAdminData();
              }}
              className="flex items-center gap-1.5"
            >
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={reportSearch}
                  onChange={(e) => setReportSearch(e.target.value)}
                  placeholder="Search reports..."
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-[#080D1B] border border-slate-700 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-[#3B82F6]/20 border border-[#3B82F6]/40 text-xs text-[#22D3EE] cursor-pointer"
              >
                Filter
              </button>
            </form>
            <select
              value={reportStatus}
              onChange={(e) => setReportStatus(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-[#080D1B] border border-slate-700 text-xs text-white"
            >
              {['ALL', 'REPORTED', 'MATCH_FOUND', 'ADMIN_REVIEW', 'APPROVED', 'RECOVERED'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0D1426] text-[#94A3B8] border-b border-slate-800">
              <tr>
                <th className="p-3">Item</th>
                <th className="p-3">Student</th>
                <th className="p-3">Location</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {lostReports.map((r) => (
                <tr key={r._id}>
                  <td className="p-3 font-medium text-[#F8FAFC]">{r.itemName}</td>
                  <td className="p-3 text-[#94A3B8]">{r.userId?.name || 'Student'}</td>
                  <td className="p-3 text-[#94A3B8]">{r.lastSeenLocation}</td>
                  <td className="p-3">
                    <StatusBadge status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Configurable Matching Engine Weights */}
      <form onSubmit={handleSaveWeights} className="glass-card rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#22D3EE]" />
            <h3 className="text-sm font-bold text-[#F8FAFC]">Configurable Matching Engine Weights</h3>
          </div>
          {weightMessage && <span className="text-xs text-[#22C55E]">{weightMessage}</span>}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-4">
          {[
            { key: 'image', label: 'Image Similarity' },
            { key: 'description', label: 'Description NLP' },
            { key: 'category', label: 'Category Match' },
            { key: 'location', label: 'Location Proximity' },
            { key: 'date', label: 'Date / Time' },
          ].map((w) => (
            <div key={w.key}>
              <label className="block text-xs text-[#94A3B8] mb-1">{w.label}</label>
              <input
                type="number"
                step="0.05"
                min="0"
                max="1"
                value={weights[w.key] ?? 0}
                onChange={(e) => setWeights({ ...weights, [w.key]: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-[#080D1B] border border-slate-700 text-sm text-white"
              />
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={savingWeights}
          className="px-4 py-2 rounded-xl bg-[#22D3EE]/20 hover:bg-[#22D3EE]/30 border border-[#22D3EE]/40 text-[#22D3EE] text-xs font-semibold cursor-pointer"
        >
          {savingWeights ? 'Saving...' : 'Save Matching Weights'}
        </button>
      </form>
    </DashboardLayout>
  );
}
