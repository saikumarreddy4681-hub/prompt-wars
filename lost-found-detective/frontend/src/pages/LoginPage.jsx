import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Radar,
  LogIn,
  AlertCircle,
  GraduationCap,
  KeyRound,
  CheckCircle2,
  Eye,
  EyeOff,
  Shield,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PROJECT_INFO } from '../config/teamConfig';
import ThemeSwitcher from '../components/ThemeSwitcher';
import api from '../services/api';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!identifier.trim() || !password) {
      setError('Please enter your registration number or university email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedUser = await login(identifier.trim(), password, rememberMe);
      setSuccessMsg('Login successful! Redirecting to dashboard...');
      setTimeout(() => {
        navigate(loggedUser.role === 'admin' ? '/admin/dashboard' : '/dashboard');
      }, 350);
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoStudent = async () => {
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      await login('alex.student@campus.edu', 'Student@123', true);
      setSuccessMsg('Signed in as Demo Student! Redirecting...');
      setTimeout(() => navigate('/dashboard'), 300);
    } catch (err) {
      setError(err.response?.data?.message || 'Demo student login failed.');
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
      setForgotMsg(err.response?.data?.message || 'Could not process reset request.');
    }
  };

  return (
    <div className="min-h-screen bg-[#080D1B] detective-grid flex items-center justify-center p-4 relative">
      <div className="absolute top-4 right-4">
        <ThemeSwitcher />
      </div>
      <div className="w-full max-w-md glass-card-strong rounded-3xl p-7 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <Link
            to="/"
            className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3B82F6] via-[#22D3EE] to-[#8B5CF6] flex items-center justify-center"
          >
            <Radar className="w-5 h-5 text-white" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-[#F8FAFC]">
              {forgotMode ? 'Reset Password' : 'Student Sign In'}
            </h1>
            <p className="text-xs text-[#94A3B8]">
              {forgotMode
                ? 'Request password recovery instructions'
                : `${PROJECT_INFO.university} • ${PROJECT_INFO.name}`}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E] text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {forgotMode ? (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">University Email</label>
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="student@aurora.edu.in"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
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
              Send Reset Request
            </button>
            <button
              type="button"
              onClick={() => setForgotMode(false)}
              className="w-full text-xs text-[#94A3B8] hover:text-white cursor-pointer"
            >
              Back to Sign In
            </button>
          </form>
        ) : (
          <>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Registration Number or University Email
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g., 252U1R8001 or alex.student@campus.edu"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-300">Password</label>
                  <button
                    type="button"
                    onClick={() => setForgotMode(true)}
                    className="text-xs text-[#22D3EE] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-white cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#94A3B8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-700 bg-[#080D1B] text-[#3B82F6]"
                />
                Remember me on this device
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] hover:opacity-95 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                {submitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>

            {/* Demo Student Login & Separate Admin Portal Link */}
            <div className="mt-6 pt-5 border-t border-slate-800 space-y-3">
              <button
                type="button"
                disabled={submitting}
                onClick={handleDemoStudent}
                className="w-full p-2.5 rounded-xl bg-[#22D3EE]/10 hover:bg-[#22D3EE]/20 border border-[#22D3EE]/30 text-left transition-colors cursor-pointer flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#22D3EE]">
                    <GraduationCap className="w-4 h-4" />
                    Quick Demo Student Sign-In
                  </div>
                  <div className="text-[10px] text-[#94A3B8] mt-0.5">
                    alex.student@campus.edu (Reg: 252U1R8001)
                  </div>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">DEMO</span>
              </button>

              <Link
                to="/admin/login"
                className="w-full p-2.5 rounded-xl bg-[#8B5CF6]/10 hover:bg-[#8B5CF6]/20 border border-[#8B5CF6]/30 flex items-center justify-between text-xs font-semibold text-[#8B5CF6] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  Administrator Portal Access
                </span>
                <span>→</span>
              </Link>
            </div>
          </>
        )}

        <p className="text-center text-xs text-[#94A3B8] mt-5">
          New student?{' '}
          <Link to="/register" className="text-[#22D3EE] hover:underline font-medium">
            Register Student Account
          </Link>
        </p>
      </div>
    </div>
  );
}
