import { useState, useEffect, useCallback } from 'react';
import { Activity, RefreshCw, Trash2, AlertTriangle, CheckCircle2, RotateCw } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import AdminShell from '../../Components/Admin/AdminShell';

const BACKEND_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
const CHATBOT_URL = import.meta.env.VITE_CHATBOT_API_URL || 'https://rotobot.onrender.com';

const TechDashboard = () => {
  const { getToken, hasPermission } = useAdminAuth();
  const canReadDiagnostics = hasPermission('system:diagnostics:read');
  const canManageCache = hasPermission('cache:manage');
  const canViewAudit = hasPermission('roles:manage');

  const [cacheStats, setCacheStats] = useState(null);
  const [failures, setFailures] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    if (!canReadDiagnostics) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      const headers = { Authorization: `Bearer ${token}` };
      const [cacheRes, syncRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/admin/cache/stats`, { headers }),
        fetch(`${BACKEND_URL}/api/admin/sync/failures`, { headers }),
      ]);
      if (cacheRes.ok) {
        setCacheStats(await cacheRes.json());
      }
      if (syncRes.ok) {
        const syncData = await syncRes.json();
        setFailures(Array.isArray(syncData.failures) ? syncData.failures : []);
      }
      if (canViewAudit) {
        const auditRes = await fetch(`${BACKEND_URL}/api/admin/security-audit`, { headers });
        if (auditRes.ok) {
          const auditData = await auditRes.json();
          setAuditLogs(Array.isArray(auditData.logs) ? auditData.logs : []);
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to load system diagnostics.');
    } finally {
      setLoading(false);
    }
  }, [getToken, canReadDiagnostics]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleClearCache = async () => {
    if (!window.confirm('Flush all in-memory backend cache?')) return;
    setBusy(true);
    setActionMsg(null);
    setError(null);
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/cache/clear`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to clear cache.');
      setActionMsg(data.message || 'Cache cleared.');
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRetrySync = async (id) => {
    setBusy(true);
    setActionMsg(null);
    setError(null);
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/sync/${id}/retry`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sync retry failed.');
      setActionMsg(`Retried sync ${id} successfully.`);
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDismissSync = async (id) => {
    if (!window.confirm('Dismiss this failed sync record?')) return;
    setBusy(true);
    setActionMsg(null);
    setError(null);
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/sync/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to dismiss sync record.');
      setActionMsg(`Dismissed ${id}.`);
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleClearAllSync = async () => {
    if (!window.confirm('Clear ALL failed sync records?')) return;
    setBusy(true);
    setActionMsg(null);
    setError(null);
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/sync`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to clear sync outbox.');
      setActionMsg(`Cleared ${data.cleared ?? 0} failed sync record(s).`);
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell
      title="System & Cache"
      subtitle="In-memory cache diagnostics and Google Sheets sync outbox"
      headerActions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setActionMsg(null);
              try {
                const res = await fetch(`${CHATBOT_URL}/`);
                setActionMsg(res.ok ? 'RotoBot is awake and online.' : `RotoBot responded (${res.status}).`);
              } catch {
                setActionMsg('RotoBot ping sent (waking up on Render).');
              } finally {
                setBusy(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-foreground/15 dark:border-white/15 text-xs font-medium text-foreground hover:bg-foreground/5 transition-colors disabled:opacity-50"
          >
            <Activity size={14} />
            Ping RotoBot
          </button>
          {canReadDiagnostics && (
            <button
              type="button"
              onClick={loadData}
              disabled={loading || busy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-foreground/15 dark:border-white/15 text-xs font-medium text-foreground hover:bg-foreground/5 transition-colors disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          )}
          {canManageCache && (
            <button
              type="button"
              onClick={handleClearCache}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              <Trash2 size={14} />
              Flush Cache
            </button>
          )}
        </div>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-danger/10 border border-danger/25 text-danger text-xs flex items-center gap-2">
          <AlertTriangle size={15} />
          <span>{error}</span>
        </div>
      )}
      {actionMsg && (
        <div className="mb-4 p-3 rounded-xl bg-success/10 border border-success/25 text-success text-xs flex items-center gap-2">
          <CheckCircle2 size={15} />
          <span>{actionMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-foreground/10 dark:border-white/10 bg-surface p-5">
          <div className="flex items-center gap-2 mb-4">
            <Activity size={17} className="text-primary" />
            <h2 className="text-sm font-bold text-foreground">In-Memory Cache</h2>
          </div>
          {!canReadDiagnostics ? (
            <p className="text-xs text-muted">
              You do not have <code className="font-mono">system:diagnostics:read</code> permission.
            </p>
          ) : loading ? (
            <p className="text-xs text-muted">Loading cache stats...</p>
          ) : cacheStats ? (
            <pre className="text-xs font-mono bg-background border border-foreground/10 dark:border-white/10 rounded-xl p-3 overflow-x-auto max-h-80 overflow-y-auto text-foreground">
              {JSON.stringify(cacheStats, null, 2)}
            </pre>
          ) : (
            <p className="text-xs text-muted">No cache stats available.</p>
          )}
        </div>

        <div className="rounded-2xl border border-foreground/10 dark:border-white/10 bg-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-foreground">Failed Sync Outbox ({failures.length})</h2>
            {canManageCache && failures.length > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={handleClearAllSync}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-danger/30 text-danger text-[11px] font-semibold hover:bg-danger/10 disabled:opacity-50"
              >
                <Trash2 size={12} />
                Clear All
              </button>
            )}
          </div>
          {!canReadDiagnostics ? (
            <p className="text-xs text-muted">
              You do not have <code className="font-mono">system:diagnostics:read</code> permission.
            </p>
          ) : loading ? (
            <p className="text-xs text-muted">Loading sync outbox...</p>
          ) : failures.length === 0 ? (
            <p className="text-xs text-muted">No failed sync records.</p>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {failures.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl border border-foreground/10 dark:border-white/10 bg-background flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">{item.type || item.id}</p>
                    <p className="text-[11px] text-muted truncate">{item.error || 'Sync failed'}</p>
                  </div>
                  {canManageCache && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRetrySync(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-primary/30 text-primary text-[11px] font-semibold hover:bg-primary/10 disabled:opacity-50"
                      >
                        <RotateCw size={12} />
                        Retry
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDismissSync(item.id)}
                        title="Dismiss"
                        className="inline-flex items-center p-1.5 rounded-lg border border-danger/30 text-danger hover:bg-danger/10 disabled:opacity-50"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {canViewAudit && (
        <div className="mt-6 rounded-2xl border border-foreground/10 dark:border-white/10 bg-surface p-5">
          <h2 className="text-sm font-bold text-foreground mb-3">Security Audit &amp; Honeypot Feed ({auditLogs.length})</h2>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-muted">No security events logged yet.</p>
          ) : (
            <div className="overflow-x-auto max-h-72 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-foreground/10 text-muted">
                  <tr>
                    <th className="py-2 pr-3">Time</th>
                    <th className="py-2 pr-3">Action</th>
                    <th className="py-2 pr-3">Resource</th>
                    <th className="py-2">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-foreground/5">
                  {auditLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-1.5 pr-3 text-muted whitespace-nowrap">{l.timestamp ? new Date(l.timestamp).toLocaleString() : '-'}</td>
                      <td className="py-1.5 pr-3 font-mono font-semibold">{l.action}</td>
                      <td className="py-1.5 pr-3 text-muted">{l.resource}</td>
                      <td className="py-1.5">{l.outcome}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
};

export default TechDashboard;
