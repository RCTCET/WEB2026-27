import { useState, useEffect, useCallback } from 'react';
import { Calendar as CalIcon, Plus, Trash2 } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import AdminShell from '../../Components/Admin/AdminShell';

const BACKEND_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const CalendarPage = () => {
  const { getToken, hasPermission } = useAdminAuth();
  const canReadCore = hasPermission('calendar:core:read');
  const canWriteCore = hasPermission('calendar:core:write');
  const canReadBod = hasPermission('calendar:bod:read');
  const canWriteBod = hasPermission('calendar:bod:write');

  const [scope, setScope] = useState(canReadCore || canWriteCore ? 'core' : 'bod');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ title: '', date: '', avenue: '', notes: '' });
  const [error, setError] = useState(null);

  const canRead = scope === 'core' ? canReadCore : canReadBod;
  const canWrite = scope === 'core' ? canWriteCore : canWriteBod;

  const loadItems = useCallback(async () => {
    if (!canRead) { setItems([]); setLoading(false); return; }
    setLoading(true); setError(null);
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/calendar?scope=${scope}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setItems((await res.json()).items || []);
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  }, [getToken, scope, canRead]);

  useEffect(() => { loadItems(); }, [loadItems]);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/calendar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ scope, ...form }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add event');
      setForm({ title: '', date: '', avenue: '', notes: '' });
      loadItems();
    } catch (e) { setError(e.message); }
  };

  const handleDelete = async (id) => {
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/calendar/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) loadItems();
    } catch (e) { setError(e.message); }
  };

  return (
    <AdminShell title="Club Calendars" subtitle="Core team schedule and BOD event calendar">
      <div className="inline-flex rounded-xl border border-foreground/15 p-1 bg-surface mb-6">
        {(canReadCore || canWriteCore) && (
          <button type="button" onClick={() => setScope('core')} className={`px-4 py-1.5 rounded-lg text-xs font-semibold ${scope === 'core' ? 'bg-primary text-white' : 'text-muted'}`}>
            Core Calendar
          </button>
        )}
        {(canReadBod || canWriteBod) && (
          <button type="button" onClick={() => setScope('bod')} className={`px-4 py-1.5 rounded-lg text-xs font-semibold ${scope === 'bod' ? 'bg-primary text-white' : 'text-muted'}`}>
            BOD Event Calendar
          </button>
        )}
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-danger/10 border border-danger/25 text-danger text-xs">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {canWrite && (
          <form onSubmit={handleAdd} className="lg:col-span-4 rounded-2xl border border-foreground/10 bg-surface p-5 space-y-3">
            <h3 className="text-sm font-bold flex items-center gap-1.5"><Plus size={15} /> Add to {scope === 'core' ? 'Core' : 'BOD'} Calendar</h3>
            <input required placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
            <input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
            <input placeholder="Avenue (optional)" value={form.avenue} onChange={(e) => setForm({ ...form, avenue: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
            <textarea rows={2} placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
            <button type="submit" className="w-full py-2 rounded-lg bg-primary text-white text-xs font-semibold">Add Entry</button>
          </form>
        )}
        <div className={`${canWrite ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-2.5`}>
          {!canRead ? <p className="text-xs text-muted">You do not have view permission for this calendar.</p> : loading ? <p className="text-xs text-muted">Loading...</p> : items.length === 0 ? <p className="text-xs text-muted">No entries yet.</p> : items.map((item) => (
            <div key={item.id} className="rounded-xl border border-foreground/10 bg-surface p-4 flex items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <CalIcon size={16} className="text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-bold">{item.title}</p>
                  <p className="text-xs text-muted">{item.date}{item.avenue ? ` • ${item.avenue}` : ''}</p>
                  {item.notes && <p className="text-xs text-muted mt-1">{item.notes}</p>}
                </div>
              </div>
              {canWrite && (
                <button type="button" onClick={() => handleDelete(item.id)} className="p-1.5 rounded-lg border border-danger/30 text-danger hover:bg-danger/10">
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
};

export default CalendarPage;
