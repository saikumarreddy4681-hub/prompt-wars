import { Link } from 'react-router-dom';
import {
  Radar,
  ArrowLeft,
  ArrowRight,
  Camera,
  Sparkles,
  Lock,
  ShieldCheck,
  GitMerge,
  Bell,
  Activity,
  CheckCircle2,
  GraduationCap,
} from 'lucide-react';
import { PROJECT_INFO } from '../config/teamConfig';
import TeamSection from '../components/TeamSection';
import AgentPipelineVisual from '../components/AgentPipelineVisual';
import ThemeSwitcher from '../components/ThemeSwitcher';
import { useAuth } from '../context/AuthContext';

function PublicShell({ title, subtitle, children }) {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-[#080D1B] detective-grid text-[#F8FAFC]">
      <header className="sticky top-0 z-30 bg-[#080D1B]/85 backdrop-blur-xl border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#3B82F6] via-[#22D3EE] to-[#8B5CF6] flex items-center justify-center">
              <Radar className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-[#F8FAFC]">{PROJECT_INFO.name}</span>
          </Link>

          <nav className="hidden md:flex items-center gap-5 text-xs font-medium text-[#94A3B8]">
            <Link to="/" className="hover:text-white">Home</Link>
            <Link to="/how-it-works" className="hover:text-white">How It Works</Link>
            <Link to="/features" className="hover:text-white">Features</Link>
            <Link to="/team" className="hover:text-white">Our Team</Link>
            <Link to="/about" className="hover:text-white">About</Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeSwitcher compact />
            <Link to="/" className="inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-white">
              <ArrowLeft className="w-3.5 h-3.5" />
              Home
            </Link>
            <Link
              to={user ? (user.role === 'admin' ? '/admin/dashboard' : '/dashboard') : '/login'}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white text-xs font-semibold"
            >
              {user ? 'Dashboard' : 'Login'}
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-12 space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#F8FAFC]">{title}</h1>
          <p className="text-sm sm:text-base text-[#94A3B8]">{subtitle}</p>
        </div>
        {children}
      </main>
    </div>
  );
}

export function AboutPage() {
  return (
    <PublicShell
      title={`About ${PROJECT_INFO.name}`}
      subtitle={`${PROJECT_INFO.university} • ${PROJECT_INFO.hackathon} — "${PROJECT_INFO.tagline}"`}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-6 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#22D3EE]">
            <GraduationCap className="w-4 h-4" />
            University &amp; Hackathon Mission
          </div>
          <h2 className="text-xl font-bold text-[#F8FAFC]">{PROJECT_INFO.university}</h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">{PROJECT_INFO.missionStatement}</p>
        </div>
        <div className="glass-card rounded-2xl p-6 space-y-3">
          <h2 className="text-xl font-bold text-[#F8FAFC]">Why Multi-Agent AI?</h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
            Instead of manual lost-and-found spreadsheets or generic chatbots, five specialized AI agents inspect
            photographs, text descriptions, campus coordinates, and timestamps collaboratively while keeping sensitive
            identifying clues strictly private until human administrator verification.
          </p>
        </div>
      </div>
      <TeamSection />
    </PublicShell>
  );
}

export function HowItWorksPage() {
  const steps = [
    {
      step: '01',
      title: 'Submit Lost or Found Report',
      desc: 'Upload a photograph, campus location, date/time, and private identifying details.',
      icon: Camera,
    },
    {
      step: '02',
      title: 'Five Collaborating AI Agents',
      desc: 'Image, Description, Location & Time, Matching, and Verification agents execute in a traced pipeline.',
      icon: Sparkles,
    },
    {
      step: '03',
      title: 'Private Ownership Verification',
      desc: 'Claimants answer private questions without exposing hidden clues to other users.',
      icon: Lock,
    },
    {
      step: '04',
      title: 'Admin Approval & Handover',
      desc: 'Administrators review verification consistency and mark items as RECOVERED upon handover.',
      icon: ShieldCheck,
    },
  ];

  return (
    <PublicShell
      title="How The AI Detective Works"
      subtitle="From report submission to verified campus handover in four transparent stages"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {steps.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.step} className="glass-card rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-mono font-bold text-[#22D3EE]">STEP {s.step}</span>
                <Icon className="w-5 h-5 text-[#22D3EE]" />
              </div>
              <h3 className="text-base font-bold text-[#F8FAFC] mb-2">{s.title}</h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">{s.desc}</p>
            </div>
          );
        })}
      </div>
      <AgentPipelineVisual />
      <div className="text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white text-sm font-semibold"
        >
          Try the Live Workflow
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </PublicShell>
  );
}

export function FeaturesPage() {
  const list = [
    { title: 'Vision-Capable Image Intelligence', desc: 'Extracts category, color, material, and visual traits via Gemini Vision + metadata fallback.', icon: Camera },
    { title: 'Configurable Matching Engine', desc: 'Weighted 0–100 scoring (Image 35%, Description 25%, Category 15%, Location 15%, Date 10%).', icon: GitMerge },
    { title: 'Private Ownership Verification', desc: 'Secret questions and hidden answers isolated from finders and public listings.', icon: Lock },
    { title: 'AI Detective Command Center', desc: 'Live execution monitor for all 5 collaborating agents with structured JSON payloads.', icon: Activity },
    { title: 'In-App Notifications', desc: 'Real-time unread alerts for matches, verification prompts, and recovery decisions.', icon: Bell },
    { title: 'Role-Based Admin Oversight', desc: 'Dedicated Admin portal with student search, suspicious report flags, and Recharts analytics.', icon: CheckCircle2 },
  ];

  return (
    <PublicShell
      title="Platform Features"
      subtitle="Built as a commercial-grade AI SaaS command center for campus recovery"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {list.map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.title} className="glass-card rounded-2xl p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center">
                <Icon className="w-5 h-5 text-[#22D3EE]" />
              </div>
              <h3 className="text-base font-bold text-[#F8FAFC]">{f.title}</h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">{f.desc}</p>
            </div>
          );
        })}
      </div>
    </PublicShell>
  );
}
