import { useState } from 'react';
import { UserCircle, Save, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { PROJECT_INFO } from '../config/teamConfig';
import api from '../services/api';

export default function UserProfilePage() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    registrationNumber: user?.registrationNumber || user?.contactInfo?.campusId || '',
    department: user?.department || user?.contactInfo?.department || '',
    yearOfStudy: user?.yearOfStudy || '2nd Year',
    phone: user?.contactInfo?.phone || '',
    preferredContact: user?.contactInfo?.preferredContact || 'in-app',
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await api.put('/auth/profile', {
        name: form.name,
        registrationNumber: form.registrationNumber,
        department: form.department,
        yearOfStudy: form.yearOfStudy,
        contactInfo: {
          phone: form.phone,
          campusId: form.registrationNumber,
          department: form.department,
          preferredContact: form.preferredContact,
        },
      });
      await refreshUser();
      setSavedMsg('Profile updated successfully.');
    } catch (err) {
      setSavedMsg(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="My Profile"
      subtitle={`${PROJECT_INFO.university} • Private student identity & notification preferences`}
    >
      <div className="max-w-2xl glass-card-strong rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-4 pb-6 mb-6 border-b border-slate-800">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#3B82F6]/30 to-[#8B5CF6]/30 border border-[#22D3EE]/30 flex items-center justify-center">
            <UserCircle className="w-8 h-8 text-[#22D3EE]" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#F8FAFC]">{user?.name}</h2>
            <p className="text-xs text-[#94A3B8]">
              {user?.email} • Reg No:{' '}
              <span className="font-mono text-[#22D3EE]">
                {user?.registrationNumber || user?.contactInfo?.campusId || 'Not set'}
              </span>{' '}
              • Role: <span className="uppercase text-[#8B5CF6] font-semibold">{user?.role}</span>
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Registration Number</label>
              <input
                type="text"
                value={form.registrationNumber}
                onChange={(e) => setForm({ ...form, registrationNumber: e.target.value.toUpperCase() })}
                placeholder="252U1R8075"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC] uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Department</label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Year of Study</label>
              <select
                value={form.yearOfStudy}
                onChange={(e) => setForm({ ...form, yearOfStudy: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC]"
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="Postgraduate">Postgraduate</option>
                <option value="Staff">Staff</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Phone Number (Private)</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Notification Preference</label>
              <select
                value={form.preferredContact}
                onChange={(e) => setForm({ ...form, preferredContact: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B]/90 border border-slate-700 text-sm text-[#F8FAFC]"
              >
                <option value="in-app">In-App Notifications Only</option>
                <option value="email">In-App + Email Alerts</option>
                <option value="phone">In-App + Phone (Admin Only)</option>
              </select>
            </div>
          </div>

          {savedMsg && (
            <div className="p-3 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E] text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              {savedMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white text-sm font-semibold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
