import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Sparkles, Search, CheckCircle2, AlertCircle, Camera } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import api from '../services/api';

export default function ReportLostPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [zones, setZones] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [aiPreview, setAiPreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [workflowResult, setWorkflowResult] = useState(null);

  const [form, setForm] = useState({
    itemName: '',
    category: 'Backpacks & Bags',
    description: '',
    lastSeenLocation: 'Central University Library',
    lostDate: new Date().toISOString().slice(0, 10),
    lostTime: '14:00',
    distinctiveFeatures: '',
    optionalIdentifyingDetails: '',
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
    setAiPreview(null);
  };

  const runImagePreview = async () => {
    setAnalyzing(true);
    setError('');
    try {
      const fd = new FormData();
      if (imageFile) fd.append('image', imageFile);
      fd.append('itemName', form.itemName);
      fd.append('category', form.category);
      fd.append('description', form.description);
      const { data } = await api.post('/ai/analyze-image', fd);
      setAiPreview(data.analysis);
    } catch (err) {
      setError(err.response?.data?.message || 'Image preview analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (imageFile) fd.append('image', imageFile);

      const { data } = await api.post('/lost', fd);
      setWorkflowResult(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit lost item report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Report a Lost Item"
      subtitle="Submit item details to trigger the 5-Agent AI Detective matching workflow"
    >
      {workflowResult ? (
        <div className="max-w-2xl mx-auto glass-card-strong rounded-3xl p-8 text-center">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-7 h-7 text-emerald-300" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Lost Item Logged &amp; AI Pipeline Completed</h2>
          <p className="text-sm text-slate-300 mb-6">
            Trace ID <span className="font-mono text-cyan-300">{workflowResult.aiWorkflow?.traceId}</span> finished
            scanning found reports.
          </p>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800">
              <div className="text-2xl font-bold text-cyan-300">{workflowResult.aiWorkflow?.matchesFound || 0}</div>
              <div className="text-xs text-slate-400">Candidate Matches Found</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800">
              <div className="text-2xl font-bold text-emerald-300">
                {workflowResult.aiWorkflow?.topMatchScore || 0}/100
              </div>
              <div className="text-xs text-slate-400">Highest Match Confidence</div>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => navigate('/matches')}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-semibold cursor-pointer"
            >
              Inspect AI Match Results
            </button>
            <button
              onClick={() => navigate(`/agents?trace=${workflowResult.aiWorkflow?.traceId}`)}
              className="px-5 py-2.5 rounded-xl glass-card text-slate-200 text-sm font-semibold cursor-pointer"
            >
              View Agent Execution Log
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
                  placeholder="e.g., Black Nylon Tech Backpack"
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
              <label className="block text-xs font-medium text-slate-300 mb-1">Detailed Description *</label>
              <textarea
                rows={4}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe brand, color, size, condition, and visible details..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Last-Seen Location *</label>
                <input
                  type="text"
                  list="campus-zones-lost"
                  required
                  value={form.lastSeenLocation}
                  onChange={(e) => setForm({ ...form, lastSeenLocation: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
                <datalist id="campus-zones-lost">
                  {zones.map((z) => (
                    <option key={z.name} value={z.name} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Lost Date *</label>
                <input
                  type="date"
                  required
                  value={form.lostDate}
                  onChange={(e) => setForm({ ...form, lostDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Approximate Time</label>
                <input
                  type="time"
                  value={form.lostTime}
                  onChange={(e) => setForm({ ...form, lostTime: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Distinctive Characteristics (comma-separated)
              </label>
              <input
                type="text"
                value={form.distinctiveFeatures}
                onChange={(e) => setForm({ ...form, distinctiveFeatures: e.target.value })}
                placeholder="e.g., cyan rocket pin, frayed top handle, silver zipper pulls"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Private Identifying Details (Never Shown Publicly)
              </label>
              <textarea
                rows={2}
                value={form.optionalIdentifyingDetails}
                onChange={(e) => setForm({ ...form, optionalIdentifyingDetails: e.target.value })}
                placeholder="Contents inside, engraved initials, serial suffix (used strictly for private verification)..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-emerald-500/30 text-sm text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 cursor-pointer disabled:opacity-60"
            >
              <Search className="w-4 h-4" />
              {submitting ? 'Running 5-Agent AI Investigation...' : 'Submit Report & Run AI Detective'}
            </button>
          </div>

          {/* Image Upload & Agent 1 Preview */}
          <div className="glass-card rounded-2xl p-6 space-y-4 h-fit">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Camera className="w-4 h-4 text-cyan-400" />
              Item Photograph &amp; Agent 1 Preview
            </h3>

            <label className="block border-2 border-dashed border-slate-700 hover:border-cyan-400/60 rounded-2xl p-5 text-center cursor-pointer transition-colors">
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              {previewUrl ? (
                <img src={previewUrl} alt="Preview" className="w-full h-44 object-cover rounded-xl mb-2" />
              ) : (
                <div className="py-6">
                  <Upload className="w-8 h-8 text-cyan-400 mx-auto mb-2" />
                  <p className="text-xs text-slate-300 font-medium">Click to upload item photo</p>
                  <p className="text-[11px] text-slate-500 mt-1">JPEG, PNG, WEBP up to 5 MB</p>
                </div>
              )}
            </label>

            <button
              type="button"
              onClick={runImagePreview}
              disabled={analyzing}
              className="w-full py-2.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-200 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {analyzing ? 'Agent 1 Analyzing...' : 'Preview Agent 1 Image Analysis'}
            </button>

            {aiPreview && (
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-cyan-500/25 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-cyan-300">Structured Visual JSON</span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] uppercase text-amber-300">
                    {aiPreview.mode} mode
                  </span>
                </div>
                <p className="text-slate-300">
                  <strong>Category:</strong> {aiPreview.detectedCategory}
                </p>
                <p className="text-slate-300">
                  <strong>Primary Color:</strong> {aiPreview.primaryColor}
                </p>
                <p className="text-slate-300">
                  <strong>Material:</strong> {aiPreview.materialGuess}
                </p>
                <p className="text-slate-400 leading-relaxed">{aiPreview.visualSummary}</p>
                <p className="text-[10px] text-slate-500 italic pt-1 border-t border-slate-800">
                  {aiPreview.disclaimer}
                </p>
              </div>
            )}
          </div>
        </form>
      )}
    </DashboardLayout>
  );
}
