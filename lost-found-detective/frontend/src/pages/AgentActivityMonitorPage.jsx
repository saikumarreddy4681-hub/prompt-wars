import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Activity,
  RefreshCw,
  Cpu,
  ChevronDown,
  ChevronUp,
  Camera,
  FileText,
  MapPin,
  GitMerge,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import api from '../services/api';

const AGENT_DEFS = [
  {
    name: 'Image Detective',
    label: 'Agent 1 — Image Detective',
    icon: Camera,
    taskDesc: 'Analyses photos for category, color, shape, material & visible features.',
    accent: 'text-[#22D3EE] border-[#22D3EE]/35 bg-[#22D3EE]/10',
  },
  {
    name: 'Description Detective',
    label: 'Agent 2 — Description Detective',
    icon: FileText,
    taskDesc: 'Extracts semantic keywords and compares distinctive item details.',
    accent: 'text-[#3B82F6] border-[#3B82F6]/35 bg-[#3B82F6]/10',
  },
  {
    name: 'Location & Time Detective',
    label: 'Agent 3 — Location & Time Detective',
    icon: MapPin,
    taskDesc: 'Computes campus zone proximity and lost/found timeline compatibility.',
    accent: 'text-[#8B5CF6] border-[#8B5CF6]/35 bg-[#8B5CF6]/10',
  },
  {
    name: 'Matching Detective',
    label: 'Agent 4 — Matching Detective',
    icon: GitMerge,
    taskDesc: 'Combines agent outputs into weighted 0–100 score & explainable reasoning.',
    accent: 'text-indigo-300 border-indigo-400/35 bg-indigo-500/10',
  },
  {
    name: 'Verification & Recovery Agent',
    label: 'Agent 5 — Verification & Recovery',
    icon: ShieldCheck,
    taskDesc: 'Generates private ownership questions, checks answers & notifies admins.',
    accent: 'text-[#22C55E] border-[#22C55E]/35 bg-[#22C55E]/10',
  },
];

const WORKFLOW_STAGES = [
  'Image Analysis',
  'Description Analysis',
  'Location & Time Analysis',
  'Intelligent Matching',
  'Ownership Verification',
  'Recovery Coordination',
];

const AGENT_FILTERS = [
  'ALL',
  'AI Orchestrator',
  'Image Detective',
  'Description Detective',
  'Location & Time Detective',
  'Matching Detective',
  'Verification & Recovery Agent',
];

export default function AgentActivityMonitorPage() {
  const [searchParams] = useSearchParams();
  const initialTrace = searchParams.get('trace') || '';
  const [activities, setActivities] = useState([]);
  const [stats, setStats] = useState([]);
  const [agentFilter, setAgentFilter] = useState('ALL');
  const [traceFilter, setTraceFilter] = useState(initialTrace);
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (agentFilter !== 'ALL') params.set('agentName', agentFilter);
      if (traceFilter.trim()) params.set('traceId', traceFilter.trim());
      params.set('limit', '100');

      const { data } = await api.get(`/ai/agents/activity?${params.toString()}`);
      setActivities(data.activities || []);
      setStats(data.summaryStats || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [agentFilter, traceFilter]);

  return (
    <DashboardLayout
      title="AI Detective Center"
      subtitle="Central AI Orchestrator command panel — live multi-agent execution, structured outputs & timings"
    >
      {/* Central Orchestrator Panel & 6-Stage Animated Workflow */}
      <div className="glass-card-strong rounded-2xl p-6 mb-6 relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3B82F6]/30 to-[#8B5CF6]/30 border border-[#22D3EE]/35 flex items-center justify-center">
              <Cpu className="w-5 h-5 text-[#22D3EE]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#F8FAFC]">Central AI Orchestrator Workflow</h2>
              <p className="text-xs text-[#94A3B8]">
                Coordinated pipeline passing structured JSON evidence across all 5 detectives
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/35 text-[#22C55E] font-medium">
            <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
            Orchestrator Online
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {WORKFLOW_STAGES.map((stage, i) => (
            <div
              key={stage}
              className="relative p-3 rounded-xl bg-[#080D1B]/85 border border-slate-800 flex flex-col items-center text-center"
            >
              <CheckCircle2 className="w-4 h-4 text-[#22D3EE] mb-1.5" />
              <span className="text-[11px] font-semibold text-[#F8FAFC] leading-tight">{stage}</span>
              {i < WORKFLOW_STAGES.length - 1 && (
                <ArrowRight className="hidden lg:block w-3.5 h-3.5 text-[#3B82F6] absolute -right-2.5 top-1/2 -translate-y-1/2 z-10" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 5 Agent Cards with latest output, status & execution time */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {AGENT_DEFS.map((def) => {
          const Icon = def.icon;
          const latest = activities.find((a) => a.agentName === def.name);
          const stat = stats.find((s) => s._id === def.name);
          return (
            <div key={def.name} className="glass-card rounded-2xl p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className={`w-8 h-8 rounded-lg border flex items-center justify-center ${def.accent}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-[#22C55E]/15 text-[#22C55E] font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
                    {latest?.status || 'READY'}
                  </span>
                </div>
                <h3 className="text-xs font-bold text-[#F8FAFC] mb-1">{def.label}</h3>
                <p className="text-[11px] text-[#94A3B8] leading-relaxed">{def.taskDesc}</p>
              </div>

              <div className="pt-2.5 border-t border-slate-800/80 space-y-1 text-[11px]">
                <div className="text-[#22D3EE] line-clamp-2">
                  {latest ? latest.outputSummary : 'Awaiting next report submission'}
                </div>
                <div className="flex items-center justify-between text-slate-400 font-mono text-[10px]">
                  <span>{stat?.totalTasks || 0} runs</span>
                  <span>{latest ? `${latest.executionTime} ms` : `${Math.round(stat?.avgExecutionTime || 0)} ms`}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters & Controls */}
      <div className="glass-card rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {AGENT_FILTERS.map((name) => (
            <button
              key={name}
              onClick={() => setAgentFilter(name)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                agentFilter === name
                  ? 'bg-[#22D3EE]/20 border-[#22D3EE]/50 text-[#22D3EE]'
                  : 'bg-[#080D1B] border-slate-800 text-[#94A3B8] hover:text-white'
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={traceFilter}
            onChange={(e) => setTraceFilter(e.target.value)}
            placeholder="Filter by traceId..."
            className="px-3 py-1.5 rounded-xl bg-[#080D1B] border border-slate-700 text-xs text-white"
          />
          <button
            onClick={loadLogs}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#121D33] border border-slate-700 text-xs text-[#22D3EE] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Agent Communication & Processing History Timeline */}
      <div className="glass-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#22D3EE]" />
            Agent Communication &amp; Execution Log ({activities.length})
          </h3>
        </div>

        {activities.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#94A3B8]">No agent logs match this filter.</div>
        ) : (
          activities.map((act) => {
            const isOpen = expandedId === act._id;
            return (
              <div key={act._id} className="p-4 rounded-xl bg-[#080D1B]/80 border border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 text-[#22D3EE] text-xs font-semibold">
                      <Cpu className="w-3 h-3" />
                      {act.agentName}
                    </span>
                    <span className="text-xs font-medium text-[#F8FAFC]">{act.task}</span>
                  </div>

                  <div className="flex items-center gap-2 text-[11px]">
                    <span
                      className={`px-2 py-0.5 rounded uppercase font-semibold ${
                        act.mode === 'gemini'
                          ? 'bg-[#22C55E]/15 text-[#22C55E]'
                          : act.mode === 'fallback'
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-[#8B5CF6]/15 text-[#8B5CF6]'
                      }`}
                    >
                      {act.mode}
                    </span>
                    <span className="font-mono text-[#94A3B8]">{act.executionTime} ms</span>
                    <span className="font-mono text-slate-500">{act.traceId}</span>
                  </div>
                </div>

                <div className="text-xs text-slate-300">
                  <span className="text-slate-500">Input:</span> {act.inputSummary}
                </div>
                <div className="text-xs text-[#22C55E]">
                  <span className="text-slate-500">Output:</span> {act.outputSummary}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-slate-500">{new Date(act.createdAt).toLocaleString()}</span>
                  {act.structuredPayload && Object.keys(act.structuredPayload).length > 0 && (
                    <button
                      onClick={() => setExpandedId(isOpen ? null : act._id)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#22D3EE] hover:underline cursor-pointer"
                    >
                      {isOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      {isOpen ? 'Hide Structured JSON' : 'Inspect Structured JSON'}
                    </button>
                  )}
                </div>

                {isOpen && (
                  <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-[#22D3EE] overflow-x-auto">
                    {JSON.stringify(act.structuredPayload, null, 2)}
                  </pre>
                )}
              </div>
            );
          })
        )}
      </div>
    </DashboardLayout>
  );
}
