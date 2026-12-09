import { useEffect, useState } from 'react';
import { Users, Shield, UserCheck, UserX, Search } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import api from '../services/api';

export default function ManageUsersPage() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);

  const loadStudents = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/students?search=${encodeURIComponent(search)}&page=${page}&limit=15`);
      setStudents(data.students || []);
      setPagination(data.pagination || { total: 0, pages: 1 });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, [page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    loadStudents();
  };

  const toggleActive = async (u) => {
    await api.patch(`/admin/users/${u._id}`, { isActive: !u.isActive });
    loadStudents();
  };

  const toggleRole = async (u) => {
    if (!window.confirm(`Promote ${u.name} to Administrator?`)) return;
    await api.patch(`/admin/users/${u._id}`, { role: 'admin' });
    loadStudents();
  };

  return (
    <DashboardLayout
      title="Manage Students"
      subtitle="Search registered students by registration number, name, or email and manage access"
    >
      <div className="glass-card rounded-2xl p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#F8FAFC]">
          <Users className="w-4 h-4 text-[#22D3EE]" />
          Registered Students ({pagination.total})
        </div>
        <form onSubmit={handleSearchSubmit} className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Reg No (e.g. 252U1R...) or name"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#080D1B] border border-slate-700 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white text-xs font-semibold cursor-pointer"
          >
            Search
          </button>
        </form>
      </div>

      <div className="glass-card rounded-2xl overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-xs text-[#94A3B8]">Loading students...</div>
        ) : students.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#94A3B8]">No students matched your query.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0D1426] text-[#94A3B8] border-b border-slate-800">
              <tr>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Reg. No &amp; Department</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {students.map((u) => (
                <tr key={u._id} className="hover:bg-slate-900/40">
                  <td className="p-3.5">
                    <div className="font-semibold text-[#F8FAFC]">{u.name}</div>
                    <div className="text-[#94A3B8]">{u.email}</div>
                  </td>
                  <td className="p-3.5 text-slate-300">
                    <div className="font-mono text-[#22D3EE]">
                      {u.registrationNumber || u.contactInfo?.campusId || '—'}
                    </div>
                    <div className="text-[#94A3B8]">
                      {u.department || u.contactInfo?.department || '—'}
                      {u.yearOfStudy ? ` • ${u.yearOfStudy}` : ''}
                    </div>
                  </td>
                  <td className="p-3.5">
                    <span className={u.isActive ? 'text-[#22C55E]' : 'text-rose-400'}>
                      {u.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="p-3.5 flex flex-wrap gap-2">
                    <button
                      onClick={() => toggleRole(u)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-[11px] cursor-pointer"
                    >
                      <Shield className="w-3 h-3" />
                      Promote to Admin
                    </button>
                    <button
                      onClick={() => toggleActive(u)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer ${
                        u.isActive
                          ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                          : 'bg-[#22C55E]/15 border-[#22C55E]/30 text-[#22C55E]'
                      }`}
                    >
                      {u.isActive ? <UserX className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                      {u.isActive ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {pagination.pages > 1 && (
          <div className="p-3 border-t border-slate-800 flex items-center justify-between text-xs text-[#94A3B8]">
            <span>
              Page {page} of {pagination.pages}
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
    </DashboardLayout>
  );
}
