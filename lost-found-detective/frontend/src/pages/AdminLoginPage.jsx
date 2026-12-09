import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Shield,
  Lock,
  Eye,
  EyeOff,
  AlertTriangle,
  ArrowLeft,
  KeyRound,
  CheckCircle2,
  ShieldCheck,
  Activity,
  Fingerprint,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PROJECT_INFO } from '../config/teamConfig';
import ThemeSwitcher from '../components/ThemeSwitcher';
import api from '../services/api';

export default function AdminLoginPage() {
  const { adminLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your administrator email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await adminLogin(email.trim(), password);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Invalid administrator credentials or insufficient privileges.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotMsg('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email: forgotEmail });
      setForgotMsg(data.message);
    } catch (err) {
      setForgotMsg(err.response?.data?.message || 'Unable to process reset request.');
    }
  };

  return (
    <div className="min-h-screen bg-[#080D1B] detective-grid flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-4 right-4 z-20">
        <ThemeSwitcher />
      </div>
      <div className="absolute -top-32 -left-24 w-[500px] h-[500px] bg-[#8B5CF6]/15 blur-[140px] rounded-full pointer-events-none" />
      <div className="absolute -bottom-32 -right-24 w-[500px] h-[500px] bg-[#3B82F6]/15 blur-[140px] rounded-full pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-[#8B5CF6]/30 shadow-2xl shadow-[#8B5CF6]/10 bg-[#0D1426]/95 backdrop-blur-xl"
      >
        {/* Left Control Center Panel */}
        <div className="lg:col-span-5 p-7 sm:p-8 bg-gradient-to-br from-[#0D1426] via-[#121D33] to-[#1a1438] border-b lg:border-b-0 lg:border-r border-slate-800/80 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#8B5CF6]/15 border border-[#8B5CF6]/35 text-[#8B5CF6] text-[11px] font-semibold uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-[#8B5CF6] animate-pulse" />
              Restricted Access
            </div>

            <div>
              <h2 className="text-xl font-bold text-[#F8FAFC] mb-2">Platform Control Center</h2>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Reserved exclusively for authorized {PROJECT_INFO.university} Lost &amp; Found administrators. Student
                accounts are blocked from this gateway.
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  icon: Fingerprint,
                  title: 'Role-Verified Authentication',
                  desc: 'Strict MongoDB admin role validation & bcrypt verification',
                },
                {
                  icon: Activity,
                  title: 'Oversight & Audit Logs',
                  desc: 'Inspect private verification answers & recovery handovers',
                },
                {
                  icon: ShieldCheck,
                  title: 'JWT Protected Routes',
                  desc: 'Rate-limited endpoint with server-side RBAC enforcement',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-3 rounded-xl bg-[#080D1B]/70 border border-slate-800/80 flex items-start gap-3"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-[#8B5CF6]" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[#F8FAFC]">{item.title}</div>
                      <div className="text-[11px] text-[#94A3B8]">{item.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-[11px] text-[#94A3B8] flex items-center justify-between pt-4 border-t border-slate-800/80">
            <span className="inline-flex items-center gap-1.5 text-[#22C55E]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
              ADMIN GATEWAY ONLINE
            </span>
            <span>{PROJECT_INFO.hackathon}</span>
          </div>
        </div>

        {/* Right Admin Login Form */}
        <div className="lg:col-span-7 p-7 sm:p-9 flex flex-col justify-center">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#3B82F6] to-[#8B5CF6] flex items-center justify-center mx-auto mb-3 shadow-lg shadow-[#8B5CF6]/30">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-[#F8FAFC]">Administrator Access</h1>
            <p className="text-xs text-[#94A3B8] mt-1">
              Secure access to the Lost &amp; Found Detective management system.
            </p>
          </div>

          <div className="mb-5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
            <span>
              Security Notice: Sign in with the administrator credentials configured in{' '}
              <code className="text-amber-100">backend/.env</code> (<code>ADMIN_EMAIL</code> /{' '}
              <code>ADMIN_PASSWORD</code>) or provisioned via <code>createAdmin.js</code>. Student accounts cannot
              access this portal.
            </span>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {forgotMode ? (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Administrator Email</label>
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="admin@aurora.edu.in"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B] border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>
              {forgotMsg && (
                <div className="p-3 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E] text-xs flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{forgotMsg}</span>
                </div>
              )}
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                Request Admin Reset
              </button>
              <button
                type="button"
                onClick={() => setForgotMode(false)}
                className="w-full text-xs text-[#94A3B8] hover:text-white cursor-pointer"
              >
                Back to Administrator Login
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Admin Email</label>
                <input
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@aurora.edu.in"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B] border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-300">Admin Password</label>
                  <button
                    type="button"
                    onClick={() => setForgotMode(true)}
                    className="text-xs text-[#8B5CF6] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#080D1B] border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-white cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] hover:opacity-95 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#8B5CF6]/25 cursor-pointer disabled:opacity-60"
              >
                <Lock className="w-4 h-4" />
                {submitting ? 'Verifying Administrator Credentials...' : 'Secure Login'}
              </button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
            <Link to="/" className="inline-flex items-center gap-1.5 hover:text-white">
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Main Website
            </Link>
            <div className="flex items-center gap-3">
              <Link to="/admin/register" className="text-[#8B5CF6] hover:underline font-medium">
                Create Admin Account
              </Link>
              <Link to="/login" className="text-[#22D3EE] hover:underline">
                Student Login →
              </Link>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
