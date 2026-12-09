import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, RefreshCw, ShieldCheck, Info, AlertTriangle } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import api, { resolveAssetUrl } from '../services/api';

export default function MatchResultsPage() {
  const [matches, setMatches] = useState([]);
  const [filterClass, setFilterClass] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [rescanning, setRescanning] = useState(false);

  const loadMatches = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/ai/matches');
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

  const handleRescan = async () => {
    setRescanning(true);
    try {
      await api.post('/ai/find-matches', {});
      await loadMatches();
    } catch (err) {
      console.error(err);
    } finally {
      setRescanning(false);
    }
  };

  const filtered =
    filterClass === 'ALL' ? matches : matches.filter((m) => m.classification === filterClass);

  return (
    <DashboardLayout
      title="AI Match Results"
      subtitle="Explainable multi-factor similarity scores produced by Agent 4 (Matching Detective)"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap gap-2">
          {['ALL', 'Strong potential match', 'Possible match', 'Weak match'].map((c) => (
            <button
              key={c}
              onClick={() => setFilterClass(c)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                filterClass === c
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {c === 'ALL' ? `All Matches (${matches.length})` : c}
            </button>
          ))}
        </div>

        <button
          onClick={handleRescan}
          disabled={rescanning}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/30 text-violet-200 text-xs font-semibold cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${rescanning ? 'animate-spin' : ''}`} />
          {rescanning ? 'Re-running Orchestrator...' : 'Run AI Re-Scan'}
        </button>
      </div>

      {/* Transparency Banner */}
      <div className="mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3 text-xs text-amber-200">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Explainable AI Policy:</strong> Match scores (0–100) reflect candidate similarity across Image,
          Description, Category, Location, and Date/Time signals. Visual or score similarity alone never proves
          ownership — private verification &amp; administrator review are required.
        </span>
      </div>

      {loading ? (
        <div className="text-center py-16 text-slate-400 text-sm">Loading AI match results...</div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-slate-400 text-sm">
          No candidate matches found for this filter.
        </div>
      ) : (
        <div className="space-y-5">
          {filtered.map((m) => (
            <div key={m._id} className="glass-card rounded-2xl p-6 border border-slate-800/90">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800">
                <div className="flex items-start gap-4">
                  <div className="flex -space-x-3 shrink-0">
                    {m.lostItemId?.imageUrl && (
                      <img
                        src={resolveAssetUrl(m.lostItemId.imageUrl)}
                        alt={m.lostItemId.itemName}
                        className="w-16 h-16 rounded-xl object-cover border-2 border-slate-900"
                      />
                    )}
                    {m.foundItemId?.imageUrl && (
                      <img
                        src={resolveAssetUrl(m.foundItemId.imageUrl)}
                        alt={m.foundItemId.itemName}
                        className="w-16 h-16 rounded-xl object-cover border-2 border-cyan-500/50"
                      />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <StatusBadge status={m.classification} />
                      <StatusBadge status={m.verificationStatus} />
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-white">
                      {m.lostItemId?.itemName} <span className="text-cyan-400">↔</span> {m.foundItemId?.itemName}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Lost at {m.lostItemId?.lastSeenLocation} • Found at {m.foundItemId?.foundLocation} (Custody:{' '}
                      {m.foundItemId?.custodyStatus?.replace(/_/g, ' ')})
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <div className="text-3xl font-extrabold font-display text-cyan-300">{m.overallScore}/100</div>
                    <div className="text-[11px] text-slate-400">Overall Match Score</div>
                  </div>
                  <Link
                    to={`/verification/${m._id}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white text-xs font-semibold shadow-lg shadow-emerald-500/20"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Ownership Verification
                  </Link>
                </div>
              </div>

              {/* Factor Score Breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 py-4">
                {[
                  { label: 'Image (35%)', score: m.imageScore, bar: 'bg-cyan-400' },
                  { label: 'Description (25%)', score: m.descriptionScore, bar: 'bg-blue-400' },
                  { label: 'Category (15%)', score: m.categoryScore, bar: 'bg-indigo-400' },
                  { label: 'Location (15%)', score: m.locationScore, bar: 'bg-violet-400' },
                  { label: 'Date/Time (10%)', score: m.dateScore, bar: 'bg-emerald-400' },
                ].map((f) => (
                  <div key={f.label} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
                    <div className="flex justify-between text-[11px] text-slate-400 mb-1.5">
                      <span>{f.label}</span>
                      <span className="font-bold text-white">{f.score}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div className={`h-full ${f.bar}`} style={{ width: `${f.score}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Explainable Reasoning */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/80">
                <div className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5 mb-2">
                  <Info className="w-3.5 h-3.5" />
                  Why AI Connected These Reports
                </div>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-xs text-slate-300">
                  {(m.matchExplanation?.factors || []).map((factor, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Sparkles className="w-3 h-3 text-cyan-400 shrink-0 mt-0.5" />
                      <span>{factor}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
