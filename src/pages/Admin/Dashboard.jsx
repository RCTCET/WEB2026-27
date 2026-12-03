/* eslint-disable react/prop-types */
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Power,
  Trash2,
  Users,
  Calendar,
  RefreshCw,
  Edit2,
  Search,
  X,
  Link2,
  Check,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import AdminShell from '../../Components/Admin/AdminShell';
import SEO from '../../Components/SEO';

const BACKEND_URL = import.meta.env.VITE_API_BASE_URL;

const EventThumbnail = ({ src, alt }) => {
  const [imgError, setImgError] = useState(false);

  if (!src || imgError) {
    return (
      <div className="w-11 h-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
        <Calendar size={18} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || ''}
      loading="lazy"
      decoding="async"
      onError={() => setImgError(true)}
      className="w-11 h-11 rounded-lg object-cover shrink-0 bg-background ring-1 ring-foreground/10 dark:ring-white/10"
    />
  );
};

const getRegistrationCount = (event, counts) => {
  const raw = counts[event.eventId] ?? event.registrationCount ?? 0;
  const num = Number(raw);
  return Number.isFinite(num) ? num : 0;
};

const AdminDashboard = () => {
  const { getToken } = useAdminAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [actionLoading, setActionLoading] = useState(null);
  const [counts, setCounts] = useState({});
  const [loadingCounts, setLoadingCounts] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'
  const [avenueFilter, setAvenueFilter] = useState('ALL');

  // UI Feedback
  const [copiedId, setCopiedId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchCounts = useCallback(async () => {
    setLoadingCounts(true);
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/events/counts`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data && typeof data === 'object' && !data.error) {
        setCounts(data);
      }
    } catch {
      console.error('Failed to fetch registration counts');
    } finally {
      setLoadingCounts(false);
    }
  }, [getToken]);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/events`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setEvents(data);
        fetchCounts();
      } else {
        setEvents([]);
        setFetchError(data?.error || 'Unable to load events from server.');
      }
    } catch {
      setEvents([]);
      setFetchError('Network error while loading events. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [getToken, fetchCounts]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && !actionLoading) setDeleteTarget(null);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [actionLoading]);

  const handleToggle = async (event) => {
    setActionLoading(`${event.eventId}_toggle`);
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/events/${event.eventId}/toggle`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to update status');
      await fetchEvents();
      setFeedback({
        type: 'success',
        text: `"${event.eventName}" is now ${event.isActive ? 'inactive' : 'active'}.`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: `Could not update status for "${event.eventName}". Please try again.`,
      });
    } finally {
      setActionLoading(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const { eventId, eventName } = deleteTarget;
    setActionLoading(`${eventId}_delete`);
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/events/${eventId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to deactivate event');
      setDeleteTarget(null);
      await fetchEvents();
      setFeedback({
        type: 'success',
        text: `"${eventName}" deactivated and hidden from public listings.`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: `Failed to deactivate "${eventName}". Please try again.`,
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleCopyLink = async (eventId) => {
    const url = `${window.location.origin}/event/${eventId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(eventId);
      setTimeout(() => setCopiedId((prev) => (prev === eventId ? null : prev)), 2000);
    } catch {
      setFeedback({
        type: 'error',
        text: 'Clipboard access blocked. Open the registration page instead.',
      });
    }
  };

  const avenues = useMemo(() => {
    const set = new Set();
    events.forEach((ev) => {
      if (ev.avenue) set.add(ev.avenue);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [events]);

  const metrics = useMemo(() => {
    let active = 0;
    let inactive = 0;
    let totalRegs = 0;

    events.forEach((ev) => {
      if (ev.isActive) active += 1;
      else inactive += 1;
      totalRegs += getRegistrationCount(ev, counts);
    });

    return {
      total: events.length,
      active,
      inactive,
      totalRegs,
    };
  }, [events, counts]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (statusFilter === 'ACTIVE' && !ev.isActive) return false;
      if (statusFilter === 'INACTIVE' && ev.isActive) return false;
      if (avenueFilter !== 'ALL' && ev.avenue !== avenueFilter) return false;
      if (q) {
        const matchesName = (ev.eventName || '').toLowerCase().includes(q);
        const matchesId = (ev.eventId || '').toLowerCase().includes(q);
        const matchesAvenue = (ev.avenue || '').toLowerCase().includes(q);
        return matchesName || matchesId || matchesAvenue;
      }
      return true;
    });
  }, [events, statusFilter, avenueFilter, searchQuery]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || statusFilter !== 'ALL' || avenueFilter !== 'ALL';

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setAvenueFilter('ALL');
  };

  const headerActions = (
    <div className="flex items-center gap-2 w-full sm:w-auto">
      <button
        type="button"
        onClick={fetchEvents}
        disabled={loading}
        title="Refresh events"
        aria-label="Refresh events"
        className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg border border-foreground/15 dark:border-white/15 bg-card hover:bg-foreground/[0.04] dark:hover:bg-white/[0.05] text-foreground text-xs sm:text-sm font-medium transition-colors disabled:opacity-50 min-h-[42px]"
      >
        <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        <span>Refresh</span>
      </button>
      <Link
        to="/admin/create-event"
        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-semibold transition-colors min-h-[42px]"
      >
        <Plus size={16} />
        <span>New Event</span>
      </Link>
    </div>
  );

  const inlineSummary = !loading && (
    <p className="text-xs sm:text-sm text-muted tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
      <span>
        <strong className="font-semibold text-foreground">{metrics.total}</strong> total
      </span>
      <span aria-hidden="true">·</span>
      <span>
        <strong className="font-semibold text-success">{metrics.active}</strong> active
      </span>
      <span aria-hidden="true">·</span>
      <span>
        <strong className="font-semibold text-foreground">
          {loadingCounts && Object.keys(counts).length === 0
            ? '...'
            : metrics.totalRegs.toLocaleString()}
        </strong>{' '}
        registrations
      </span>
      {loadingCounts && (
        <span className="inline-flex items-center gap-1 text-xs text-muted/80 ml-1">
          <RefreshCw size={11} className="animate-spin" />
          syncing
        </span>
      )}
    </p>
  );

  return (
    <AdminShell
      title="Events"
      subtitle="Control public listings, monitor registrations, and edit event forms."
      meta={inlineSummary}
      headerActions={headerActions}
    >
      <SEO title="Admin Dashboard" description="Rotaract TCET Admin Dashboard" />

      {/* Transient Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`mb-5 px-4 py-3 rounded-lg border flex items-center justify-between gap-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'bg-success/10 border-success/25 text-success'
              : 'bg-danger/10 border-danger/25 text-danger'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {feedback.type === 'success' ? (
              <CheckCircle2 size={16} className="shrink-0" />
            ) : (
              <AlertCircle size={16} className="shrink-0" />
            )}
            <span className="truncate sm:whitespace-normal">{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/5 shrink-0"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        {/* Search */}
        <div className="relative flex-1 md:max-w-sm">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search event name, ID, or avenue..."
            aria-label="Search events"
            className="w-full pl-9 pr-9 py-2.5 rounded-lg border border-foreground/15 dark:border-white/15 bg-card text-sm text-foreground placeholder:text-muted/70 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all min-h-[42px]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-muted hover:text-foreground"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Status Tabs & Avenue Select */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filter by status"
            className="inline-flex items-center rounded-lg border border-foreground/15 dark:border-white/15 bg-card p-0.5"
          >
            {[
              { key: 'ALL', label: 'All', count: metrics.total },
              { key: 'ACTIVE', label: 'Active', count: metrics.active },
              { key: 'INACTIVE', label: 'Inactive', count: metrics.inactive },
            ].map((tab) => {
              const selected = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 min-h-[34px] ${
                    selected
                      ? 'bg-primary text-white font-semibold'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`tabular-nums text-[11px] ${
                      selected ? 'text-white/85' : 'text-muted/80'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {avenues.length > 0 && (
            <select
              value={avenueFilter}
              onChange={(e) => setAvenueFilter(e.target.value)}
              aria-label="Filter by avenue"
              className="px-3 py-2 rounded-lg border border-foreground/15 dark:border-white/15 bg-card text-xs sm:text-sm font-medium text-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 min-h-[42px]"
            >
              <option value="ALL">All Avenues</option>
              {avenues.map((av) => (
                <option key={av} value={av}>
                  {av}
                </option>
              ))}
            </select>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-primary hover:underline px-2 py-2 min-h-[38px]"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Main List Surface */}
      <section className="bg-card border border-foreground/10 dark:border-white/10 rounded-xl overflow-hidden">
        {/* Fetch Error State */}
        {!loading && fetchError && (
          <div className="p-10 text-center">
            <AlertCircle size={26} className="mx-auto text-danger mb-3" />
            <h2 className="text-base font-semibold text-foreground">
              Failed to load events
            </h2>
            <p className="text-sm text-muted mt-1 max-w-md mx-auto">{fetchError}</p>
            <button
              type="button"
              onClick={fetchEvents}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors"
            >
              <RefreshCw size={15} />
              Try Again
            </button>
          </div>
        )}

        {/* Loading Skeleton State */}
        {loading && (
          <div className="divide-y divide-foreground/[0.08] dark:divide-white/[0.08]">
            {[1, 2, 3, 4, 5].map((row) => (
              <div
                key={row}
                className="px-4 sm:px-5 py-4 flex items-center justify-between gap-4 animate-pulse"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="w-11 h-11 rounded-lg bg-foreground/10 shrink-0" />
                  <div className="space-y-2 flex-1 max-w-xs">
                    <div className="h-4 bg-foreground/10 rounded w-3/4" />
                    <div className="h-3 bg-foreground/10 rounded w-1/2" />
                  </div>
                </div>
                <div className="hidden md:block h-4 w-24 bg-foreground/10 rounded" />
                <div className="hidden md:block h-4 w-20 bg-foreground/10 rounded" />
                <div className="h-8 w-20 bg-foreground/10 rounded-lg" />
              </div>
            ))}
          </div>
        )}

        {/* Empty State (No Events at All) */}
        {!loading && !fetchError && events.length === 0 && (
          <div className="py-16 px-6 text-center">
            <Calendar size={28} className="mx-auto text-muted mb-3" />
            <h2 className="text-base font-semibold text-foreground">No events yet</h2>
            <p className="text-sm text-muted mt-1 max-w-sm mx-auto">
              Create your first club event to start collecting registrations.
            </p>
            <Link
              to="/admin/create-event"
              className="mt-5 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors"
            >
              <Plus size={16} />
              Create Event
            </Link>
          </div>
        )}

        {/* Empty State (Filtered Results) */}
        {!loading && !fetchError && events.length > 0 && filteredEvents.length === 0 && (
          <div className="py-14 px-6 text-center">
            <Search size={22} className="mx-auto text-muted mb-3" />
            <h2 className="text-base font-semibold text-foreground">
              No matching events
            </h2>
            <p className="text-sm text-muted mt-1">
              Try adjusting your search or filter selections.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-foreground/15 dark:border-white/15 bg-background hover:bg-foreground/5 text-sm font-medium text-foreground transition-colors"
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* Desktop Table */}
        {!loading && !fetchError && filteredEvents.length > 0 && (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-foreground/10 dark:border-white/10 bg-foreground/[0.02] dark:bg-white/[0.02]">
                    <th className="py-3 px-5 text-xs font-semibold text-muted">
                      Event
                    </th>
                    <th className="py-3 px-4 text-xs font-semibold text-muted">
                      Schedule
                    </th>
                    <th className="py-3 px-4 text-xs font-semibold text-muted">
                      Avenue
                    </th>
                    <th className="py-3 px-4 text-xs font-semibold text-muted">
                      Registrations
                    </th>
                    <th className="py-3 px-4 text-xs font-semibold text-muted">
                      Status
                    </th>
                    <th className="py-3 px-5 text-right text-xs font-semibold text-muted">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-foreground/[0.07] dark:divide-white/[0.07]">
                  {filteredEvents.map((event) => {
                    const regCount = getRegistrationCount(event, counts);
                    const limit = Number(event.registrationLimit);
                    const hasLimit = Number.isFinite(limit) && limit > 0;
                    const fillPct = hasLimit ? Math.min(100, Math.round((regCount / limit) * 100)) : 0;
                    const isToggling = actionLoading === `${event.eventId}_toggle`;
                    const isDeleting = actionLoading === `${event.eventId}_delete`;
                    const isCopied = copiedId === event.eventId;

                    return (
                      <tr
                        key={event.eventId}
                        className="hover:bg-foreground/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <EventThumbnail src={event.eventImage} alt={event.eventName} />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <Link
                                  to={`/admin/edit-event/${event.eventId}`}
                                  className="text-sm font-semibold text-foreground hover:text-primary transition-colors truncate max-w-[260px] lg:max-w-[340px]"
                                >
                                  {event.eventName}
                                </Link>
                                {event.isTeamEvent && (
                                  <span className="text-[11px] font-medium text-info shrink-0">
                                    · Team
                                  </span>
                                )}
                              </div>
                              <p className="font-mono text-xs text-muted mt-0.5 truncate">
                                {event.eventId}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <p className="text-sm text-foreground tabular-nums">
                            {event.date || 'TBD'}
                          </p>
                          {event.startTime && (
                            <p className="text-xs text-muted tabular-nums mt-0.5">
                              {event.startTime}
                              {event.endTime ? ` – ${event.endTime}` : ''}
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap text-sm text-foreground/85">
                          {event.avenue || 'General'}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="w-28">
                            <div className="flex items-center gap-1.5 text-sm text-foreground tabular-nums">
                              <Users size={13} className="text-muted shrink-0" />
                              {loadingCounts && counts[event.eventId] === undefined ? (
                                <span className="inline-block w-7 h-4 bg-foreground/10 rounded animate-pulse" />
                              ) : (
                                <span className="font-semibold">{regCount}</span>
                              )}
                              {hasLimit && (
                                <span className="text-muted text-xs">/ {limit}</span>
                              )}
                            </div>
                            {hasLimit && (
                              <div className="mt-1.5 h-1 w-full rounded-full bg-foreground/10 dark:bg-white/10 overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all ${
                                    fillPct >= 100
                                      ? 'bg-danger'
                                      : fillPct >= 80
                                      ? 'bg-warning'
                                      : 'bg-primary'
                                  }`}
                                  style={{ width: `${fillPct}%` }}
                                />
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                              event.isActive ? 'text-success' : 'text-muted'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                event.isActive ? 'bg-success' : 'bg-foreground/25 dark:bg-white/25'
                              }`}
                            />
                            {event.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>

                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleCopyLink(event.eventId)}
                              title={isCopied ? 'Link copied' : 'Copy registration link'}
                              aria-label="Copy registration link"
                              className={`p-2 rounded-lg transition-colors ${
                                isCopied
                                  ? 'text-success bg-success/10'
                                  : 'text-muted hover:text-foreground hover:bg-foreground/[0.05] dark:hover:bg-white/[0.06]'
                              }`}
                            >
                              {isCopied ? <Check size={15} /> : <Link2 size={15} />}
                            </button>

                            <a
                              href={`/event/${event.eventId}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Open public registration page"
                              aria-label="Open public registration page"
                              className="p-2 rounded-lg text-muted hover:text-foreground hover:bg-foreground/[0.05] dark:hover:bg-white/[0.06] transition-colors"
                            >
                              <ExternalLink size={15} />
                            </a>

                            <button
                              type="button"
                              onClick={() => handleToggle(event)}
                              disabled={isToggling}
                              title={event.isActive ? 'Set Inactive' : 'Set Active'}
                              aria-label={event.isActive ? 'Deactivate event' : 'Activate event'}
                              className="p-2 rounded-lg text-muted hover:text-primary hover:bg-primary/10 transition-colors disabled:opacity-50"
                            >
                              {isToggling ? (
                                <RefreshCw size={15} className="animate-spin text-primary" />
                              ) : (
                                <Power size={15} />
                              )}
                            </button>

                            <Link
                              to={`/admin/edit-event/${event.eventId}`}
                              title="Edit Event"
                              aria-label={`Edit ${event.eventName}`}
                              className="p-2 rounded-lg text-muted hover:text-info hover:bg-info/10 transition-colors"
                            >
                              <Edit2 size={15} />
                            </Link>

                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  eventId: event.eventId,
                                  eventName: event.eventName,
                                })
                              }
                              disabled={isDeleting}
                              title="Deactivate & Archive"
                              aria-label={`Archive ${event.eventName}`}
                              className="p-2 rounded-lg text-muted hover:text-danger hover:bg-danger/10 transition-colors disabled:opacity-50"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Layout (< 768px) */}
            <div className="md:hidden divide-y divide-foreground/10 dark:divide-white/10">
              {filteredEvents.map((event) => {
                const regCount = getRegistrationCount(event, counts);
                const limit = Number(event.registrationLimit);
                const hasLimit = Number.isFinite(limit) && limit > 0;
                const isToggling = actionLoading === `${event.eventId}_toggle`;
                const isCopied = copiedId === event.eventId;

                return (
                  <div key={event.eventId} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <EventThumbnail src={event.eventImage} alt={event.eventName} />
                        <div className="min-w-0">
                          <Link
                            to={`/admin/edit-event/${event.eventId}`}
                            className="text-sm font-semibold text-foreground block truncate"
                          >
                            {event.eventName}
                          </Link>
                          <p className="font-mono text-[11px] text-muted truncate mt-0.5">
                            {event.eventId}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 pt-0.5 ${
                          event.isActive ? 'text-success' : 'text-muted'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            event.isActive ? 'bg-success' : 'bg-foreground/25 dark:bg-white/25'
                          }`}
                        />
                        {event.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-medium text-foreground/85">
                          {event.avenue || 'General'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{event.date || 'TBD'}</span>
                      </div>
                      <div className="flex items-center gap-1 text-foreground tabular-nums font-semibold">
                        <Users size={13} className="text-muted" />
                        <span>{regCount}</span>
                        {hasLimit && <span className="text-muted font-normal">/ {limit}</span>}
                      </div>
                    </div>

                    {/* Touch-friendly 44px-height action strip */}
                    <div className="grid grid-cols-5 gap-1 pt-1 border-t border-foreground/[0.06] dark:border-white/[0.06]">
                      <button
                        type="button"
                        onClick={() => handleCopyLink(event.eventId)}
                        className="flex flex-col items-center justify-center py-2 rounded-lg text-[11px] font-medium text-muted hover:text-foreground active:bg-foreground/5 min-h-[44px]"
                      >
                        {isCopied ? (
                          <Check size={15} className="text-success mb-0.5" />
                        ) : (
                          <Link2 size={15} className="mb-0.5" />
                        )}
                        <span>{isCopied ? 'Copied' : 'Copy'}</span>
                      </button>

                      <a
                        href={`/event/${event.eventId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex flex-col items-center justify-center py-2 rounded-lg text-[11px] font-medium text-muted hover:text-foreground active:bg-foreground/5 min-h-[44px]"
                      >
                        <ExternalLink size={15} className="mb-0.5" />
                        <span>Open</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => handleToggle(event)}
                        disabled={isToggling}
                        className="flex flex-col items-center justify-center py-2 rounded-lg text-[11px] font-medium text-muted hover:text-primary active:bg-primary/5 min-h-[44px] disabled:opacity-50"
                      >
                        {isToggling ? (
                          <RefreshCw size={15} className="animate-spin text-primary mb-0.5" />
                        ) : (
                          <Power size={15} className="mb-0.5" />
                        )}
                        <span>{event.isActive ? 'Pause' : 'Enable'}</span>
                      </button>

                      <Link
                        to={`/admin/edit-event/${event.eventId}`}
                        className="flex flex-col items-center justify-center py-2 rounded-lg text-[11px] font-medium text-muted hover:text-info active:bg-info/5 min-h-[44px]"
                      >
                        <Edit2 size={15} className="mb-0.5" />
                        <span>Edit</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            eventId: event.eventId,
                            eventName: event.eventName,
                          })
                        }
                        className="flex flex-col items-center justify-center py-2 rounded-lg text-[11px] font-medium text-muted hover:text-danger active:bg-danger/5 min-h-[44px]"
                      >
                        <Trash2 size={15} className="mb-0.5" />
                        <span>Archive</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="px-4 sm:px-5 py-3 border-t border-foreground/10 dark:border-white/10 text-xs text-muted flex items-center justify-between">
              <span className="tabular-nums">
                Showing {filteredEvents.length} of {events.length} events
              </span>
            </div>
          </>
        )}
      </section>

      {/* Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-archive-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        >
          <div className="w-full max-w-md bg-card rounded-xl border border-foreground/15 dark:border-white/15 shadow-2xl p-6">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-danger/10 text-danger flex items-center justify-center shrink-0">
                <Trash2 size={18} />
              </div>
              <div>
                <h2 id="confirm-archive-title" className="text-base font-bold text-foreground">
                  Deactivate &ldquo;{deleteTarget.eventName}&rdquo;?
                </h2>
                <p className="text-sm text-muted mt-1 leading-relaxed">
                  This hides the event from the public Upcoming Events page. Existing registrations remain in the database.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={actionLoading === `${deleteTarget.eventId}_delete`}
                className="px-4 py-2 rounded-lg border border-foreground/15 dark:border-white/15 bg-background hover:bg-foreground/[0.04] text-sm font-medium text-foreground transition-colors disabled:opacity-50 min-h-[40px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={actionLoading === `${deleteTarget.eventId}_delete`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-danger hover:bg-danger/90 text-white text-sm font-semibold transition-colors disabled:opacity-60 min-h-[40px]"
              >
                {actionLoading === `${deleteTarget.eventId}_delete` ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    Deactivating...
                  </>
                ) : (
                  'Deactivate Event'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
};

export default AdminDashboard;
