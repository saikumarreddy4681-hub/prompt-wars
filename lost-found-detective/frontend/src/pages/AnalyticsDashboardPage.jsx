import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import { BarChart3, TrendingUp, Users, CheckCircle2, Sparkles } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import api from '../services/api';

export default function AnalyticsDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const m = data?.metrics || {};
  const charts = data?.charts || { categoryBreakdown: [], agentStats: [], monthlyTrends: [] };

  return (
    <DashboardLayout
      title="Analytics Dashboard"
      subtitle="Platform recovery metrics, most lost categories, monthly trends & multi-agent performance"
    >
      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Lost Reports', value: m.totalLost ?? 0, icon: BarChart3, color: 'text-cyan-300' },
          { label: 'Total Found Reports', value: m.totalFound ?? 0, icon: Sparkles, color: 'text-blue-300' },
          { label: 'Potential Matches', value: m.totalMatches ?? 0, icon: TrendingUp, color: 'text-violet-300' },
          { label: 'Successfully Recovered', value: m.recoveredCount ?? 0, icon: CheckCircle2, color: 'text-emerald-300' },
          { label: 'Pending Verifications', value: m.pendingVerifications ?? 0, icon: BarChart3, color: 'text-amber-300' },
          { label: 'Active Users', value: m.activeUsers ?? 0, icon: Users, color: 'text-sky-300' },
          { label: 'Recovery Success Rate', value: `${m.recoverySuccessRate ?? 0}%`, icon: TrendingUp, color: 'text-emerald-300' },
          { label: 'Flagged Suspicious', value: m.suspiciousCount ?? 0, icon: BarChart3, color: 'text-rose-300' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="glass-card rounded-2xl p-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-slate-400">{card.label}</span>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <div className={`text-2xl font-bold font-display ${card.color}`}>
                {loading ? '—' : card.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="glass-card rounded-2xl p-5">
          <h3 className="text-sm font-bold text-white mb-4">Most Commonly Lost Categories</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.categoryBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="category" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 12 }}
                />
                <Bar dataKey="count" fill="#38bdf8" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <h3 className="text-sm font-bold text-white mb-4">Monthly Recovery Trends</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 12 }}
                />
                <Area type="monotone" dataKey="requests" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.2} />
                <Area type="monotone" dataKey="recovered" stroke="#10b981" fill="#10b981" fillOpacity={0.35} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-5">
        <h3 className="text-sm font-bold text-white mb-4">AI Agent Activity Statistics (Tasks Executed)</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.agentStats} layout="vertical" margin={{ left: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis type="number" stroke="#94a3b8" fontSize={11} allowDecimals={false} />
              <YAxis type="category" dataKey="agentName" stroke="#cbd5e1" fontSize={11} width={150} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 12 }}
              />
              <Bar dataKey="tasks" fill="#818cf8" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </DashboardLayout>
  );
}
