import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Sparkles, ArrowRight } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import api from '../services/api';

export default function VerificationHubPage() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/ai/matches')
      .then((res) => setMatches(res.data.matches || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout
      title="Verification Requests"
      subtitle="Select a potential match to answer private ownership verification questions"
    >
      {loading ? (
        <div className="py-14 text-center text-xs text-[#94A3B8]">Loading verification candidates...</div>
      ) : matches.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-xs text-[#94A3B8]">
          No candidate matches available for verification yet.
        </div>
      ) : (
        <div className="space-y-4">
          {matches.map((m) => (
            <div
              key={m._id}
              className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <Sparkles className="w-4 h-4 text-[#22D3EE]" />
                  <h3 className="text-sm font-bold text-[#F8FAFC]">
                    {m.lostItemId?.itemName} ↔ {m.foundItemId?.itemName}
                  </h3>
                  <StatusBadge status={m.classification} />
                  <StatusBadge status={m.verificationStatus} />
                </div>
                <p className="text-xs text-[#94A3B8]">
                  Score: <strong className="text-[#22D3EE]">{m.overallScore}/100</strong> • Found at{' '}
                  {m.foundItemId?.foundLocation}
                </p>
              </div>
              <Link
                to={`/verification/${m._id}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#22C55E] to-teal-600 text-white text-xs font-semibold shrink-0"
              >
                <ShieldCheck className="w-4 h-4" />
                Open Private Verification
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
