import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShieldPlus,
  Eye,
  EyeOff,
  AlertTriangle,
  ArrowLeft,
  KeyRound,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PROJECT_INFO } from '../config/teamConfig';
import ThemeSwitcher from '../components/ThemeSwitcher';

export default function AdminRegisterPage() {
  const { adminRegister } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    department: 'Campus Security & Lost-Found Office',
    setupKey: '',
    password: '',
    confirmPassword: '',
  });
  const [showKey, setShowKey] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (form.password.length < 8) {
      setError('Administrator password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await adminRegister({
        name: form.name,
        email: form.email,
        department: form.department,
        setupKey: form.setupKey,
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      setSuccessMsg('Administrator account created! Redirecting to Admin Dashboard...');
      setTimeout(() => navigate('/admin/dashboard', { replace: true }), 400);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register administrator account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D1B] detective-grid flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-4 right-4 z-20">
        <ThemeSwitcher />
      </div>
      <div className="absolute -top-24 left-1/3 w-[520px] h-[340px] bg-[#8B5CF6]/15 blur-[130px] rounded-full pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-lg glass-card-strong rounded-3xl p-7 sm:p-8 shadow-2xl border border-[#8B5CF6]/35"
      >
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#3B82F6] to-[#8B5CF6] flex items-center justify-center mx-auto mb-3 shadow-lg shadow-[#8B5CF6]/30">
            <ShieldPlus className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Administrator Registration</h1>
          <p className="text-xs text-[#94A3B8] mt-1">
            {PROJECT_INFO.university} • Provision a verified admin account with your setup key
          </p>
        </div>

        <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200 flex items-start gap-2">
          <KeyRound className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
          <span>
            Requires the backend <code className="text-amber-100">ADMIN_SETUP_KEY</code> defined in{' '}
            <code className="text-amber-100">backend/.env</code> so unauthorized visitors cannot self-register as
            administrators.
          </span>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E] text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Peddireddy Sai Kumar Reddy"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Department / Office *</label>
              <input
                type="text"
                required
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Administrator Email *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="admin@aurora.edu.in"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Administrator Setup Key (`ADMIN_SETUP_KEY`) *
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                required
                value={form.setupKey}
                onChange={(e) => setForm({ ...form, setupKey: e.target.value })}
                placeholder="Enter setup key from backend/.env"
                className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-white cursor-pointer"
                aria-label={showKey ? 'Hide setup key' : 'Show setup key'}
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Password (min 8 chars) *</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-white cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Confirm Password *</label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] hover:opacity-95 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#8B5CF6]/25 cursor-pointer disabled:opacity-60"
          >
            <Lock className="w-4 h-4" />
            {submitting ? 'Creating Administrator...' : 'Create Administrator Account'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
          <Link to="/admin/login" className="inline-flex items-center gap-1.5 text-[#8B5CF6] hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Admin Login
          </Link>
          <Link to="/register" className="text-[#22D3EE] hover:underline">
            Student Registration →
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
