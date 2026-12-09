import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAdminAuth } from "../../context/AdminAuthContext";
import { RefreshCw, ShieldCheck, Server, Database, AlertTriangle, ArrowUpRight } from "lucide-react";

const ADMIN_MODULES = [
  { title: "Club Dashboard", desc: "Overview & club data", to: "/admin/dashboard" },
  { title: "Events", desc: "Create & manage events", to: "/admin/events/create" },
  { title: "Attendance", desc: "Attendance tracking & records", to: "/admin/attendance" },
  { title: "SaaFine", desc: "Fines & finance administration", to: "/admin/saafine" },
  { title: "HRD", desc: "HRD & member records", to: "/admin/hrd" },
  { title: "Role Manager", desc: "Club positions & roles", to: "/admin/roles" },
];

const API_BASE = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "http://localhost:5000";
const GOOGLE_RECOVERY_CLIENT_ID = import.meta.env.VITE_GOOGLE_RECOVERY_CLIENT_ID || "";
const RECOVERY_TOKEN_KEY = "technical_recovery_token";

export default function TechnicalDashboard() {
  const { admin, getToken } = useAdminAuth();
  const [recoveryToken, setRecoveryToken] = useState(() => sessionStorage.getItem(RECOVERY_TOKEN_KEY) || "");
  const [dashboardData, setDashboardData] = useState(null);
  const [auditData, setAuditData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retryingId, setRetryingId] = useState(null);
  const [error, setError] = useState("");

  const hasFirebaseTechAccess = Array.isArray(admin?.roles) && admin.roles.includes("TECHNICAL_CUSTODIAN");
  const isAuthorized = hasFirebaseTechAccess || Boolean(recoveryToken);

  const fetchTechnicalData = useCallback(async () => {
    if (!isAuthorized) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const token = hasFirebaseTechAccess ? await getToken() : recoveryToken;
      if (!token) return;
      const headers = { Authorization: `Bearer ${token}` };
      const [dashRes, auditRes] = await Promise.all([
        fetch(`${API_BASE}/api/technical/dashboard`, { headers }),
        fetch(`${API_BASE}/api/technical/audit`, { headers }),
      ]);
      if (dashRes.status === 401 && recoveryToken) {
        sessionStorage.removeItem(RECOVERY_TOKEN_KEY);
        setRecoveryToken("");
        throw new Error("Recovery session expired. Please sign in again.");
      }
      if (!dashRes.ok) {
        throw new Error(`Dashboard request failed (${dashRes.status})`);
      }
      const dashJson = await dashRes.json();
      setDashboardData(dashJson);
      if (auditRes.ok) {
        setAuditData(await auditRes.json());
      }
    } catch (err) {
      setError(err.message || "Failed to load technical dashboard.");
    } finally {
      setLoading(false);
    }
  }, [isAuthorized, hasFirebaseTechAccess, getToken, recoveryToken]);

  useEffect(() => {
    fetchTechnicalData();
  }, [fetchTechnicalData]);

  useEffect(() => {
    if (isAuthorized || !GOOGLE_RECOVERY_CLIENT_ID) return;
    const renderButton = () => {
      if (!window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_RECOVERY_CLIENT_ID,
        callback: async (response) => {
          setError("");
          try {
            const res = await fetch(`${API_BASE}/api/technical/recovery/google`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ idToken: response.credential }),
            });
            const body = await res.json().catch(() => ({}));
            if (!res.ok) {
              throw new Error(body.error || `Recovery sign-in failed (${res.status})`);
            }
            sessionStorage.setItem(RECOVERY_TOKEN_KEY, body.token);
            setRecoveryToken(body.token);
          } catch (err) {
            setError(err.message || "Google recovery sign-in failed.");
          }
        },
      });
      const container = document.getElementById("google-recovery-btn");
      if (container) {
        container.innerHTML = "";
        window.google.accounts.id.renderButton(container, { theme: "filled_black", size: "large" });
      }
    };

    if (window.google?.accounts?.id) {
      renderButton();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = renderButton;
    document.head.appendChild(script);
  }, [isAuthorized]);

  const handleRetrySync = async (outboxId) => {
    setRetryingId(outboxId);
    try {
      const token = hasFirebaseTechAccess ? await getToken() : recoveryToken;
      if (!token) return;
      const res = await fetch(`${API_BASE}/api/admin/sync/${encodeURIComponent(outboxId)}/retry`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Retry failed (${res.status})`);
      }
      await fetchTechnicalData();
    } catch (err) {
      setError(err.message || "Sync retry failed.");
    } finally {
      setRetryingId(null);
    }
  };

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4 text-center">
          <h1 className="text-xl font-bold text-white">Technical Access</h1>
          <p className="text-sm text-slate-400">
            Sign in with your authorized Google recovery account.
          </p>
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
              {error}
            </div>
          )}
          <div id="google-recovery-btn" className="flex justify-center pt-2" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 sm:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Technical Administration Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              System health, cache diagnostics, sync outbox, and security audit visibility.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchTechnicalData}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-500 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        )}

        {dashboardData && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <div className="flex items-center gap-2 text-purple-300 text-sm font-medium">
                <Server className="h-4 w-4" />
                Application Health
              </div>
              <p className="mt-2 text-2xl font-semibold text-white">
                {dashboardData.health?.status || "UNKNOWN"}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Uptime: {dashboardData.health?.uptimeSeconds ?? 0}s • Version {dashboardData.system?.version}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <div className="flex items-center gap-2 text-purple-300 text-sm font-medium">
                <Database className="h-4 w-4" />
                Cache Diagnostics
              </div>
              <p className="mt-2 text-2xl font-semibold text-white">
                {dashboardData.cache?.size ?? dashboardData.cache?.keys?.length ?? 0} entries
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Node {dashboardData.system?.nodeVersion} ({dashboardData.system?.environment})
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <div className="flex items-center gap-2 text-purple-300 text-sm font-medium">
                <AlertTriangle className="h-4 w-4" />
                Sync Failures
              </div>
              <p className="mt-2 text-2xl font-semibold text-white">
                {dashboardData.sync?.failedCount ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Pending reconciliation in sync_outbox
              </p>
            </div>
          </div>
        )}

        {dashboardData && (
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <h2 className="text-base font-semibold text-white mb-3">Authorized Admin Modules</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ADMIN_MODULES.map((mod) => (
                <Link
                  key={mod.to}
                  to={mod.to}
                  className="group flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-3 transition-colors hover:border-purple-500/40 hover:bg-purple-500/10"
                >
                  <div>
                    <p className="text-sm font-medium text-white group-hover:text-purple-200">{mod.title}</p>
                    <p className="text-xs text-slate-400">{mod.desc}</p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-purple-300" />
                </Link>
              ))}
            </div>
          </div>
        )}

        {dashboardData?.sync?.failures?.length > 0 && (
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <h2 className="text-base font-semibold text-white mb-3">Failed Sync Operations</h2>
            <div className="space-y-2">
              {dashboardData.sync.failures.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-200">{item.operation || item.id}</p>
                    <p className="text-xs text-slate-400">{item.lastError || "Sync failed"}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRetrySync(item.id)}
                    disabled={retryingId === item.id}
                    className="rounded-md bg-purple-600/80 px-3 py-1.5 text-xs font-medium text-white hover:bg-purple-500 disabled:opacity-50"
                  >
                    {retryingId === item.id ? "Retrying..." : "Retry"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {dashboardData?.securityPosture && (
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center gap-2 text-base font-semibold text-white mb-3">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              NIST CSF &amp; OWASP Top 10 Security Posture
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">NIST CSF</p>
                {Object.entries(dashboardData.securityPosture.nistCsf || {}).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2 border-b border-slate-800/70 py-1">
                    <span className="uppercase font-semibold text-purple-300">{k}</span>
                    <span className="text-slate-300 text-right">{v}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">OWASP Top 10</p>
                {Object.entries(dashboardData.securityPosture.owaspTop10 || {}).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2 border-b border-slate-800/70 py-1">
                    <span className="font-mono text-slate-300">{k}</span>
                    <span className="font-semibold text-emerald-400">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {auditData && (
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center gap-2 text-base font-semibold text-white mb-3">
              <ShieldCheck className="h-4 w-4 text-purple-300" />
              Recent Security Audit Logs
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="border-b border-slate-800 text-slate-400 uppercase">
                  <tr>
                    <th className="py-2 pr-4">Timestamp</th>
                    <th className="py-2 pr-4">Actor UID</th>
                    <th className="py-2 pr-4">Action</th>
                    <th className="py-2 pr-4">Resource</th>
                    <th className="py-2">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {(auditData.auditLogs || []).slice(0, 15).map((log) => (
                    <tr key={log.id}>
                      <td className="py-2 pr-4 font-mono">{log.timestamp}</td>
                      <td className="py-2 pr-4 font-mono">{log.actorUid}</td>
                      <td className="py-2 pr-4">{log.action}</td>
                      <td className="py-2 pr-4">{log.resource}</td>
                      <td className="py-2 text-emerald-400">{log.outcome}</td>
                    </tr>
                  ))}
                  {(!auditData.auditLogs || auditData.auditLogs.length === 0) && (
                    <tr>
                      <td colSpan={5} className="py-4 text-center text-slate-500">
                        No security audit records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
