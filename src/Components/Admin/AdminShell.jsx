/* eslint-disable react/prop-types */
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  Users,
  ClipboardList,
  Receipt,
  Shield,
  KeyRound,
  LogOut,
  ArrowUpRight,
  Activity,
  FileText,
  Calendar,
  Wallet,
  Mail,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import ThemeToggle from '../themeButton';

const CLUB_LOGO =
  'https://res.cloudinary.com/dtc2xaeaf/image/upload/v1757125056/logo_pdqctw_ztwsvl.png';

const formatPosition = (position) => {
  if (!position) return 'Member';
  return position
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const AdminShell = ({
  title,
  subtitle,
  meta,
  headerActions,
  children,
}) => {
  const { admin, logout, hasPermission } = useAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const canManageEvents = hasPermission('events:manage');
  const canWriteAttendance = hasPermission('attendance:write');
  const canManageRoles = hasPermission('roles:manage');
  const canViewSaaFine = hasPermission('saa:fines:read');
  const canViewAttendanceLog = hasPermission('hrd:read') || hasPermission('attendance:read');
  const canViewSystem = hasPermission('system:diagnostics:read') || hasPermission('cache:manage');
  const canViewPoaReports =
    hasPermission('poa:read') ||
    hasPermission('poa:write') ||
    hasPermission('reports:read') ||
    hasPermission('reports:write');
  const canViewCalendar =
    hasPermission('calendar:core:read') ||
    hasPermission('calendar:core:write') ||
    hasPermission('calendar:bod:read') ||
    hasPermission('calendar:bod:write');
  const canViewBudget = hasPermission('finance:read') || hasPermission('finance:write');
  const canViewMessages = hasPermission('contact:read');

  const navItems = [
    {
      label: 'Events',
      to: '/admin/dashboard',
      icon: LayoutGrid,
      visible: canManageEvents,
      match: (path) =>
        path === '/admin/dashboard' ||
        path === '/admin/create-event' ||
        path.startsWith('/admin/edit-event'),
    },
    {
      label: 'Attendance',
      to: '/admin/attendance',
      icon: Users,
      visible: canWriteAttendance,
      match: (path) => path === '/admin/attendance',
    },
    {
      label: 'System',
      to: '/admin/system',
      icon: Activity,
      visible: canViewSystem,
      match: (path) => path === '/admin/system',
    },
    {
      label: 'BOD Hub',
      to: '/admin/poa-reports',
      icon: FileText,
      visible: canViewPoaReports || canViewCalendar,
      match: (path) => path === '/admin/poa-reports' || path === '/admin/calendar',
    },
    {
      label: 'Budget',
      to: '/admin/budget',
      icon: Wallet,
      visible: canViewBudget,
      match: (path) => path === '/admin/budget',
    },
    {
      label: 'Messages',
      to: '/admin/messages',
      icon: Mail,
      visible: canViewMessages,
      match: (path) => path === '/admin/messages',
    },
    {
      label: 'Attendance Log',
      to: '/admin/attendance-log',
      icon: ClipboardList,
      visible: canViewAttendanceLog,
      match: (path) =>
        path === '/admin/attendance-log' || path === '/admin/hrd-dashboard',
    },
    {
      label: 'SAA Fines',
      to: '/admin/saa-fine',
      icon: Receipt,
      visible: canViewSaaFine,
      match: (path) => path === '/admin/saa-fine' || path === '/saa-fine',
    },
    {
      label: 'Roles',
      to: '/admin/roles',
      icon: Shield,
      visible: canManageRoles,
      match: (path) => path === '/admin/roles',
    },
    {
      label: 'Password',
      to: '/admin/change-password',
      icon: KeyRound,
      visible: true,
      match: (path) => path === '/admin/change-password',
    },
  ].filter((item) => item.visible);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-primary/20 selection:text-foreground">
      {/* Unified Two-Tier Command Header */}
      <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-md border-b border-foreground/10 dark:border-white/10">
        {/* Tier 1: Brand, Identity & Utilities */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to="/admin/dashboard"
              className="flex items-center gap-2.5 min-w-0 group"
            >
              <img
                src={CLUB_LOGO}
                alt="Rotaract Club of TCET"
                className="w-7 h-7 object-contain shrink-0 transition-transform duration-200 group-hover:scale-105"
              />
              <span className="text-sm font-bold tracking-tight text-foreground truncate">
                RC TCET
              </span>
            </Link>
            <span className="text-foreground/25 select-none" aria-hidden="true">
              /
            </span>
            <span className="text-xs font-medium text-muted truncate">
              {formatPosition(admin?.position)} Desk
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span
              className="hidden md:inline-block text-xs text-muted truncate max-w-[200px]"
              title={admin?.email || ''}
            >
              {admin?.email}
            </span>

            {admin?.isActiveMember && (
              <Link
                to="/member"
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
              >
                <span>Member Portal</span>
                <ArrowUpRight size={13} />
              </Link>
            )}

            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-muted hover:text-foreground hover:bg-foreground/[0.04] dark:hover:bg-white/[0.05] transition-colors"
            >
              <span>Public Site</span>
              <ArrowUpRight size={13} />
            </Link>

            <div className="scale-[0.78] sm:scale-[0.82] origin-center -mx-1">
              <ThemeToggle />
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-muted hover:text-danger hover:bg-danger/10 transition-colors min-h-[36px]"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>

        {/* Tier 2: Connected Module Tabs (horizontally scrollable on mobile) */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-foreground/[0.06] dark:border-white/[0.06]">
          <nav
            aria-label="Admin sections"
            className="flex items-center gap-1 sm:gap-2 overflow-x-auto scrollbar-hide -mb-px"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.match(location.pathname);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative inline-flex items-center gap-2 px-3 py-3 text-xs sm:text-sm whitespace-nowrap border-b-2 transition-colors min-h-[44px] ${
                    isActive
                      ? 'border-primary text-foreground font-semibold'
                      : 'border-transparent text-muted hover:text-foreground font-medium'
                  }`}
                >
                  <Icon
                    size={15}
                    className={isActive ? 'text-primary shrink-0' : 'text-muted shrink-0'}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {(title || headerActions) && (
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-6 border-b border-foreground/10 dark:border-white/10">
            <div className="min-w-0">
              {title && (
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="text-sm text-muted mt-1 max-w-2xl">{subtitle}</p>
              )}
              {meta && <div className="mt-2">{meta}</div>}
            </div>
            {headerActions && (
              <div className="flex items-center gap-2.5 shrink-0">
                {headerActions}
              </div>
            )}
          </div>
        )}

        {children}
      </main>
    </div>
  );
};

export default AdminShell;
