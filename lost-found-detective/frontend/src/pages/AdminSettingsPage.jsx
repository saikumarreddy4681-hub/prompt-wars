import { useEffect, useState } from 'react';
import { Sliders, FolderPlus, Trash2, CheckCircle2, Palette } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useTheme } from '../context/ThemeContext';
import api from '../services/api';

export default function AdminSettingsPage() {
  const { theme, setTheme, themes } = useTheme();
  const [weights, setWeights] = useState({ image: 0.35, description: 0.25, category: 0.15, location: 0.15, date: 0.1 });
  const [categories, setCategories] = useState([]);
  const [newCatName, setNewCatName] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const loadSettings = async () => {
    try {
      const [wRes, cRes] = await Promise.all([api.get('/admin/weights'), api.get('/admin/categories')]);
      if (wRes.data?.config?.weights) setWeights(wRes.data.config.weights);
      setCategories(cRes.data?.categories || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const saveWeights = async (e) => {
    e.preventDefault();
    setSavedMsg('');
    await api.put('/admin/weights', { weights });
    setSavedMsg('Matching Engine weights saved.');
  };

  const addCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await api.post('/admin/categories', { name: newCatName.trim() });
    setNewCatName('');
    loadSettings();
  };

  const deleteCategory = async (id) => {
    await api.delete(`/admin/categories/${id}`);
    loadSettings();
  };

  return (
    <DashboardLayout
      title="Admin Settings"
      subtitle="Configure Matching Engine weights and manage campus item categories"
    >
      <div className="space-y-6">
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
            <Palette className="w-4 h-4 text-[#22D3EE]" />
            Website Theme Preferences
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {themes.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  theme === t.id
                    ? 'bg-[#3B82F6]/15 border-[#22D3EE] text-[#F8FAFC]'
                    : 'bg-[#080D1B]/70 border-slate-800 text-[#94A3B8] hover:text-white'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold">{t.name}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">{t.badge}</span>
                </div>
                <div className="flex gap-1.5">
                  {t.swatches.map((c) => (
                    <span key={c} className="w-5 h-5 rounded-full border border-white/20" style={{ backgroundColor: c }} />
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={saveWeights} className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#22D3EE]" />
              Matching Engine Weights
            </h2>
            {savedMsg && (
              <span className="text-xs text-[#22C55E] inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {savedMsg}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            {[
              { key: 'image', label: 'Image (35%)' },
              { key: 'description', label: 'Description (25%)' },
              { key: 'category', label: 'Category (15%)' },
              { key: 'location', label: 'Location (15%)' },
              { key: 'date', label: 'Date/Time (10%)' },
            ].map((w) => (
              <div key={w.key}>
                <label className="block text-xs text-[#94A3B8] mb-1">{w.label}</label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="1"
                  value={weights[w.key] ?? 0}
                  onChange={(e) => setWeights({ ...weights, [w.key]: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-[#080D1B] border border-slate-700 text-sm text-white"
                />
              </div>
            ))}
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white text-xs font-semibold cursor-pointer"
          >
            Save Weights
          </button>
        </form>

        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-[#22D3EE]" />
            Item Categories ({categories.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <span
                key={c._id}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#080D1B] border border-slate-700 text-xs text-[#F8FAFC]"
              >
                {c.name}
                <button
                  onClick={() => deleteCategory(c._id)}
                  className="text-[#94A3B8] hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <form onSubmit={addCategory} className="flex gap-2 max-w-md">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="New category..."
              className="flex-1 px-3 py-2 rounded-xl bg-[#080D1B] border border-slate-700 text-xs text-white"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#22D3EE]/20 border border-[#22D3EE]/40 text-[#22D3EE] text-xs font-semibold cursor-pointer"
            >
              Add Category
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
