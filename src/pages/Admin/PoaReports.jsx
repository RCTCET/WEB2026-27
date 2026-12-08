import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FileText, ClipboardCheck, Plus, RefreshCw, Calendar } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import AdminShell from '../../Components/Admin/AdminShell';

const BACKEND_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
const AVENUES = [
  'Sports',
  'Shiksha',
  'Club Service',
  'Community Service',
  'Public Relations',
  'Digital Communication',
  'Social media relations',
  'Entrepreneurship Development',
  'Editorial Service',
  'Partners in Service',
  'Professional Development',
  'International Service',
  'Marketing',
  'Club Ambassador',
];

const PoaReports = () => {
  const { admin, getToken, hasPermission } = useAdminAuth();
  const canReadPoa = hasPermission('poa:read');
  const canWritePoa = hasPermission('poa:write');
  const canReadReports = hasPermission('reports:read');
  const canWriteReports = hasPermission('reports:write');

  const allowedAvenues =
    admin?.position !== 'PRESIDENT' && Array.isArray(admin?.assignedAvenues) && admin.assignedAvenues.length > 0
      ? AVENUES.filter((a) => admin.assignedAvenues.includes(a))
      : AVENUES;

  const [tab, setTab] = useState(canReadPoa || canWritePoa ? 'poa' : 'reports');
  const [avenueFilter, setAvenueFilter] = useState('ALL');
  const [poas, setPoas] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);
  const [error, setError] = useState(null);

  const [poaForm, setPoaForm] = useState({ eventName: '', avenue: AVENUES[0], targetDate: '', objectives: '', budgetEstimate: '' });
  const [repForm, setRepForm] = useState({ eventName: '', avenue: AVENUES[0], eventDate: '', attendanceCount: '', summary: '', highlights: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      const headers = { Authorization: `Bearer ${token}` };
      if (canReadPoa) {
        const r = await fetch(`${BACKEND_URL}/api/admin/poa`, { headers });
        if (r.ok) setPoas((await r.json()).items || []);
      }
      if (canReadReports) {
        const r = await fetch(`${BACKEND_URL}/api/admin/reports`, { headers });
        if (r.ok) setReports((await r.json()).items || []);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [getToken, canReadPoa, canReadReports]);

  useEffect(() => { loadData(); }, [loadData]);

  const submitPoa = async (e) => {
    e.preventDefault();
    setMsg(null); setError(null);
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/poa`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(poaForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit POA');
      setMsg('Plan of Action submitted.');
      setPoaForm({ eventName: '', avenue: AVENUES[0], targetDate: '', objectives: '', budgetEstimate: '' });
      loadData();
    } catch (e) { setError(e.message); }
  };

  const submitReport = async (e) => {
    e.preventDefault();
    setMsg(null); setError(null);
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(repForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit report');
      setMsg('Event Report submitted.');
      setRepForm({ eventName: '', avenue: AVENUES[0], eventDate: '', attendanceCount: '', summary: '', highlights: '' });
      loadData();
    } catch (e) { setError(e.message); }
  };

  return (
    <AdminShell
      title="POA & Event Reports"
      subtitle="Avenue-wise Plan of Action and post-event report submissions"
      headerActions={
        <button type="button" onClick={loadData} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-foreground/15 text-xs font-medium">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      }
    >
      <div className="inline-flex rounded-xl border border-foreground/15 p-1 bg-surface mb-6">
        {(canReadPoa || canWritePoa) && (
          <button type="button" onClick={() => setTab('poa')} className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${tab === 'poa' ? 'bg-primary text-white' : 'text-muted'}`}>
            <FileText size={14} /> Plan of Action
          </button>
        )}
        {(canReadReports || canWriteReports) && (
          <button type="button" onClick={() => setTab('reports')} className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${tab === 'reports' ? 'bg-primary text-white' : 'text-muted'}`}>
            <ClipboardCheck size={14} /> Event Reports
          </button>
        )}
        <Link to="/admin/calendar" className="px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 text-muted hover:text-foreground">
          <Calendar size={14} /> Calendars
        </Link>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-5">
        <button type="button" onClick={() => setAvenueFilter('ALL')} className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${avenueFilter === 'ALL' ? 'bg-primary/15 text-primary border-primary/40' : 'border-foreground/15 text-muted'}`}>
          All Avenues
        </button>
        {allowedAvenues.map((a) => (
          <button key={a} type="button" onClick={() => setAvenueFilter(a)} className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${avenueFilter === a ? 'bg-primary/15 text-primary border-primary/40' : 'border-foreground/15 text-muted'}`}>
            {a}
          </button>
        ))}
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-danger/10 border border-danger/25 text-danger text-xs">{error}</div>}
      {msg && <div className="mb-4 p-3 rounded-xl bg-success/10 border border-success/25 text-success text-xs">{msg}</div>}

      {tab === 'poa' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {canWritePoa && (
            <form onSubmit={submitPoa} className="lg:col-span-5 rounded-2xl border border-foreground/10 bg-surface p-5 space-y-3">
              <h3 className="text-sm font-bold flex items-center gap-1.5"><Plus size={15} /> Submit Plan of Action</h3>
              <input required maxLength={150} placeholder="Event Name" value={poaForm.eventName} onChange={(e) => setPoaForm({ ...poaForm, eventName: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
              <select value={poaForm.avenue} onChange={(e) => setPoaForm({ ...poaForm, avenue: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs">
                {AVENUES.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
              <input type="date" value={poaForm.targetDate} onChange={(e) => setPoaForm({ ...poaForm, targetDate: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
              <input placeholder="Estimated Budget (e.g. ₹2000)" value={poaForm.budgetEstimate} onChange={(e) => setPoaForm({ ...poaForm, budgetEstimate: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
              <textarea rows={3} placeholder="Objectives & Plan" value={poaForm.objectives} onChange={(e) => setPoaForm({ ...poaForm, objectives: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
              <button type="submit" className="w-full py-2 rounded-lg bg-primary text-white text-xs font-semibold">Submit POA</button>
            </form>
          )}
          <div className={`${canWritePoa ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-3`}>
            {!canReadPoa ? <p className="text-xs text-muted">No view permission for POAs.</p> : poas.filter((p) => allowedAvenues.includes(p.avenue) && (avenueFilter === 'ALL' || p.avenue === avenueFilter)).length === 0 ? <p className="text-xs text-muted">No POAs submitted yet.</p> : poas.filter((p) => allowedAvenues.includes(p.avenue) && (avenueFilter === 'ALL' || p.avenue === avenueFilter)).map((p) => (
              <div key={p.id} className="rounded-xl border border-foreground/10 bg-surface p-4">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold">{p.eventName}</h4>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">{p.avenue}</span>
                </div>
                <p className="text-xs text-muted mt-1">{p.objectives}</p>
                <p className="text-[11px] text-muted mt-2">Target: {p.targetDate || 'TBD'} • Budget: {p.budgetEstimate || 'N/A'}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {canWriteReports && (
            <form onSubmit={submitReport} className="lg:col-span-5 rounded-2xl border border-foreground/10 bg-surface p-5 space-y-3">
              <h3 className="text-sm font-bold flex items-center gap-1.5"><Plus size={15} /> Submit Event Report</h3>
              <input required maxLength={150} placeholder="Event Name" value={repForm.eventName} onChange={(e) => setRepForm({ ...repForm, eventName: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
              <select value={repForm.avenue} onChange={(e) => setRepForm({ ...repForm, avenue: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs">
                {AVENUES.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
              <input type="date" value={repForm.eventDate} onChange={(e) => setRepForm({ ...repForm, eventDate: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
              <input type="number" min="0" placeholder="Attendance Count" value={repForm.attendanceCount} onChange={(e) => setRepForm({ ...repForm, attendanceCount: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
              <textarea rows={3} placeholder="Event Summary" value={repForm.summary} onChange={(e) => setRepForm({ ...repForm, summary: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
              <textarea rows={2} placeholder="Key Highlights" value={repForm.highlights} onChange={(e) => setRepForm({ ...repForm, highlights: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
              <button type="submit" className="w-full py-2 rounded-lg bg-primary text-white text-xs font-semibold">Submit Report</button>
            </form>
          )}
          <div className={`${canWriteReports ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-3`}>
            {!canReadReports ? <p className="text-xs text-muted">No view permission for Reports.</p> : reports.filter((r) => allowedAvenues.includes(r.avenue) && (avenueFilter === 'ALL' || r.avenue === avenueFilter)).length === 0 ? <p className="text-xs text-muted">No reports submitted yet.</p> : reports.filter((r) => allowedAvenues.includes(r.avenue) && (avenueFilter === 'ALL' || r.avenue === avenueFilter)).map((r) => (
              <div key={r.id} className="rounded-xl border border-foreground/10 bg-surface p-4">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold">{r.eventName}</h4>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">{r.avenue}</span>
                </div>
                <p className="text-xs text-muted mt-1">{r.summary}</p>
                <p className="text-[11px] text-muted mt-2">Date: {r.eventDate || 'N/A'} • Attendance: {r.attendanceCount}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </AdminShell>
  );
};

export default PoaReports;
