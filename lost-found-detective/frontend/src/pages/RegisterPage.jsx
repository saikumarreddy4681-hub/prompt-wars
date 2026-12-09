import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Radar, UserPlus, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PROJECT_INFO } from '../config/teamConfig';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    registrationNumber: '',
    department: '',
    yearOfStudy: '1st Year',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Password and Confirm Password must match.');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        registrationNumber: form.registrationNumber,
        department: form.department,
        yearOfStudy: form.yearOfStudy,
        password: form.password,
        confirmPassword: form.confirmPassword,
        contactInfo: {
          campusId: form.registrationNumber,
          department: form.department,
          preferredContact: 'in-app',
        },
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D1B] detective-grid flex items-center justify-center p-4">
      <div className="w-full max-w-lg glass-card-strong rounded-3xl p-7 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <Link
            to="/"
            className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3B82F6] via-[#22D3EE] to-[#8B5CF6] flex items-center justify-center"
          >
            <Radar className="w-5 h-5 text-white" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-[#F8FAFC]">Student Registration</h1>
            <p className="text-xs text-[#94A3B8]">{PROJECT_INFO.university} • {PROJECT_INFO.name}</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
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
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Registration Number *</label>
              <input
                type="text"
                required
                value={form.registrationNumber}
                onChange={(e) => setForm({ ...form, registrationNumber: e.target.value.toUpperCase() })}
                placeholder="e.g., 252U1R8075"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC] uppercase focus:outline-none focus:border-[#22D3EE]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">University Email *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="student@aurora.edu.in"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Department *</label>
              <input
                type="text"
                required
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                placeholder="e.g., CSE / AI & ML"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Year of Study *</label>
              <select
                value={form.yearOfStudy}
                onChange={(e) => setForm({ ...form, yearOfStudy: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="Postgraduate">Postgraduate</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Password (min 6 chars) *</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Confirm Password *</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] hover:opacity-95 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
          >
            <UserPlus className="w-4 h-4" />
            {submitting ? 'Creating Student Profile...' : 'Register Student Account'}
          </button>
        </form>

        <p className="text-center text-xs text-[#94A3B8] mt-5">
          Already registered?{' '}
          <Link to="/login" className="text-[#22D3EE] hover:underline font-medium">
            Sign In
          </Link>
        </p>
        <p className="text-center text-[11px] text-[#94A3B8] mt-2">
          University Staff?{' '}
          <Link to="/admin/register" className="text-[#8B5CF6] hover:underline font-medium">
            Administrator Registration (Setup Key) →
          </Link>
        </p>
      </div>
    </div>
  );
}
