import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, PlusCircle, CheckCircle2, AlertCircle, Camera, Shield } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import api from '../services/api';

export default function ReportFoundPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [zones, setZones] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const [form, setForm] = useState({
    itemName: '',
    category: 'Backpacks & Bags',
    description: '',
    foundLocation: 'Library Study Commons',
    foundDate: new Date().toISOString().slice(0, 10),
    foundTime: '15:00',
    distinctiveFeatures: '',
    privateVerificationNotes: '',
    custodyStatus: 'SECURITY_DESK',
  });

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/zones')])
      .then(([cRes, zRes]) => {
        if (cRes.data?.categories?.length) setCategories(cRes.data.categories);
        if (zRes.data?.zones?.length) setZones(zRes.data.zones);
      })
      .catch(() => {});
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (imageFile) fd.append('image', imageFile);

      const { data } = await api.post('/found', fd);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit found item.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Report a Found Item"
      subtitle="Submit found belongings — the AI Orchestrator automatically searches lost reports without leaking private clues"
    >
      {result ? (
        <div className="max-w-2xl mx-auto glass-card-strong rounded-3xl p-8 text-center">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-7 h-7 text-emerald-300" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Found Submission Recorded!</h2>
          <p className="text-sm text-slate-300 mb-6">
            AI Orchestrator Trace <span className="font-mono text-cyan-300">{result.aiWorkflow?.traceId}</span> automatically
            searched open lost reports and notified matching owners.
          </p>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800">
              <div className="text-2xl font-bold text-cyan-300">{result.aiWorkflow?.matchesFound || 0}</div>
              <div className="text-xs text-slate-400">Potential Lost Matches</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800">
              <div className="text-2xl font-bold text-emerald-300">{result.aiWorkflow?.topMatchScore || 0}/100</div>
              <div className="text-xs text-slate-400">Top Confidence Score</div>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => navigate('/my-reports')}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-semibold cursor-pointer"
            >
              View My Reports
            </button>
            <button
              onClick={() => navigate(`/agents?trace=${result.aiWorkflow?.traceId}`)}
              className="px-5 py-2.5 rounded-xl glass-card text-slate-200 text-sm font-semibold cursor-pointer"
            >
              Inspect Agent Pipeline
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 glass-card rounded-2xl p-6 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Item Name *</label>
                <input
                  type="text"
                  required
                  value={form.itemName}
                  onChange={(e) => setForm({ ...form, itemName: e.target.value })}
                  placeholder="e.g., Black Laptop Backpack"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                >
                  {(categories.length
                    ? categories
                    : [{ name: 'Backpacks & Bags' }, { name: 'Electronics' }, { name: 'Wallets & IDs' }, { name: 'Other' }]
                  ).map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Publicly Safe Description *</label>
              <textarea
                rows={4}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe appearance without revealing sensitive contents (ID numbers, cash, secret marks)..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Found Location *</label>
                <input
                  type="text"
                  list="campus-zones-found"
                  required
                  value={form.foundLocation}
                  onChange={(e) => setForm({ ...form, foundLocation: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
                <datalist id="campus-zones-found">
                  {zones.map((z) => (
                    <option key={z.name} value={z.name} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Found Date *</label>
                <input
                  type="date"
                  required
                  value={form.foundDate}
                  onChange={(e) => setForm({ ...form, foundDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Found Time</label>
                <input
                  type="time"
                  value={form.foundTime}
                  onChange={(e) => setForm({ ...form, foundTime: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Visible Characteristics (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.distinctiveFeatures}
                  onChange={(e) => setForm({ ...form, distinctiveFeatures: e.target.value })}
                  placeholder="e.g., silver zipper pulls, nylon straps"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Current Custody Status *</label>
                <select
                  value={form.custodyStatus}
                  onChange={(e) => setForm({ ...form, custodyStatus: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="SECURITY_DESK">Campus Security Desk</option>
                  <option value="LIBRARY_DESK">University Library Desk</option>
                  <option value="STUDENT_CENTER">Student Center Lost &amp; Found</option>
                  <option value="ADMIN_OFFICE">Administrator Office</option>
                  <option value="WITH_FINDER">With Finder (Temporary)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-emerald-300 mb-1 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" />
                Private Verification Clues (Hidden from Public — Used Only by Agent 5 &amp; Admin)
              </label>
              <textarea
                rows={2}
                value={form.privateVerificationNotes}
                onChange={(e) => setForm({ ...form, privateVerificationNotes: e.target.value })}
                placeholder="e.g., Cyan rocket pin inside upper flap, blue spiral notebook inside pocket..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-emerald-500/30 text-sm text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-500 to-blue-600 hover:from-violet-400 hover:to-blue-500 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-violet-500/20 cursor-pointer disabled:opacity-60"
            >
              <PlusCircle className="w-4 h-4" />
              {submitting ? 'Scanning Lost Reports...' : 'Submit Found Report & Auto-Match'}
            </button>
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-4 h-fit">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Camera className="w-4 h-4 text-violet-400" />
              Found Item Photograph
            </h3>
            <label className="block border-2 border-dashed border-slate-700 hover:border-violet-400/60 rounded-2xl p-5 text-center cursor-pointer transition-colors">
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              {previewUrl ? (
                <img src={previewUrl} alt="Found preview" className="w-full h-48 object-cover rounded-xl mb-2" />
              ) : (
                <div className="py-8">
                  <Upload className="w-8 h-8 text-violet-400 mx-auto mb-2" />
                  <p className="text-xs text-slate-300 font-medium">Upload photo of found item</p>
                  <p className="text-[11px] text-slate-500 mt-1">Never photograph sensitive ID numbers</p>
                </div>
              )}
            </label>
            <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 text-xs text-slate-400 leading-relaxed">
              <strong className="text-slate-200 block mb-1">Privacy Guarantee</strong>
              Sensitive details in &ldquo;Private Verification Clues&rdquo; are encrypted in transit and masked from
              claimants so Agent 5 can test true ownership.
            </div>
          </div>
        </form>
      )}
    </DashboardLayout>
  );
}
