import { motion } from 'framer-motion';
import { Camera, FileText, MapPin, GitMerge, ShieldCheck, Cpu, ArrowRight } from 'lucide-react';

const AGENTS = [
  {
    id: 'Image Detective',
    number: 'Agent 1',
    icon: Camera,
    color: 'from-cyan-500/20 to-blue-500/10 border-cyan-500/30 text-cyan-300',
    desc: 'Analyses photos for color, shape, material & visible features.',
  },
  {
    id: 'Description Detective',
    number: 'Agent 2',
    icon: FileText,
    color: 'from-blue-500/20 to-indigo-500/10 border-blue-500/30 text-blue-300',
    desc: 'Extracts semantic keywords and distinctive item clues.',
  },
  {
    id: 'Location & Time Detective',
    number: 'Agent 3',
    icon: MapPin,
    color: 'from-violet-500/20 to-purple-500/10 border-violet-500/30 text-violet-300',
    desc: 'Computes campus zone proximity & timeline compatibility.',
  },
  {
    id: 'Matching Detective',
    number: 'Agent 4',
    icon: GitMerge,
    color: 'from-indigo-500/20 to-cyan-500/10 border-indigo-500/30 text-indigo-300',
    desc: 'Aggregates weighted signals (0–100) & explains the match.',
  },
  {
    id: 'Verification & Recovery Agent',
    number: 'Agent 5',
    icon: ShieldCheck,
    color: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-300',
    desc: 'Generates private ownership questions & coordinates review.',
  },
];

export default function AgentPipelineVisual({ activities = [], compact = false }) {
  const countsByAgent = activities.reduce((acc, act) => {
    acc[act.agentName] = (acc[act.agentName] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="glass-card rounded-2xl p-5 border border-cyan-500/20">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/30 to-violet-500/30 border border-cyan-400/30 flex items-center justify-center">
            <Cpu className="w-5 h-5 text-cyan-300" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Central AI Orchestrator &amp; 5-Agent Pipeline</h3>
            <p className="text-xs text-slate-400">
              Collaborative multi-agent architecture — no chatbot gimmick, real structured agent stages
            </p>
          </div>
        </div>
        <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
          Human Admin Required for Final Approval
        </span>
      </div>

      <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-5' : 'sm:grid-cols-2 lg:grid-cols-5'} gap-3`}>
        {AGENTS.map((agent, idx) => {
          const Icon = agent.icon;
          const runCount = countsByAgent[agent.id] || 0;
          return (
            <motion.div
              key={agent.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06 }}
              className={`relative rounded-xl p-3.5 bg-gradient-to-br ${agent.color} border`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider opacity-85">
                  {agent.number}
                </span>
                <Icon className="w-4 h-4" />
              </div>
              <div className="text-sm font-semibold text-white mb-1">{agent.id}</div>
              {!compact && <p className="text-xs text-slate-300/80 leading-relaxed mb-2">{agent.desc}</p>}
              {activities.length > 0 && (
                <div className="text-[11px] text-slate-300/90 mt-1 pt-1.5 border-t border-white/10 flex items-center justify-between">
                  <span>Executions</span>
                  <span className="font-mono font-semibold text-white">{runCount}</span>
                </div>
              )}
              {idx < AGENTS.length - 1 && (
                <ArrowRight className="hidden lg:block w-3.5 h-3.5 text-slate-500 absolute -right-2.5 top-1/2 -translate-y-1/2 z-10" />
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
