import { useState, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  Clock,
  Ticket,
  User,
  Home,
  Calendar,
  CheckCircle2,
  ShieldCheck,
  LogOut,
  ArrowUpRight,
  Lock,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { useAdminAuth, getDefaultAdminRoute } from '../context/AdminAuthContext';
import ThemeToggle from '../Components/themeButton';
import SEO from '../Components/SEO';

const BACKEND_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const TABS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'events', label: 'Events', icon: Calendar },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { id: 'profile', label: 'Profile', icon: User },
];

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const MemberPortal = () => {
  const { admin, logout, getToken } = useAdminAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('home');
  const [dashboard, setDashboard] = useState(null);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = await getToken();
      if (!token) throw new Error('Session expired. Please sign in again.');

      const res = await fetch(`${BACKEND_URL}/api/member/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load your Member Portal.');
      }
      setDashboard(data);
      try {
        const certRes = await fetch(`${BACKEND_URL}/api/member/certificates`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (certRes.ok) {
          const certData = await certRes.json();
          setCertificates(Array.isArray(certData.items) ? certData.items : []);
        }
      } catch {
        // non-blocking
      }
    } catch (err) {
      setError(err.message || 'Unable to load Member Portal.');
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const member = dashboard?.member || {
    memberId: admin?.memberId,
    name: admin?.name,
    email: admin?.email,
    position: admin?.position || 'GBM',
    membershipStatus: admin?.membershipStatus || 'ACTIVE',
  };
  const attendance = dashboard?.attendance || {
    eventsPublished: false,
    hoursPublished: false,
    status: 'UNDER_VERIFICATION',
    message: 'Attendance & service hours are currently under verification by the Club Secretary.',
    attendedCount: null,
    totalHours: null,
    events: [],
  };
  const registrations = Array.isArray(dashboard?.registrations) ? dashboard.registrations : [];
  const upcomingEvents = Array.isArray(dashboard?.upcomingEvents) ? dashboard.upcomingEvents : [];

  const adminDefaultRoute = getDefaultAdminRoute(admin);
  const hasAdminWorkspace = adminDefaultRoute && adminDefaultRoute.startsWith('/admin/') && adminDefaultRoute !== '/admin/change-password';

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEO title="Member Portal" description="Rotaract Club of TCET — Member Portal" />

      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-foreground/10 dark:border-white/10 bg-background/90 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/club_assets/rctcet_logo.png"
              alt="RCTCET"
              className="w-9 h-9 object-contain shrink-0 drop-shadow-sm"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                RCTCET · Member Portal
              </p>
              <p className="text-sm font-semibold text-foreground truncate">
                {member.name || member.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasAdminWorkspace && (
              <Link
                to={adminDefaultRoute}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
              >
                <ShieldCheck size={14} />
                <span>Admin Panel</span>
              </Link>
            )}
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-muted hover:text-foreground hover:bg-foreground/[0.04] dark:hover:bg-white/[0.05] transition-colors"
            >
              <span>Public Site</span>
              <ArrowUpRight size={13} />
            </Link>
            <div className="scale-[0.82] origin-center">
              <ThemeToggle />
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-foreground/15 dark:border-white/15 hover:bg-foreground/[0.05] transition-colors"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 sm:pb-10">
        {/* Welcome Banner */}
        <section className="rounded-2xl border border-foreground/10 dark:border-white/10 bg-card p-5 sm:p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={12} /> Active Member
              </span>
              {member.memberId && (
                <span className="text-xs font-mono text-muted">ID: {member.memberId}</span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Welcome back, {member.name ? member.name.split(' ')[0] : 'Rotaractor'}!
            </h1>
            <p className="text-sm text-muted mt-1">
              Your verified Rotaract journey, one-click event registrations, and attendance records.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              onClick={fetchDashboard}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-foreground/15 dark:border-white/15 hover:bg-foreground/[0.05] transition-colors disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
            {hasAdminWorkspace && (
              <Link
                to={adminDefaultRoute}
                className="sm:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-primary text-white"
              >
                <ShieldCheck size={14} />
                <span>Admin</span>
              </Link>
            )}
          </div>
        </section>

        {/* Desktop Tab Bar */}
        <nav aria-label="Member Portal sections" className="hidden sm:flex items-center gap-2 mb-6">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                  active
                    ? 'bg-primary text-white shadow-sm'
                    : 'bg-card border border-foreground/10 dark:border-white/10 text-muted hover:text-foreground'
                }`}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {error && (
          <div className="mb-6 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger font-medium">
            {error}
          </div>
        )}

        {loading && !dashboard ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 rounded-2xl border border-foreground/10 dark:border-white/10 bg-card animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            {/* KPI Summary Cards (Shown on Home & Attendance) */}
            {(activeTab === 'home' || activeTab === 'attendance') && (
              <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <div className="rounded-2xl border border-foreground/10 dark:border-white/10 bg-card p-5">
                  <div className="flex items-center justify-between text-muted text-xs font-semibold uppercase tracking-wider mb-2">
                    <span>Events Attended</span>
                    <CalendarCheck size={16} className="text-primary" />
                  </div>
                  <p className="text-3xl font-black">
                    {attendance.eventsPublished && attendance.attendedCount !== null
                      ? attendance.attendedCount
                      : 'Pending'}
                  </p>
                  <p className="text-xs text-muted mt-1">
                    {attendance.eventsPublished
                      ? 'Verified by club attendance records'
                      : 'Under verification by Club Secretary'}
                  </p>
                </div>

                <div className="rounded-2xl border border-foreground/10 dark:border-white/10 bg-card p-5">
                  <div className="flex items-center justify-between text-muted text-xs font-semibold uppercase tracking-wider mb-2">
                    <span>Service Hours</span>
                    <Clock size={16} className="text-primary" />
                  </div>
                  <p className="text-3xl font-black">
                    {attendance.hoursPublished && attendance.totalHours !== null
                      ? attendance.totalHours
                      : 'Pending'}
                  </p>
                  <p className="text-xs text-muted mt-1">
                    {attendance.hoursPublished
                      ? 'Published verified volunteer hours'
                      : 'Hours hidden until Secretary approval'}
                  </p>
                </div>

                {certificates.length > 0 && (
                  <div className="sm:col-span-2 lg:col-span-3 rounded-2xl border border-primary/25 bg-card p-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-primary mb-3">
                      Approved Certificates ({certificates.length})
                    </p>
                    <div className="space-y-2">
                      {certificates.map((cert) => (
                        <div key={cert.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-background border border-foreground/10">
                          <div>
                            <p className="text-sm font-bold">{cert.eventName}</p>
                            <p className="text-xs text-muted">
                              Awarded to {cert.memberName || member.name}
                              {attendance.totalHours ? ` • ${attendance.totalHours} hrs` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (cert.certificateUrl && /^https?:\/\//i.test(cert.certificateUrl)) {
                                window.open(cert.certificateUrl, '_blank', 'noopener,noreferrer');
                                return;
                              }
                              const w = window.open('', '_blank', 'width=900,height=650');
                              if (!w) return;
                              w.document.write(`
                                <html><head><title>${cert.eventName}</title></head>
                                <body style="font-family:Georgia,serif;text-align:center;padding:60px;border:12px double #f97316;margin:24px;">
                                  <h4 style="letter-spacing:4px;color:#f97316;margin:0;">ROTARACT CLUB OF TCET • RID 3141</h4>
                                  <h1 style="font-size:38px;margin:24px 0 8px;">CERTIFICATE OF APPRECIATION</h1>
                                  <p style="font-size:16px;color:#555;">This is proudly presented to</p>
                                  <h2 style="font-size:32px;margin:16px 0;border-bottom:2px solid #222;display:inline-block;padding:0 24px 6px;">${cert.memberName || member.name}</h2>
                                  <p style="font-size:18px;margin:18px 0;">for active participation &amp; service in <strong>${cert.eventName}</strong>${attendance.totalHours ? ` (${attendance.totalHours} Service Hours)` : ''}.</p>
                                  <p style="margin-top:48px;font-size:13px;color:#777;">Approved on ${new Date(cert.approvedAt).toLocaleDateString()}</p>
                                  <script>window.onload=()=>window.print();</script>
                                </body></html>
                              `);
                              w.document.close();
                            }}
                            className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold shrink-0"
                          >
                            Download PDF
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-2xl border border-foreground/10 dark:border-white/10 bg-card p-5">
                  <div className="flex items-center justify-between text-muted text-xs font-semibold uppercase tracking-wider mb-2">
                    <span>My Registrations</span>
                    <Ticket size={16} className="text-primary" />
                  </div>
                  <p className="text-3xl font-black">{registrations.length}</p>
                  <p className="text-xs text-muted mt-1">
                    Event entries linked to your membership
                  </p>
                </div>
              </section>
            )}

            {/* HOME TAB */}
            {activeTab === 'home' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Upcoming Events */}
                <section className="rounded-2xl border border-foreground/10 dark:border-white/10 bg-card p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold">Upcoming Events</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('events')}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  {upcomingEvents.length === 0 ? (
                    <p className="text-sm text-muted py-6 text-center">
                      No open events right now. Check back soon!
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {upcomingEvents.slice(0, 4).map((ev) => {
                        const targetEventId = ev.eventId || ev.id;
                        return (
                        <div
                          key={targetEventId}
                          className="rounded-xl border border-foreground/10 dark:border-white/10 p-4 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-sm truncate">{ev.eventName}</p>
                            <p className="text-xs text-muted mt-0.5">
                              {ev.isTeamEvent ? 'Team registration' : '1-Click solo registration'} ·{' '}
                              {Number(ev.memberPrice) > 0 ? `₹${ev.memberPrice} Member` : 'Free for Members'}
                            </p>
                          </div>
                          <Link
                            to={`/event/${targetEventId}`}
                            className="shrink-0 px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-colors"
                          >
                            Register
                          </Link>
                        </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Attendance Preview */}
                <section className="rounded-2xl border border-foreground/10 dark:border-white/10 bg-card p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold">My Attendance</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('attendance')}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Details
                    </button>
                  </div>
                  <AttendanceSection attendance={attendance} />
                </section>
              </div>
            )}

            {/* EVENTS TAB */}
            {activeTab === 'events' && (
              <div className="space-y-6">
                <section className="rounded-2xl border border-foreground/10 dark:border-white/10 bg-card p-5">
                  <h2 className="text-lg font-bold mb-4">Open Events for Members</h2>
                  {upcomingEvents.length === 0 ? (
                    <p className="text-sm text-muted py-6 text-center">
                      No active events currently accepting registrations.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {upcomingEvents.map((ev) => {
                        const targetEventId = ev.eventId || ev.id;
                        const displayDate = ev.date || ev.eventDate;
                        return (
                        <div
                          key={targetEventId}
                          className="rounded-xl border border-foreground/10 dark:border-white/10 p-4 flex flex-col justify-between gap-4"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                                {ev.isTeamEvent ? 'Team Event' : 'Solo · 1-Click Eligible'}
                              </span>
                              <span className="text-xs font-semibold text-muted">
                                {Number(ev.memberPrice) > 0 ? `₹${ev.memberPrice} Member` : 'Free'}
                              </span>
                            </div>
                            <h3 className="font-bold text-base">{ev.eventName}</h3>
                            {displayDate && (
                              <p className="text-xs text-muted mt-1">{formatDate(displayDate)}</p>
                            )}
                          </div>
                          <Link
                            to={`/event/${targetEventId}`}
                            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-colors"
                          >
                            {ev.isTeamEvent ? 'Open Registration' : '1-Click Register'}
                          </Link>
                        </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-foreground/10 dark:border-white/10 bg-card p-5">
                  <h2 className="text-lg font-bold mb-4">My Submitted Registrations</h2>
                  {registrations.length === 0 ? (
                    <p className="text-sm text-muted py-6 text-center">
                      You haven&apos;t registered for any events yet using your member account.
                    </p>
                  ) : (
                    <div className="divide-y divide-foreground/10 dark:divide-white/10">
                      {registrations.map((reg) => {
                        const regKey = reg.registrationId || reg.id;
                        const regDate = reg.createdAt || reg.registeredAt;
                        const regAmount = Number(reg.computedAmount ?? reg.totalAmount ?? 0);
                        return (
                        <div key={regKey} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold text-sm truncate">
                              {reg.eventName || reg.eventId}
                            </p>
                            <p className="text-xs text-muted">
                              Submitted {formatDate(regDate)} · Verified Member Tier
                            </p>
                          </div>
                          <span className="shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            {regAmount > 0 ? `₹${regAmount}` : 'Free'}
                          </span>
                        </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* ATTENDANCE TAB */}
            {activeTab === 'attendance' && (
              <section className="rounded-2xl border border-foreground/10 dark:border-white/10 bg-card p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-lg font-bold">My Personal Attendance</h2>
                    <p className="text-xs text-muted">
                      Only events recorded for your membership ID are visible here.
                    </p>
                  </div>
                </div>
                <AttendanceSection attendance={attendance} />
              </section>
            )}

            {/* PROFILE TAB */}
            {activeTab === 'profile' && (
              <section className="rounded-2xl border border-foreground/10 dark:border-white/10 bg-card p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <h2 className="text-lg font-bold">Verified Membership Profile</h2>
                    <p className="text-xs text-muted">
                      Synced directly from the official RCTCET Membership Roster.
                    </p>
                  </div>
                  <Link
                    to="/admin/change-password"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-foreground/15 dark:border-white/15 hover:bg-foreground/[0.05] transition-colors"
                  >
                    <Lock size={14} />
                    <span>Change Password</span>
                  </Link>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  {[
                    ['Membership ID', member.memberId || '—'],
                    ['Full Name', member.name || '—'],
                    ['Email', member.email || '—'],
                    ['Phone', member.phone || '—'],
                    ['Department / Branch', member.department || '—'],
                    ['Year / Division', [member.yearOfStudy || member.year, member.division].filter(Boolean).join(' · ') || '—'],
                    ['Roll Number', member.rollNumber || '—'],
                    ['Club Position', member.position || 'GBM'],
                    ['Membership Status', member.membershipStatus || 'ACTIVE'],
                  ].map(([label, val]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-foreground/10 dark:border-white/10 p-3.5"
                    >
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                        {label}
                      </dt>
                      <dd className="font-semibold text-foreground break-all">{val}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Member Portal mobile navigation"
        className="sm:hidden fixed bottom-0 inset-x-0 z-30 border-t border-foreground/10 dark:border-white/10 bg-background/95 backdrop-blur-xl px-2 py-1.5 flex items-center justify-around"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold transition-colors ${
                active ? 'text-primary' : 'text-muted'
              }`}
            >
              <Icon size={18} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

const AttendanceSection = ({ attendance }) => {
  if (!attendance?.eventsPublished) {
    return (
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 text-center">
        <Lock size={24} className="mx-auto text-amber-500 mb-2" />
        <h3 className="font-bold text-sm text-foreground">
          Attendance &amp; Hours Under Verification
        </h3>
        <p className="text-xs text-muted mt-1 max-w-md mx-auto">
          {attendance?.message ||
            'The Club Secretary has temporarily locked attendance visibility while records are being audited.'}
        </p>
      </div>
    );
  }

  const events = Array.isArray(attendance.events) ? attendance.events : [];

  return (
    <div className="space-y-3">
      {!attendance.hoursPublished && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-700 dark:text-amber-300 font-medium">
          Event attendance is published. Service hours remain under Secretary verification.
        </div>
      )}

      {events.length === 0 ? (
        <p className="text-sm text-muted py-6 text-center">
          No attended events recorded for your membership yet.
        </p>
      ) : (
        <div className="space-y-2.5">
          {events.map((ev, idx) => (
            <div
              key={`${ev.eventId || ev.eventName}-${idx}`}
              className="rounded-xl border border-foreground/10 dark:border-white/10 p-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-bold text-sm truncate">{ev.eventName}</p>
                <p className="text-xs text-muted">
                  Attendance verified {ev.eventDate ? `· ${formatDate(ev.eventDate)}` : ''}
                </p>
              </div>
              {attendance.hoursPublished && ev.hours !== undefined && ev.hours !== null ? (
                <span className="shrink-0 px-2.5 py-1 rounded-full text-xs font-bold bg-primary/15 text-primary">
                  {ev.hours} hrs
                </span>
              ) : (
                <span className="shrink-0 px-2.5 py-1 rounded-full text-xs font-medium bg-foreground/5 text-muted">
                  Verified
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

AttendanceSection.propTypes = {
  attendance: PropTypes.shape({
    eventsPublished: PropTypes.bool,
    hoursPublished: PropTypes.bool,
    message: PropTypes.string,
    events: PropTypes.arrayOf(
      PropTypes.shape({
        eventId: PropTypes.string,
        eventName: PropTypes.string,
        eventDate: PropTypes.string,
        hours: PropTypes.number,
      })
    ),
  }),
};

export default MemberPortal;
