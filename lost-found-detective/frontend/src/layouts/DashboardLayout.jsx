import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  PlusCircle,
  PackageCheck,
  Sparkles,
  Bell,
  FolderKanban,
  Route,
  ShieldAlert,
  ShieldCheck,
  Users,
  Cpu,
  BarChart3,
  UserCircle,
  LogOut,
  Menu,
  X,
  Radar,
  Award,
  GitMerge,
  Settings,
  Activity,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeSwitcher from '../components/ThemeSwitcher';

export default function DashboardLayout({ children, title, subtitle }) {
  const { user, unreadCount, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const studentNav = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/report-lost', label: 'Report Lost Item', icon: Search },
    { to: '/report-found', label: 'Report Found Item', icon: PlusCircle },
    { to: '/detective-center', label: 'AI Detective Center', icon: Cpu },
    { to: '/my-reports', label: 'My Reports', icon: FolderKanban },
    { to: '/matches', label: 'Potential Matches', icon: Sparkles },
    { to: '/verification', label: 'Verification Requests', icon: ShieldCheck },
    { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: '/recovery', label: 'Recovery Tracking', icon: Route },
    { to: '/profile', label: 'Profile', icon: UserCircle },
    { to: '/team', label: 'Team & About', icon: Award },
  ];

  const adminNav = [
    { to: '/admin/dashboard', label: 'Overview', icon: ShieldAlert },
    { to: '/admin/students', label: 'Manage Students', icon: Users },
    { to: '/admin/lost-reports', label: 'Lost Reports', icon: Search },
    { to: '/admin/found-reports', label: 'Found Reports', icon: PackageCheck },
    { to: '/admin/matches', label: 'AI Matches', icon: GitMerge },
    { to: '/admin/verifications', label: 'Verification Requests', icon: ShieldCheck },
    { to: '/admin/recovery', label: 'Recovery Management', icon: Route },
    { to: '/admin/agents', label: 'AI Agent Activity', icon: Activity },
    { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  const handleLogout = () => {
    const wasAdmin = user?.role === 'admin';
    logout();
    navigate(wasAdmin ? '/admin/login' : '/login');
  };

  const renderLinks = (items) =>
    items.map((item) => {
      const Icon = item.icon;
      return (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/admin/dashboard' || item.to === '/dashboard'}
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center justify-between px-3.5 py-2 rounded-xl text-sm font-medium transition-all ${
              isActive
                ? 'bg-gradient-to-r from-[#3B82F6]/20 to-[#8B5CF6]/15 text-[#22D3EE] border border-[#22D3EE]/30 shadow-sm shadow-[#22D3EE]/10'
                : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-slate-800/50 border border-transparent'
            }`
          }
        >
          <span className="flex items-center gap-3">
            <Icon className="w-4 h-4 shrink-0" />
            <span>{item.label}</span>
          </span>
          {item.badge > 0 && (
            <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-[#22D3EE] text-[#080D1B]">
              {item.badge}
            </span>
          )}
        </NavLink>
      );
    });

  return (
    <div className="min-h-screen bg-[#080D1B] detective-grid flex">
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar (#0D1426) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-72 bg-[#0D1426]/95 backdrop-blur-xl border-r border-slate-800/80 flex flex-col transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#3B82F6] via-[#22D3EE] to-[#8B5CF6] flex items-center justify-center shadow-lg shadow-[#3B82F6]/25">
              <Radar className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#F8FAFC] leading-tight">Lost &amp; Found</div>
              <div className="text-[11px] text-[#22D3EE] font-medium tracking-wide">AI DETECTIVE</div>
            </div>
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden text-[#94A3B8] hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {user?.role === 'admin' ? (
            <>
              <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#8B5CF6]">
                Administrator Console
              </div>
              {renderLinks(adminNav)}
              <div className="pt-4 mt-4 border-t border-slate-800/80 space-y-1">
                <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Student Workspace
                </div>
                {renderLinks(studentNav)}
              </div>
            </>
          ) : (
            <>
              <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Student Workspace
              </div>
              {renderLinks(studentNav)}
            </>
          )}
        </nav>

        <div className="p-4 border-t border-slate-800/80">
          <div className="glass-card rounded-xl p-3 mb-3">
            <div className="flex items-center justify-between gap-2">
              <div className="truncate">
                <div className="text-sm font-semibold text-[#F8FAFC] truncate">{user?.name}</div>
                <div className="text-[11px] font-mono text-[#22D3EE] truncate">
                  {user?.registrationNumber || user?.contactInfo?.campusId || user?.email}
                </div>
              </div>
              <span
                className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                  user?.role === 'admin'
                    ? 'bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/40'
                    : 'bg-[#22D3EE]/20 text-[#22D3EE] border border-[#22D3EE]/40'
                }`}
              >
                {user?.role}
              </span>
            </div>
            {user?.isDemo && (
              <div className="mt-2 text-[10px] text-amber-300/90 bg-amber-500/10 border border-amber-500/25 rounded-md px-2 py-0.5 text-center">
                Seeded Demo Account
              </div>
            )}
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-rose-300 hover:bg-rose-500/15 border border-rose-500/20 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-[#080D1B]/85 backdrop-blur-lg border-b border-slate-800/80 px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-[#121D33] text-[#F8FAFC]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-[#F8FAFC] truncate">{title || 'Dashboard'}</h1>
              {subtitle && <p className="text-xs sm:text-sm text-[#94A3B8] truncate">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <ThemeSwitcher compact />
            <Link
              to="/notifications"
              className="relative p-2.5 rounded-xl bg-[#121D33] hover:border-[#22D3EE]/40 border border-slate-700/60 text-slate-300 hover:text-[#22D3EE] transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#22D3EE] text-[#080D1B] text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>
            <Link
              to="/report-lost"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white text-xs font-semibold shadow-md shadow-[#3B82F6]/20 transition-all"
            >
              <Search className="w-3.5 h-3.5" />
              Report Lost
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
