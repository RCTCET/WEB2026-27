import { useState, useEffect, useCallback } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import AdminShell from '../../Components/Admin/AdminShell';
import SEO from '../../Components/SEO';
import { MessageCircle, Mail, AlertTriangle, RefreshCw, ShieldAlert, Eye, EyeOff } from 'lucide-react';

const BACKEND_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const HrdDashboard = () => {
  const { admin, getToken, hasPermission } = useAdminAuth();
  const canManageVisibility = hasPermission('attendance:visibility:manage');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  // Secretary Attendance & Hours Publication Gate
  const [visibility, setVisibility] = useState({
    showEventsToMembers: false,
    showHoursToMembers: false,
    updatedAt: null,
    updatedByPosition: null,
  });
  const [visibilityLoading, setVisibilityLoading] = useState(false);
  const [visibilitySaving, setVisibilitySaving] = useState(false);
  const [visibilityError, setVisibilityError] = useState('');
  const [visibilitySuccess, setVisibilitySuccess] = useState('');
  const [confirmPublishModal, setConfirmPublishModal] = useState(null);

  const fetchVisibility = useCallback(async () => {
    if (!canManageVisibility) return;
    setVisibilityLoading(true);
    setVisibilityError('');
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch(`${BACKEND_URL}/api/admin/attendance-visibility`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to load visibility settings.');
      }
      const data = await res.json();
      setVisibility({
        showEventsToMembers: Boolean(data.showEventsToMembers),
        showHoursToMembers: Boolean(data.showHoursToMembers),
        updatedAt: data.updatedAt || null,
        updatedByPosition: data.updatedByPosition || null,
      });
    } catch (err) {
      setVisibilityError(err.message);
    } finally {
      setVisibilityLoading(false);
    }
  }, [canManageVisibility, getToken]);

  const submitVisibilityUpdate = async (nextShowEvents, nextShowHours, confirmed = false) => {
    setVisibilitySaving(true);
    setVisibilityError('');
    setVisibilitySuccess('');
    try {
      const token = await getToken();
      if (!token) throw new Error('Not authenticated');
      const res = await fetch(`${BACKEND_URL}/api/admin/attendance-visibility`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          showEventsToMembers: nextShowEvents,
          showHoursToMembers: nextShowHours,
          confirmed,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update visibility settings.');
      }
      setVisibility({
        showEventsToMembers: Boolean(data.showEventsToMembers),
        showHoursToMembers: Boolean(data.showHoursToMembers),
        updatedAt: data.updatedAt || new Date().toISOString(),
        updatedByPosition: data.updatedByPosition || admin?.position || null,
      });
      setConfirmPublishModal(null);
      setVisibilitySuccess('Member portal visibility settings updated.');
    } catch (err) {
      setVisibilityError(err.message);
    } finally {
      setVisibilitySaving(false);
    }
  };

  const handleToggleVisibility = (field) => {
    if (visibilitySaving || visibilityLoading) return;
    setVisibilityError('');
    setVisibilitySuccess('');

    const currentEvents = visibility.showEventsToMembers;
    const currentHours = visibility.showHoursToMembers;

    if (field === 'events') {
      const nextEvents = !currentEvents;
      const nextHours = nextEvents ? currentHours : false;
      if (nextEvents) {
        setConfirmPublishModal({
          title: 'Publish Attended Events to All Members?',
          message:
            'Every active club member will immediately see their recorded event attendance on the Member Portal. Confirm that attendance logs have been audited before publishing.',
          nextShowEvents: true,
          nextShowHours: nextHours,
        });
        return;
      }
      submitVisibilityUpdate(false, false, false);
      return;
    }

    if (field === 'hours') {
      const nextHours = !currentHours;
      if (nextHours) {
        setConfirmPublishModal({
          title: 'Publish Service Hours to All Members?',
          message: currentEvents
            ? 'Every active club member will immediately see their verified volunteer service hours alongside their attended events. Confirm that all hour entries are finalized.'
            : 'Service hours will be enabled (along with event attendance visibility) so active members can see their hours. Confirm that both attendance logs and hour calculations are finalized.',
          nextShowEvents: true,
          nextShowHours: true,
        });
        return;
      }
      submitVisibilityUpdate(currentEvents, false, false);
    }
  };

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = await getToken();
      if (!token) throw new Error('Not authenticated');

      const res = await fetch(`${BACKEND_URL}/api/admin/hrd-report`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error('Failed to fetch Attendance Log report.');
      }
      const data = await res.json();
      setReportData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    fetchReport();
    fetchVisibility();
  }, [fetchReport, fetchVisibility]);

  const userPosition = (admin?.position || '').toUpperCase();
  const userRoles = admin?.roles || [];
  const isMaster = userPosition === 'PRESIDENT' || userRoles.includes('MASTER_ADMIN');
  const isHrd = userPosition === 'CP_HRD' || userRoles.includes('CP_HRD');
  const isSaa = userPosition === 'SAA' || userRoles.includes('SAA');
  const isExec = isMaster || userPosition === 'SECRETARY' || userRoles.includes('SECRETARY');

  const showWhatsApp = hasPermission('hrd:read') && (isHrd || isExec);
  const showEmail = isSaa || isExec;
  const canApproveCerts = hasPermission('certificates:approve');

  const generateWhatsAppMessage = (name, consecutiveAbsences) =>
    encodeURIComponent(
      `Hello ${name}, this is Maithali, CP of HRD. It has come to our attention that you have missed the last ${consecutiveAbsences} consecutive events. Regular attendance is expected. Please let us know the reason for your absence.`
    );

  const generateEmailSubject = () =>
    encodeURIComponent('Attendance Warning - Rotaract Club of TCET');

  const generateEmailBody = (name, consecutiveAbsences) =>
    encodeURIComponent(
      `Hello ${name},\n\nThis is the Rotaract Club of TCET Admin Team.\n\nIt has come to our attention that you have missed the last ${consecutiveAbsences} consecutive events. Regular attendance is expected and closely monitored.\n\nPlease reply to this email explaining the reason for your absences.\n\nBest Regards,\nRotaract Club of TCET`
    );

  const categories = ['All', 'Core', 'BOD', 'GBM'];

  const filteredMembers = (reportData?.report || []).filter((member) => {
    if (activeCategory === 'All') return true;
    const cat = (member.category || 'GBM').toUpperCase();
    const target = activeCategory.toUpperCase();
    if (target === 'GBM') {
      return cat !== 'CORE' && cat !== 'BOD';
    }
    return cat === target;
  });

  const sortedMembers = [...filteredMembers].sort((a, b) => {
    const aRed = a.consecutiveAbsences >= 3;
    const bRed = b.consecutiveAbsences >= 3;
    if (aRed && !bRed) return -1;
    if (!aRed && bRed) return 1;
    return a.fullName.localeCompare(b.fullName);
  });

  const flaggedCount = (reportData?.report || []).filter(
    (m) => m.consecutiveAbsences >= 3
  ).length;

  const summaryLine = !loading && !error && (
    <p className="text-xs sm:text-sm text-muted tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
      <span>
        <strong className="font-semibold text-foreground">{sortedMembers.length}</strong> of{' '}
        {reportData?.report?.length || 0} members
      </span>
      {flaggedCount > 0 && (
        <>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 text-danger font-semibold">
            <AlertTriangle size={13} />
            {flaggedCount} flagged (3+ absences)
          </span>
        </>
      )}
    </p>
  );

  const headerActions = (
    <button
      type="button"
      onClick={fetchReport}
      disabled={loading}
      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-foreground/15 dark:border-white/15 bg-card hover:bg-foreground/[0.04] text-foreground text-xs sm:text-sm font-medium transition-colors disabled:opacity-50 min-h-[40px]"
    >
      <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
      <span>Refresh</span>
    </button>
  );

  return (
    <AdminShell
      title="Attendance Log"
      subtitle="Monitor member attendance patterns, consecutive absences, and follow-up actions."
      meta={summaryLine}
      headerActions={headerActions}
    >
      <SEO title="Attendance Log" description="Attendance Log & Member Absence Tracker" />

      {canManageVisibility && (
        <section
          aria-label="Member Portal Visibility Controls"
          className="mb-5 rounded-xl border border-foreground/15 dark:border-white/15 bg-card p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-foreground">
                  Member Portal Attendance Publication Controls
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-primary/15 text-primary">
                  Secretary Gate
                </span>
              </div>
              <p className="text-xs text-muted mt-0.5">
                Both toggles default to OFF (Under Verification). Enabling either switch exposes verified data to all active members.
              </p>
            </div>
            {visibility.updatedAt && (
              <span className="text-[11px] text-muted">
                Last updated by {visibility.updatedByPosition || 'Officer'} ·{' '}
                {new Date(visibility.updatedAt).toLocaleString()}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-foreground/10 dark:border-white/10 p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  {visibility.showEventsToMembers ? <Eye size={15} className="text-emerald-500" /> : <EyeOff size={15} className="text-amber-500" />}
                  <span>Show Event Attendance</span>
                </p>
                <p className="text-xs text-muted mt-0.5">
                  {visibility.showEventsToMembers
                    ? 'Live to all active members'
                    : 'Locked — members see Under Verification'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={visibility.showEventsToMembers}
                aria-label="Toggle event attendance visibility for members"
                disabled={visibilityLoading || visibilitySaving}
                onClick={() => handleToggleVisibility('events')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors disabled:opacity-50 ${
                  visibility.showEventsToMembers
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-foreground/10 text-foreground hover:bg-foreground/20'
                }`}
              >
                {visibility.showEventsToMembers ? 'Published · ON' : 'Hidden · OFF'}
              </button>
            </div>

            <div className="rounded-xl border border-foreground/10 dark:border-white/10 p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  {visibility.showHoursToMembers ? <Eye size={15} className="text-emerald-500" /> : <EyeOff size={15} className="text-amber-500" />}
                  <span>Show Service Hours</span>
                </p>
                <p className="text-xs text-muted mt-0.5">
                  {visibility.showHoursToMembers
                    ? 'Verified hours visible to members'
                    : 'Hours omitted from member dashboard'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={visibility.showHoursToMembers}
                aria-label="Toggle service hours visibility for members"
                disabled={visibilityLoading || visibilitySaving}
                onClick={() => handleToggleVisibility('hours')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors disabled:opacity-50 ${
                  visibility.showHoursToMembers
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-foreground/10 text-foreground hover:bg-foreground/20'
                }`}
              >
                {visibility.showHoursToMembers ? 'Published · ON' : 'Hidden · OFF'}
              </button>
            </div>
          </div>

          {visibilityError && (
            <p className="text-xs font-medium text-danger mt-2.5">{visibilityError}</p>
          )}
          {visibilitySuccess && (
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mt-2.5">
              {visibilitySuccess}
            </p>
          )}
        </section>
      )}

      {/* Confirmation Alert Modal for Publishing Attendance / Hours */}
      {confirmPublishModal && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="publish-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-amber-500/30 bg-card p-6 shadow-2xl">
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center shrink-0">
                <ShieldAlert className="text-amber-500" size={20} />
              </div>
              <div>
                <h3 id="publish-confirm-title" className="text-base font-bold text-foreground">
                  {confirmPublishModal.title}
                </h3>
                <p className="text-xs text-muted mt-1 leading-relaxed">
                  {confirmPublishModal.message}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 mt-5">
              <button
                type="button"
                disabled={visibilitySaving}
                onClick={() => setConfirmPublishModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-foreground/15 dark:border-white/15 hover:bg-foreground/5 transition-colors"
              >
                Keep Hidden
              </button>
              <button
                type="button"
                disabled={visibilitySaving}
                onClick={() =>
                  submitVisibilityUpdate(
                    confirmPublishModal.nextShowEvents,
                    confirmPublishModal.nextShowHours,
                    true
                  )
                }
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition-colors disabled:opacity-50"
              >
                {visibilitySaving ? 'Publishing...' : 'Yes, Publish Now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div
          role="tablist"
          aria-label="Filter member category"
          className="inline-flex items-center rounded-lg border border-foreground/15 dark:border-white/15 bg-card p-0.5"
        >
          {categories.map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors min-h-[36px] ${
                  isActive
                    ? 'bg-primary text-white font-semibold'
                    : 'text-muted hover:text-foreground'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <section className="bg-card border border-foreground/10 dark:border-white/10 rounded-xl overflow-hidden">
        {loading ? (
          <div className="divide-y divide-foreground/[0.07] dark:divide-white/[0.07]">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="px-5 py-4 flex items-center justify-between gap-4 animate-pulse">
                <div className="space-y-2 flex-1 max-w-xs">
                  <div className="h-4 bg-foreground/10 rounded w-2/3" />
                  <div className="h-3 bg-foreground/10 rounded w-1/3" />
                </div>
                <div className="h-5 w-16 bg-foreground/10 rounded" />
                <div className="h-8 w-24 bg-foreground/10 rounded" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm font-semibold text-danger">{error}</p>
            <button
              type="button"
              onClick={fetchReport}
              className="mt-3 px-4 py-2 rounded-lg bg-primary text-white text-xs font-semibold"
            >
              Retry
            </button>
          </div>
        ) : sortedMembers.length === 0 ? (
          <div className="py-14 px-6 text-center text-sm text-muted">
            No members found in category &ldquo;{activeCategory}&rdquo;.
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-foreground/10 dark:border-white/10 bg-foreground/[0.02] dark:bg-white/[0.02]">
                    <th className="py-3 px-5 text-xs font-semibold text-muted">Member</th>
                    <th className="py-3 px-4 text-xs font-semibold text-muted">Category</th>
                    <th className="py-3 px-4 text-xs font-semibold text-muted">Overall</th>
                    <th className="py-3 px-4 text-xs font-semibold text-muted">Consecutive Absences</th>
                    {(showWhatsApp || showEmail) && (
                      <th className="py-3 px-5 text-right text-xs font-semibold text-muted">Follow-up</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-foreground/[0.07] dark:divide-white/[0.07]">
                  {sortedMembers.map((member) => {
                    const isWarning = member.consecutiveAbsences >= 3;
                    return (
                      <tr
                        key={member.id}
                        className={
                          isWarning
                            ? 'bg-danger/[0.05] hover:bg-danger/[0.08] transition-colors'
                            : 'hover:bg-foreground/[0.02] dark:hover:bg-white/[0.02] transition-colors'
                        }
                      >
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-foreground">
                              {member.fullName}
                            </span>
                            {isWarning && (
                              <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-danger text-white rounded">
                                Flagged
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted mt-0.5">
                            {member.position || 'Member'}
                          </p>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex px-2.5 py-0.5 text-xs font-semibold rounded-full border ${
                              member.category === 'Core'
                                ? 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/25'
                                : member.category === 'BOD'
                                ? 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25'
                                : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                            }`}
                          >
                            {member.category || 'GBM'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 tabular-nums">
                          <p className="text-sm font-semibold text-foreground">
                            {member.totalAttended} / {member.totalEventsCount}
                          </p>
                          <p
                            className={`text-xs font-semibold ${
                              member.overallPercentage < 50 ? 'text-danger' : 'text-success'
                            }`}
                          >
                            {member.overallPercentage}%
                          </p>
                        </td>

                        <td className="py-3.5 px-4 tabular-nums">
                          <span
                            className={`text-base font-bold ${
                              isWarning ? 'text-danger' : 'text-foreground'
                            }`}
                          >
                            {member.consecutiveAbsences}
                          </span>
                        </td>

                        {(showWhatsApp || showEmail) && (
                          <td className="py-3.5 px-5 text-right">
                            <div className="inline-flex items-center gap-2">
                              {showWhatsApp && (
                                <a
                                  href={`https://wa.me/91${member.phone}?text=${generateWhatsAppMessage(
                                    member.fullName,
                                    member.consecutiveAbsences
                                  )}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors"
                                >
                                  <MessageCircle size={13} /> WhatsApp
                                </a>
                              )}
                              {showEmail && (
                                <a
                                  href={`mailto:${member.email}?subject=${generateEmailSubject()}&body=${generateEmailBody(
                                    member.fullName,
                                    member.consecutiveAbsences
                                  )}`}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-semibold transition-colors"
                                >
                                  <Mail size={13} /> Email
                                </a>
                              )}
                              {canApproveCerts && member.email && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      const token = await getToken();
                                      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/admin/certificates/approve`, {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                                        body: JSON.stringify({
                                          eventName: 'Annual Service Certificate',
                                          memberEmail: member.email,
                                          memberName: member.fullName,
                                        }),
                                      });
                                      const d = await res.json();
                                      alert(res.ok ? `Certificate approved for ${member.fullName}` : (d.error || 'Failed'));
                                    } catch (e) {
                                      alert(e.message);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-primary/40 text-primary hover:bg-primary/10 text-xs font-semibold transition-colors"
                                >
                                  Approve Cert
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Layout */}
            <div className="md:hidden divide-y divide-foreground/10 dark:divide-white/10">
              {sortedMembers.map((member) => {
                const isWarning = member.consecutiveAbsences >= 3;
                return (
                  <div
                    key={member.id}
                    className={`p-4 space-y-2.5 ${isWarning ? 'bg-danger/[0.05]' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-foreground">
                            {member.fullName}
                          </p>
                          {isWarning && (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase bg-danger text-white rounded">
                              Flagged
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted">
                          {member.position || 'Member'} · {member.category || 'GBM'}
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className={`text-sm font-bold ${isWarning ? 'text-danger' : 'text-foreground'}`}>
                          {member.consecutiveAbsences} missed
                        </p>
                        <p className="text-xs text-muted">
                          {member.totalAttended}/{member.totalEventsCount} ({member.overallPercentage}%)
                        </p>
                      </div>
                    </div>

                    {(showWhatsApp || showEmail) && (
                      <div className="flex items-center gap-2 pt-1">
                        {showWhatsApp && (
                          <a
                            href={`https://wa.me/91${member.phone}?text=${generateWhatsAppMessage(
                              member.fullName,
                              member.consecutiveAbsences
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold min-h-[42px]"
                          >
                            <MessageCircle size={14} /> WhatsApp
                          </a>
                        )}
                        {showEmail && (
                          <a
                            href={`mailto:${member.email}?subject=${generateEmailSubject()}&body=${generateEmailBody(
                              member.fullName,
                              member.consecutiveAbsences
                            )}`}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 bg-primary text-white rounded-lg text-xs font-semibold min-h-[42px]"
                          >
                            <Mail size={14} /> Email
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </AdminShell>
  );
};

export default HrdDashboard;
