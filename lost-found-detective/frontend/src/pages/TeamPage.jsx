import { Link } from 'react-router-dom';
import { Radar, ArrowLeft, Target, Sparkles, GraduationCap } from 'lucide-react';
import TeamSection from '../components/TeamSection';
import ThemeSwitcher from '../components/ThemeSwitcher';
import { PROJECT_INFO } from '../config/teamConfig';
import { useAuth } from '../context/AuthContext';

export default function TeamPage() {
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

          <div className="flex items-center gap-3">
            <ThemeSwitcher compact />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-[#94A3B8] hover:text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </Link>
            <Link
              to={user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/login'}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white text-xs font-semibold"
            >
              {user ? 'Open Workspace' : 'Sign In'}
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-14 space-y-14">
        {/* Title & Introduction */}
        <section className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#3B82F6]/15 border border-[#3B82F6]/30 text-[#22D3EE] text-xs font-semibold">
            <GraduationCap className="w-4 h-4" />
            {PROJECT_INFO.university} • {PROJECT_INFO.hackathon}
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#F8FAFC]">
            Meet the Minds Behind the Detective.
          </h1>
          <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
            Six engineering students from <strong className="text-[#F8FAFC]">{PROJECT_INFO.university}</strong>{' '}
            collaborated for <strong className="text-[#F8FAFC]">{PROJECT_INFO.hackathon}</strong> to build an
            intelligent, privacy-first multi-agent Lost &amp; Found platform for campuses and large events.
          </p>
        </section>

        {/* Team Cards */}
        <TeamSection showHeader={false} showUniversityBanner />

        {/* About Our Team & Mission Statement */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-[#22D3EE]" />
            </div>
            <h2 className="text-lg font-bold text-[#F8FAFC]">About Our Team</h2>
            <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
              Led by <strong className="text-[#F8FAFC]">Peddireddy Sai Kumar Reddy (252U1R8075)</strong> alongside
              Anesh, Saidinesh, Charan, Sivamani, and Raghavendra, our six-member student team combined full-stack
              React &amp; Node.js engineering with vision AI and multi-agent orchestration to solve real campus recovery
              challenges.
            </p>
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 flex items-center justify-center">
              <Target className="w-5 h-5 text-[#22C55E]" />
            </div>
            <h2 className="text-lg font-bold text-[#F8FAFC]">Project Mission Statement</h2>
            <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">{PROJECT_INFO.missionStatement}</p>
          </div>
        </section>
      </main>
    </div>
  );
}
