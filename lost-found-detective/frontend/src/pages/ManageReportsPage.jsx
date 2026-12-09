import { useEffect, useState } from 'react';
import { Flag, FolderPlus, Trash2, Search, Eye, X } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import api, { resolveAssetUrl } from '../services/api';

export default function ManageReportsPage({ defaultTab = 'lost' }) {
  const [rows, setRows] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newCatName, setNewCatName] = useState('');
  const [tab, setTab] = useState(defaultTab);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    setTab(defaultTab);
    setPage(1);
  }, [defaultTab]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const endpoint = tab === 'lost' ? '/admin/lost-reports' : '/admin/found-reports';
      const [repRes, catRes] = await Promise.all([
        api.get(`${endpoint}?search=${encodeURIComponent(search)}&status=${statusFilter}&page=${page}&limit=12`),
        api.get('/admin/categories'),
      ]);
      setRows(repRes.data.items || []);
      setPagination(repRes.data.pagination || { total: 0, pages: 1 });
      setCategories(catRes.data.categories || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [tab, page, statusFilter]);

  const toggleFlag = async (type, item) => {
    const nextFlag = !item.flaggedSuspicious;
    const reason = nextFlag
      ? window.prompt('Enter reason for flagging suspicious report:', 'Inappropriate or duplicate report')
      : '';
    if (nextFlag && reason === null) return;
    await api.patch(`/admin/reports/${type}/${item._id}/flag`, {
      flaggedSuspicious: nextFlag,
      flagReason: reason || '',
    });
    loadAll();
  };

  const updateStatus = async (type, id, status) => {
    await api.patch(`/admin/reports/${type}/${id}/flag`, { status });
    loadAll();
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await api.post('/admin/categories', { name: newCatName.trim() });
    setNewCatName('');
    loadAll();
  };

  const handleDeleteCategory = async (id) => {
    await api.delete(`/admin/categories/${id}`);
    loadAll();
  };

  return (
    <DashboardLayout
      title={tab === 'lost' ? 'Lost Reports Management' : 'Found Reports Management'}
      subtitle="Search, filter, inspect details, flag suspicious reports, and manage categories"
    >
      {/* Category Manager */}
      <div className="glass-card rounded-2xl p-5 mb-6">
        <h3 className="text-sm font-bold text-[#F8FAFC] mb-3 flex items-center gap-2">
          <FolderPlus className="w-4 h-4 text-[#22D3EE]" />
          Item Categories ({categories.length})
        </h3>
        <div className="flex flex-wrap gap-2 mb-4">
          {categories.map((c) => (
            <span
              key={c._id}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#080D1B] border border-slate-700 text-xs text-[#F8FAFC]"
            >
              {c.name}
              <button
                onClick={() => handleDeleteCategory(c._id)}
                className="text-[#94A3B8] hover:text-rose-400 cursor-pointer"
                title="Remove category"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
        <form onSubmit={handleAddCategory} className="flex gap-2 max-w-md">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="New category name..."
            className="flex-1 px-3 py-2 rounded-xl bg-[#080D1B] border border-slate-700 text-xs text-white"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#22D3EE]/20 border border-[#22D3EE]/30 text-[#22D3EE] text-xs font-semibold cursor-pointer"
          >
            Add
          </button>
        </form>
      </div>

      {/* Tabs + Search + Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex gap-2">
          <button
            onClick={() => {
              setTab('lost');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
              tab === 'lost'
                ? 'bg-[#22D3EE]/20 border-[#22D3EE]/50 text-[#22D3EE]'
                : 'bg-[#0D1426] border-slate-800 text-[#94A3B8]'
            }`}
          >
            Lost Reports
          </button>
          <button
            onClick={() => {
              setTab('found');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
              tab === 'found'
                ? 'bg-[#8B5CF6]/20 border-[#8B5CF6]/50 text-[#8B5CF6]'
                : 'bg-[#0D1426] border-slate-800 text-[#94A3B8]'
            }`}
          >
            Found Reports
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              loadAll();
            }}
            className="flex gap-2"
          >
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item or location..."
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[#080D1B] border border-slate-700 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-[#3B82F6]/20 border border-[#3B82F6]/40 text-xs text-[#22D3EE] cursor-pointer"
            >
              Search
            </button>
          </form>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-xl bg-[#080D1B] border border-slate-700 text-xs text-white"
          >
            {['ALL', 'REPORTED', 'MATCH_FOUND', 'ADMIN_REVIEW', 'APPROVED', 'RECOVERED', 'UNCLAIMED', 'EXPIRED'].map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              )
            )}
          </select>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-xs text-[#94A3B8]">Loading reports...</div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#94A3B8]">No reports match the current filters.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0D1426] text-[#94A3B8] border-b border-slate-800">
              <tr>
                <th className="p-3.5">Item</th>
                <th className="p-3.5">Reporter</th>
                <th className="p-3.5">Location</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {rows.map((item) => (
                <tr key={item._id} className="hover:bg-slate-900/40">
                  <td className="p-3.5">
                    <div className="font-semibold text-[#F8FAFC]">{item.itemName}</div>
                    <div className="text-[#94A3B8]">{item.category}</div>
                    {item.flaggedSuspicious && (
                      <span className="inline-block mt-1 text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300">
                        SUSPICIOUS: {item.flagReason}
                      </span>
                    )}
                  </td>
                  <td className="p-3.5 text-slate-300">
                    <div>{item.userId?.name || 'Unknown'}</div>
                    <div className="text-[#94A3B8]">
                      {item.userId?.registrationNumber || item.userId?.email}
                    </div>
                  </td>
                  <td className="p-3.5 text-slate-300">{item.lastSeenLocation || item.foundLocation}</td>
                  <td className="p-3.5">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="p-3.5 flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setSelected(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 text-[#22D3EE] text-[11px] cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      Details
                    </button>
                    <button
                      onClick={() => toggleFlag(tab, item)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer ${
                        item.flaggedSuspicious
                          ? 'bg-rose-500/20 border-rose-500/40 text-rose-200'
                          : 'bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      <Flag className="w-3 h-3" />
                      {item.flaggedSuspicious ? 'Unflag' : 'Flag'}
                    </button>
                    <select
                      value={item.status}
                      onChange={(e) => updateStatus(tab, item._id, e.target.value)}
                      className="px-2 py-1 rounded-lg bg-[#080D1B] border border-slate-700 text-[11px] text-slate-200"
                    >
                      {['REPORTED', 'MATCH_FOUND', 'ADMIN_REVIEW', 'APPROVED', 'RECOVERED', 'UNCLAIMED', 'EXPIRED'].map(
                        (s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        )
                      )}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {pagination.pages > 1 && (
          <div className="p-3 border-t border-slate-800 flex items-center justify-between text-xs text-[#94A3B8]">
            <span>
              Total: {pagination.total} • Page {page} of {pagination.pages}
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 rounded bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* View Report Details Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-lg glass-card-strong rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#F8FAFC]">{selected.itemName}</h3>
              <button onClick={() => setSelected(null)} className="text-[#94A3B8] hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {selected.imageUrl && (
              <img
                src={resolveAssetUrl(selected.imageUrl)}
                alt={selected.itemName}
                className="w-full h-44 object-cover rounded-xl border border-slate-800"
              />
            )}
            <div className="text-xs space-y-1.5 text-[#94A3B8]">
              <p><strong className="text-[#F8FAFC]">Category:</strong> {selected.category}</p>
              <p><strong className="text-[#F8FAFC]">Location:</strong> {selected.lastSeenLocation || selected.foundLocation}</p>
              <p><strong className="text-[#F8FAFC]">Description:</strong> {selected.description}</p>
              {selected.optionalIdentifyingDetails && (
                <p className="text-[#22C55E]">
                  <strong>Private Owner Clue:</strong> {selected.optionalIdentifyingDetails}
                </p>
              )}
              {selected.privateVerificationNotes && (
                <p className="text-[#22C55E]">
                  <strong>Private Finder Clue:</strong> {selected.privateVerificationNotes}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
