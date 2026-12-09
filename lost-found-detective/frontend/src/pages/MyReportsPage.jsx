import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Sparkles, MapPin, Calendar, Pencil, X } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import api, { resolveAssetUrl } from '../services/api';

export default function MyReportsPage() {
  const [tab, setTab] = useState('lost');
  const [lostItems, setLostItems] = useState([]);
  const [foundItems, setFoundItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);

  const loadReports = async () => {
    setLoading(true);
    try {
      const [lRes, fRes] = await Promise.all([api.get('/lost?mine=true'), api.get('/found?mine=true')]);
      setLostItems(lRes.data.items || []);
      setFoundItems(fRes.data.items || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleDelete = async (kind, id) => {
    if (!window.confirm('Delete this report permanently?')) return;
    await api.delete(`/${kind}/${id}`);
    loadReports();
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    const endpoint = editing._kind === 'lost' ? `/lost/${editing._id}` : `/found/${editing._id}`;
    const payload =
      editing._kind === 'lost'
        ? {
            itemName: editing.itemName,
            description: editing.description,
            lastSeenLocation: editing.location,
          }
        : {
            itemName: editing.itemName,
            description: editing.description,
            foundLocation: editing.location,
          };
    await api.put(endpoint, payload);
    setEditing(null);
    loadReports();
  };

  const activeList = tab === 'lost' ? lostItems : foundItems;

  return (
    <DashboardLayout
      title="My Reports"
      subtitle="View, edit, or delete your submitted lost and found reports"
    >
      <div className="flex items-center justify-between gap-4 mb-6">
        <div className="flex gap-2">
          <button
            onClick={() => setTab('lost')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
              tab === 'lost'
                ? 'bg-[#22D3EE]/20 border-[#22D3EE]/50 text-[#22D3EE]'
                : 'bg-[#0D1426] border-slate-800 text-[#94A3B8]'
            }`}
          >
            Lost Reports ({lostItems.length})
          </button>
          <button
            onClick={() => setTab('found')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
              tab === 'found'
                ? 'bg-[#8B5CF6]/20 border-[#8B5CF6]/50 text-[#8B5CF6]'
                : 'bg-[#0D1426] border-slate-800 text-[#94A3B8]'
            }`}
          >
            Found Reports ({foundItems.length})
          </button>
        </div>

        <Link
          to={tab === 'lost' ? '/report-lost' : '/report-found'}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white text-xs font-semibold"
        >
          + New {tab === 'lost' ? 'Lost' : 'Found'} Report
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-14 text-[#94A3B8] text-sm">Loading your reports...</div>
      ) : activeList.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-[#94A3B8] text-sm">
          No {tab} reports filed yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {activeList.map((item) => (
            <div key={item._id} className="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="flex gap-4">
                {item.imageUrl ? (
                  <img
                    src={resolveAssetUrl(item.imageUrl)}
                    alt={item.itemName}
                    className="w-24 h-24 rounded-xl object-cover border border-slate-700 shrink-0"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-center shrink-0 text-xs text-slate-500">
                    No Photo
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <StatusBadge status={item.status} />
                    {item.isDemo && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/25">
                        DEMO
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-[#F8FAFC] truncate">{item.itemName}</h3>
                  <p className="text-xs text-[#22D3EE]">{item.category}</p>
                  <p className="text-xs text-[#94A3B8] mt-1 line-clamp-2">{item.description}</p>
                </div>
              </div>

              <div className="text-xs text-[#94A3B8] flex flex-wrap gap-4 pt-3 border-t border-slate-800/80">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#22D3EE]" />
                  {item.lastSeenLocation || item.foundLocation}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#8B5CF6]" />
                  {new Date(item.lostDate || item.foundDate).toLocaleDateString()}
                </span>
              </div>

              {item.imageAnalysis?.primaryColor && (
                <div className="text-[11px] p-2.5 rounded-xl bg-[#080D1B]/70 border border-slate-800 text-slate-300">
                  <strong className="text-[#22D3EE]">Agent 1 ({item.imageAnalysis.mode}):</strong>{' '}
                  {item.imageAnalysis.primaryColor} • {item.imageAnalysis.materialGuess}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2">
                <Link
                  to="/matches"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#22D3EE] hover:underline"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  View Matches
                </Link>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() =>
                      setEditing({
                        _id: item._id,
                        _kind: tab,
                        itemName: item.itemName,
                        description: item.description,
                        location: item.lastSeenLocation || item.foundLocation,
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(tab, item._id)}
                    className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Report Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleEditSave} className="w-full max-w-md glass-card-strong rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#F8FAFC]">Edit Report</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-[#94A3B8] hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Item Name</label>
              <input
                type="text"
                required
                value={editing.itemName}
                onChange={(e) => setEditing({ ...editing, itemName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#080D1B] border border-slate-700 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Location</label>
              <input
                type="text"
                required
                value={editing.location}
                onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#080D1B] border border-slate-700 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Description</label>
              <textarea
                rows={3}
                required
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#080D1B] border border-slate-700 text-sm text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-xs font-semibold text-white cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
