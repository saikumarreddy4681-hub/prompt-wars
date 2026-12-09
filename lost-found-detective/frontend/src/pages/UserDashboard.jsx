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
import { Search, PlusCircle, Sparkles, Route, ArrowRight, ShieldCheck, Clock, Bell, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import AgentPipelineVisual from '../components/AgentPipelineVisual';
import api, { resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function UserDashboard() {
  const { user } = useAuth();
  const [lostItems, setLostItems] = useState([]);
  const [foundItems, setFoundItems] = useState([]);
  const [matches, setMatches] = useState([]);
  const [recoveries, setRecoveries] = useState([]);
  const [activities, setActivities] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [lostRes, foundRes, matchRes, recRes, actRes, notifRes] = await Promise.all([
          api.get('/lost?mine=true'),
          api.get('/found?mine=true'),
          api.get('/ai/matches'),
          api.get('/recovery'),
          api.get('/ai/agents/activity?limit=30'),
          api.get('/notifications'),
        ]);
        setLostItems(lostRes.data.items || []);
        setFoundItems(foundRes.data.items || []);
        setMatches(matchRes.data.matches || []);
        setRecoveries(recRes.data.recoveries || []);
        setActivities(actRes.data.activities || []);
        setNotifications(notifRes.data.notifications || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const recoveredCount = recoveries.filter((r) => r.recoveryStatus === 'RECOVERED').length;

  const chartData = [
    { name: 'Lost', count: lostItems.length },
    { name: 'Found', count: foundItems.length },
    { name: 'AI Matches', count: matches.length },
    { name: 'Recovered', count: recoveredCount },
  ];

  return (
    <DashboardLayout
      title={`Welcome back, ${user?.name?.split(' ')[0] || 'Detective'}`}
      subtitle={`Aurora Deemed to be University ${
        user?.registrationNumber ? `• Reg No: ${user.registrationNumber}` : ''
      }`}
    >
      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <Link
          to="/report-lost"
          className="glass-card-strong rounded-2xl p-5 flex items-center justify-between hover:border-[#22D3EE]/50 transition-all group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#3B82F6]/20 border border-[#3B82F6]/40 flex items-center justify-center">
              <Search className="w-6 h-6 text-[#22D3EE]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#F8FAFC]">Report a Lost Item</h2>
              <p className="text-xs text-[#94A3B8]">Upload photo &amp; trigger all 5 AI Detective agents</p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-[#22D3EE] group-hover:translate-x-1 transition-transform" />
        </Link>

        <Link
          to="/report-found"
          className="glass-card rounded-2xl p-5 flex items-center justify-between hover:border-[#8B5CF6]/50 transition-all group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 flex items-center justify-center">
              <PlusCircle className="w-6 h-6 text-[#8B5CF6]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#F8FAFC]">Report a Found Item</h2>
              <p className="text-xs text-[#94A3B8]">Log custody &amp; auto-search lost reports securely</p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-[#8B5CF6] group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Lost Reports', value: lostItems.length, color: 'text-[#22D3EE]', icon: Search },
          { label: 'Total Found Reports', value: foundItems.length, color: 'text-[#3B82F6]', icon: PlusCircle },
          { label: 'AI Matches', value: matches.length, color: 'text-[#8B5CF6]', icon: Sparkles },
          { label: 'Recovered Items', value: recoveredCount, color: 'text-[#22C55E]', icon: CheckCircle2 },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="glass-card rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-[#94A3B8]">{k.label}</span>
                <Icon className={`w-4 h-4 ${k.color}`} />
              </div>
              <div className={`text-2xl font-bold font-display ${k.color}`}>{loading ? '—' : k.value}</div>
            </div>
          );
        })}
      </div>

      {/* Multi-Agent Pipeline */}
      <div className="mb-6">
        <AgentPipelineVisual activities={activities} compact />
      </div>

      {/* Analytics Chart + Match Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[#F8FAFC]">My Recovery Overview Chart</h3>
            <Link to="/recoveries" className="text-xs text-[#22D3EE] hover:underline flex items-center gap-1">
              <Route className="w-3.5 h-3.5" />
              Recovery Progress ({recoveries.length})
            </Link>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0D1426', borderColor: '#334155', borderRadius: 12 }} />
                <Bar dataKey="count" fill="#22D3EE" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#22D3EE]" />
              Match Notifications
            </h3>
            <Link to="/notifications" className="text-xs text-[#22D3EE] hover:underline">
              All
            </Link>
          </div>
          {notifications.length === 0 ? (
            <p className="text-xs text-[#94A3B8] py-10 text-center">No notifications yet.</p>
          ) : (
            <div className="space-y-2.5">
              {notifications.slice(0, 4).map((n) => (
                <div
                  key={n._id}
                  className={`p-3 rounded-xl border text-xs ${
                    n.isRead ? 'bg-[#080D1B]/60 border-slate-800 text-[#94A3B8]' : 'bg-[#22D3EE]/10 border-[#22D3EE]/30 text-[#F8FAFC]'
                  }`}
                >
                  <div className="font-semibold truncate">{n.title}</div>
                  <div className="text-[11px] opacity-80 line-clamp-2 mt-0.5">{n.message}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Top Matches & Recent Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#F8FAFC] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#22D3EE]" />
              Potential Matches
            </h3>
            <Link to="/matches" className="text-xs text-[#22D3EE] hover:underline">
              View All
            </Link>
          </div>

          {matches.length === 0 ? (
            <p className="text-xs text-[#94A3B8] py-8 text-center">
              No AI matches yet. Submit a lost or found report to run the 5-agent orchestrator.
            </p>
          ) : (
            <div className="space-y-3">
              {matches.slice(0, 4).map((m) => (
                <div
                  key={m._id}
                  className="p-3.5 rounded-xl bg-[#080D1B]/75 border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {m.foundItemId?.imageUrl ? (
                      <img
                        src={resolveAssetUrl(m.foundItemId.imageUrl)}
                        alt={m.foundItemId.itemName}
                        className="w-12 h-12 rounded-lg object-cover border border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4 text-[#22D3EE]" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F8FAFC] truncate">
                        {m.lostItemId?.itemName} ↔ {m.foundItemId?.itemName}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <StatusBadge status={m.classification} />
                        <span className="text-[11px] text-[#94A3B8] truncate">
                          {m.foundItemId?.foundLocation}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-lg font-bold text-[#22D3EE] font-display">{m.overallScore}/100</div>
                    <Link
                      to={`/verification/${m._id}`}
                      className="text-[11px] text-[#22C55E] hover:underline inline-flex items-center gap-1"
                    >
                      <ShieldCheck className="w-3 h-3" />
                      Verify
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#F8FAFC] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#8B5CF6]" />
              Recent Reports &amp; Activity
            </h3>
            <Link to="/my-reports" className="text-xs text-[#22D3EE] hover:underline">
              Manage Reports
            </Link>
          </div>

          {lostItems.length === 0 && foundItems.length === 0 ? (
            <p className="text-xs text-[#94A3B8] py-8 text-center">You have not filed any reports yet.</p>
          ) : (
            <div className="space-y-3">
              {[...lostItems.map((i) => ({ ...i, _kind: 'LOST' })), ...foundItems.map((i) => ({ ...i, _kind: 'FOUND' }))]
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                .slice(0, 5)
                .map((item) => (
                  <div
                    key={item._id}
                    className="p-3.5 rounded-xl bg-[#080D1B]/75 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            item._kind === 'LOST'
                              ? 'bg-rose-500/15 text-rose-300'
                              : 'bg-[#22C55E]/15 text-[#22C55E]'
                          }`}
                        >
                          {item._kind}
                        </span>
                        <span className="text-sm font-medium text-[#F8FAFC] truncate">{item.itemName}</span>
                      </div>
                      <div className="text-xs text-[#94A3B8] mt-1 truncate">
                        {item.lastSeenLocation || item.foundLocation} • {item.category}
                      </div>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
