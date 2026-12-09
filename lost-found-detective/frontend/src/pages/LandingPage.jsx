import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Radar,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Bell,
  Camera,
  GitMerge,
  CheckCircle2,
  Lock,
  Activity,
  GraduationCap,
  AlertTriangle,
  Search,
  PlusCircle,
  Cpu,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import AgentPipelineVisual from '../components/AgentPipelineVisual';
import TeamSection from '../components/TeamSection';
import ThemeSwitcher from '../components/ThemeSwitcher';
import { PROJECT_INFO } from '../config/teamConfig';
import { useTheme } from '../context/ThemeContext';

export default function LandingPage() {
  const { user } = useAuth();
  const { theme, setTheme, themes } = useTheme();
  const [stats, setStats] = useState({
    totalLost: 0,
    totalFound: 0,
    totalMatches: 0,
    recoveredCount: 0,
    agentExecutions: 0,
    recoveryRate: 0,
  });

  useEffect(() => {
    api
      .get('/stats/public')
      .then((res) => {
        if (res.data?.stats) setStats(res.data.stats);
      })
      .catch(() => {});
  }, []);

  const howItWorks = [
    {
      step: '01',
      title: 'Report Lost or Found',
      desc: 'Upload a photograph, campus zone, date/time, and private identifying clues.',
      icon: Camera,
    },
    {
      step: '02',
      title: 'Five AI Detectives Collaborate',
      desc: 'Image, Description, Location & Time, Matching, and Verification agents execute in sequence.',
      icon: Sparkles,
    },
    {
      step: '03',
      title: 'Private Ownership Verification',
      desc: 'Owners answer secret verification questions; answers stay strictly confidential.',
      icon: Lock,
    },
    {
      step: '04',
      title: 'Admin Approval & Recovery',
      desc: 'Campus administrators review flagged claims, approve handover, and mark items recovered.',
      icon: ShieldCheck,
    },
  ];

  const features = [
    {
      title: 'Gemini Vision Item Intelligence',
      desc: 'Extracts color, shape, material, and visual tags with transparent fallback when offline.',
      icon: Camera,
    },
    {
      title: 'Explainable Match Confidence (0–100)',
      desc: 'Weighted scoring across Image (35%), Description (25%), Category (15%), Location (15%), and Date (10%).',
      icon: GitMerge,
    },
    {
      title: 'Zero-Leak Privacy Architecture',
      desc: 'Private serial numbers, wallet contents, and verification answers are never exposed publicly.',
      icon: Lock,
    },
    {
      title: 'AI Detective Command Center',
      desc: 'Live agent status cards, structured JSON traces, and execution latency monitoring.',
      icon: Activity,
    },
    {
      title: 'Instant Recovery Notifications',
      desc: 'Automated in-app alerts with unread badges whenever candidate matches or reviews update.',
      icon: Bell,
    },
    {
      title: 'End-to-End Recovery Lifecycle',
      desc: 'Track items cleanly from Reported → Match Found → Verification → Admin Review → Recovered.',
      icon: CheckCircle2,
    },
  ];

  return (
    <div id="home" className="min-h-screen bg-[#080D1B] detective-grid text-[#F8FAFC]">
      {/* Navigation */}
      <header className="sticky top-0 z-30 bg-[#080D1B]/85 backdrop-blur-xl border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#3B82F6] via-[#22D3EE] to-[#8B5CF6] flex items-center justify-center shadow-lg shadow-[#3B82F6]/25">
              <Radar className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-[#F8FAFC] tracking-tight text-sm sm:text-base">
                {PROJECT_INFO.name}
              </span>
              <span className="hidden xl:inline-block ml-2 text-[10px] px-2 py-0.5 rounded-full bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/30">
                {PROJECT_INFO.hackathon}
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-[#94A3B8]">
            <a href="#home" className="hover:text-[#F8FAFC] transition-colors">Home</a>
            <a href="#how-it-works" className="hover:text-[#F8FAFC] transition-colors">How It Works</a>
            <a href="#features" className="hover:text-[#F8FAFC] transition-colors">Features</a>
            <a href="#agents" className="hover:text-[#F8FAFC] transition-colors">AI Agents</a>
            <a href="#team" className="hover:text-[#F8FAFC] transition-colors">Our Team</a>
            <a href="#about" className="hover:text-[#F8FAFC] transition-colors">About</a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeSwitcher />
            {user ? (
              <Link
                to={user.role === 'admin' ? '/admin' : '/dashboard'}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white text-xs sm:text-sm font-semibold"
              >
                Open Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium text-[#94A3B8] hover:text-white hover:bg-slate-800/60"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white text-xs sm:text-sm font-semibold shadow-lg shadow-[#3B82F6]/25"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section with Interactive AI Command Preview */}
      <section className="relative overflow-hidden pt-14 pb-20 sm:pt-20 sm:pb-24">
        <div className="absolute -top-24 left-1/3 w-[620px] h-[360px] bg-[#3B82F6]/15 blur-[130px] rounded-full pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#3B82F6]/15 border border-[#3B82F6]/30 text-[#22D3EE] text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              {PROJECT_INFO.university} • {PROJECT_INFO.hackathon}
            </div>

            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-[#F8FAFC] leading-tight">
              Lost Something?{' '}
              <span className="bg-gradient-to-r from-[#22D3EE] via-[#3B82F6] to-[#8B5CF6] bg-clip-text text-transparent">
                Let AI Find It.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#94A3B8] leading-relaxed max-w-2xl">
              An intelligent campus Lost &amp; Found platform powered by multi-agent AI and image intelligence. Report
              belongings, discover potential matches, verify ownership, and recover your items.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to={user ? '/report-lost' : '/login'}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white text-sm font-semibold shadow-xl shadow-[#3B82F6]/25"
              >
                <Search className="w-4 h-4" />
                Report Lost Item
              </Link>
              <Link
                to={user ? '/report-found' : '/login'}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl glass-card hover:border-[#22D3EE]/50 text-[#F8FAFC] text-sm font-semibold"
              >
                <PlusCircle className="w-4 h-4 text-[#22D3EE]" />
                Report Found Item
              </Link>
              <Link
                to={user ? '/agents' : '/login'}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/35 hover:bg-[#8B5CF6]/25 text-[#F8FAFC] text-sm font-semibold"
              >
                <Cpu className="w-4 h-4 text-[#8B5CF6]" />
                Explore AI Detective
              </Link>
            </div>
          </motion.div>

          {/* Animated AI Scanner & Interactive Match Preview */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-5 relative"
          >
            <div className="glass-card-strong rounded-3xl p-6 relative overflow-hidden shadow-2xl">
              {/* Animated Scanning Line */}
              <div className="absolute inset-x-0 h-10 bg-gradient-to-b from-transparent via-[#22D3EE]/20 to-transparent animate-scanline pointer-events-none" />

              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] animate-pulse" />
                  <span className="text-xs font-semibold text-[#F8FAFC]">AI Detective Command Preview</span>
                </div>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#22D3EE]/15 text-[#22D3EE]">
                  DEMO MATCH
                </span>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-[#080D1B]/80 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-[#F8FAFC]">Black Nylon Tech Backpack</div>
                    <div className="text-[11px] text-[#94A3B8]">Central Library ↔ Study Commons</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-extrabold text-[#22C55E] font-display">92/100</div>
                    <div className="text-[10px] text-[#22D3EE]">Strong Candidate</div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: 'Image AI', val: '94%' },
                    { label: 'Text NLP', val: '90%' },
                    { label: 'Zone + Time', val: '96%' },
                  ].map((b) => (
                    <div key={b.label} className="p-2.5 rounded-xl bg-[#0D1426] border border-slate-800">
                      <div className="text-sm font-bold text-[#22D3EE]">{b.val}</div>
                      <div className="text-[10px] text-[#94A3B8]">{b.label}</div>
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/30 text-[11px] text-[#22C55E] flex items-center justify-between">
                  <span>Agent 5: Private Ownership Questions Ready</span>
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* 6. Live Database Statistics */}
        <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-14 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Lost Reports Logged', value: stats.totalLost, accent: 'text-[#22D3EE]' },
            { label: 'Found Submissions', value: stats.totalFound, accent: 'text-[#3B82F6]' },
            { label: 'AI Candidate Matches', value: stats.totalMatches, accent: 'text-[#8B5CF6]' },
            { label: 'Agent Tasks Executed', value: stats.agentExecutions, accent: 'text-[#22C55E]' },
          ].map((s) => (
            <div key={s.label} className="glass-card rounded-2xl p-5 text-center">
              <div className={`text-3xl font-extrabold font-display ${s.accent}`}>{s.value}</div>
              <div className="text-xs text-[#94A3B8] mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 1. Problem & Solution */}
      <section className="py-16 border-t border-slate-800/80 bg-[#0D1426]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card rounded-2xl p-6 space-y-3 border-rose-500/20">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-300">The Problem</span>
            <h2 className="text-xl font-bold text-[#F8FAFC]">Manual Lost &amp; Found Fails at Campus Scale</h2>
            <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
              Students lose bags, electronics, and IDs across crowded buildings and events, while traditional notice
              boards rely on manual scrolling, incomplete descriptions, and risky public contact sharing.
            </p>
          </div>
          <div className="glass-card rounded-2xl p-6 space-y-3 border-[#22C55E]/25">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#22C55E]">Our AI Solution</span>
            <h2 className="text-xl font-bold text-[#F8FAFC]">Multi-Agent AI Investigation &amp; Private Verification</h2>
            <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
              Our 5-agent pipeline inspects images, text, campus coordinates, and timestamps automatically—then verifies
              the rightful owner privately and routes final handover approval through campus administrators.
            </p>
          </div>
        </div>
      </section>

      {/* 2. How It Works */}
      <section id="how-it-works" className="py-16 border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] mb-3">How It Works</h2>
            <p className="text-sm text-[#94A3B8]">
              Automated candidate discovery paired with human-in-the-loop administrator verification.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {howItWorks.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="glass-card rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-mono font-bold text-[#22D3EE]">STEP {item.step}</span>
                    <div className="w-9 h-9 rounded-xl bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center">
                      <Icon className="w-4 h-4 text-[#22D3EE]" />
                    </div>
                  </div>
                  <h3 className="text-base font-bold text-[#F8FAFC] mb-2">{item.title}</h3>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Five AI Agents */}
      <section id="agents" className="py-16 border-t border-slate-800/80 bg-[#0D1426]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] mb-3">
              Five Collaborating AI Detective Agents
            </h2>
            <p className="text-sm text-[#94A3B8]">
              Each agent executes a specialized investigative task and passes structured JSON evidence to the Central AI Orchestrator.
            </p>
          </div>
          <AgentPipelineVisual />
        </div>
      </section>

      {/* 3 & 5. Key Features + Intelligent Matching Engine */}
      <section id="features" className="py-16 border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] mb-3">Platform Capabilities &amp; Matching Engine</h2>
            <p className="text-sm text-[#94A3B8]">
              Built for speed, explainable confidence scoring, and strict ownership privacy.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="glass-card rounded-2xl p-6 hover:border-[#22D3EE]/35 transition-all">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3B82F6]/25 to-[#8B5CF6]/20 border border-[#3B82F6]/30 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5 text-[#22D3EE]" />
                  </div>
                  <h3 className="text-base font-semibold text-[#F8FAFC] mb-2">{f.title}</h3>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="glass-card-strong rounded-2xl p-6 flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h3 className="text-lg font-bold text-[#F8FAFC]">Configurable Weighted Matching Formula</h3>
              <p className="text-xs sm:text-sm text-[#94A3B8]">
                Scores classify candidates as Strong (85–100), Possible (65–84), Weak (40–64), or Low Priority (&lt;40) — and never auto-approve ownership without human review.
              </p>
            </div>
            <div className="grid grid-cols-5 gap-2.5 w-full lg:w-auto text-center">
              {[
                { label: 'Image', pct: '35%' },
                { label: 'Text', pct: '25%' },
                { label: 'Category', pct: '15%' },
                { label: 'Location', pct: '15%' },
                { label: 'Date', pct: '10%' },
              ].map((w) => (
                <div key={w.label} className="p-3 rounded-xl bg-[#080D1B] border border-slate-800">
                  <div className="text-sm font-bold text-[#22D3EE]">{w.pct}</div>
                  <div className="text-[10px] text-[#94A3B8]">{w.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Website Theme Selector Showcase */}
          <div className="glass-card rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#22D3EE]">
                Customizable Interface
              </span>
              <h3 className="text-base font-bold text-[#F8FAFC] mt-0.5">
                Switch Between 4 Command Center Website Themes
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Preview Cyber Navy, Aurora Emerald, Royal Midnight, or Arctic Daylight across the entire site.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {themes.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    theme === t.id
                      ? 'bg-[#3B82F6]/20 border-[#22D3EE] text-[#22D3EE]'
                      : 'glass-card text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <span className="flex -space-x-1">
                    {t.swatches.map((c) => (
                      <span
                        key={c}
                        className="w-3 h-3 rounded-full border border-white/25"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </span>
                  {t.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Meet Our Team */}
      <section id="team" className="py-16 border-t border-slate-800/80 bg-[#0D1426]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <TeamSection />
          <div className="mt-6 text-center">
            <Link
              to="/team"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl glass-card hover:border-[#22D3EE]/40 text-xs font-semibold text-[#22D3EE]"
            >
              View Full Team &amp; Project Mission Page
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 8. University Information & About */}
      <section id="about" className="py-16 border-t border-slate-800/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-8">
          <div className="glass-card rounded-3xl p-8 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#22D3EE]">
                <GraduationCap className="w-4 h-4" />
                University &amp; Hackathon Identity
              </div>
              <h2 className="text-2xl font-bold text-[#F8FAFC]">{PROJECT_INFO.university}</h2>
              <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
                Developed for <strong className="text-[#F8FAFC]">{PROJECT_INFO.hackathon}</strong> by a dedicated team
                of six students to modernize campus lost-and-found management with responsible AI.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-[#080D1B]/80 border border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#94A3B8]">Project</span>
                <span className="font-semibold text-[#F8FAFC]">{PROJECT_INFO.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#94A3B8]">Tagline</span>
                <span className="font-semibold text-[#22D3EE]">{PROJECT_INFO.tagline}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#94A3B8]">Team Leader</span>
                <span className="font-semibold text-[#22C55E]">Peddireddy Sai Kumar Reddy (252U1R8075)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#94A3B8]">Team Size</span>
                <span className="font-semibold text-[#F8FAFC]">6 Students</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9. Final Call to Action */}
      <section className="py-16 border-t border-slate-800/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-8">
          <div className="glass-card-strong rounded-3xl p-8 sm:p-12 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] mb-3">
              Ready to Launch the AI Detective Command Center?
            </h2>
            <p className="text-sm text-[#94A3B8] max-w-xl mx-auto mb-7">
              Try the seeded demo student or administrator accounts in one click, or register your Aurora University
              student profile to report an item live.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white font-semibold text-sm"
              >
                Open Demo Login
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/team"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-700 hover:border-[#22D3EE]/50 text-[#F8FAFC] font-semibold text-sm"
              >
                Meet Our 6-Student Team
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 10. Footer */}
      <footer className="border-t border-slate-800/80 py-8 text-xs text-[#94A3B8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>
            <strong className="text-[#F8FAFC]">{PROJECT_INFO.name}</strong> — &ldquo;{PROJECT_INFO.tagline}&rdquo;
          </span>
          <span>
            {PROJECT_INFO.university} • {PROJECT_INFO.hackathon} • Six Students — One AI-Powered Mission
          </span>
        </div>
      </footer>
    </div>
  );
}
