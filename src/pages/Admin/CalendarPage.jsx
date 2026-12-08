import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Calendar as CalIcon, Plus, Trash2, ChevronLeft, ChevronRight, ArrowLeft } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import AdminShell from '../../Components/Admin/AdminShell';

const BACKEND_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const CalendarPage = () => {
  const { getToken, hasPermission } = useAdminAuth();
  const canReadCore = hasPermission('calendar:core:read');
  const canWriteCore = hasPermission('calendar:core:write');
  const canReadBod = hasPermission('calendar:bod:read');
  const canWriteBod = hasPermission('calendar:bod:write');

  const [scope, setScope] = useState(canReadCore || canWriteCore ? 'core' : 'bod');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [form, setForm] = useState({ title: '', date: new Date().toISOString().slice(0, 10), avenue: '', notes: '' });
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
      setForm({ title: '', date: selectedDate, avenue: '', notes: '' });
      loadItems();
    } catch (e) { setError(e.message); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this calendar entry?')) return;
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/calendar/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) loadItems();
    } catch (e) { setError(e.message); }
  };

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, iso });
  }

  const eventDates = new Set(items.map((i) => i.date));
  const selectedItems = items.filter((i) => i.date === selectedDate);

  return (
    <AdminShell
      title="Club Calendars"
      subtitle="Core team schedule and BOD event calendar"
      headerActions={
        <Link
          to="/admin/poa-reports"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-foreground/15 text-xs font-semibold hover:bg-foreground/5"
        >
          <ArrowLeft size={14} /> Back to BOD Hub
        </Link>
      }
    >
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
        <div className="lg:col-span-5 rounded-2xl border border-foreground/10 bg-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold">{MONTHS[month]} {year}</h3>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setCurrentMonth(new Date(year, month - 1, 1))} className="p-1.5 rounded-lg border border-foreground/15 hover:bg-foreground/5"><ChevronLeft size={14} /></button>
              <button type="button" onClick={() => setCurrentMonth(new Date(year, month + 1, 1))} className="p-1.5 rounded-lg border border-foreground/15 hover:bg-foreground/5"><ChevronRight size={14} /></button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-muted mb-2">
            {DAYS.map((d) => <div key={d}>{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {cells.map((c, idx) =>
              c ? (
                <button
                  key={c.iso}
                  type="button"
                  onClick={() => {
                    setSelectedDate(c.iso);
                    setForm((f) => ({ ...f, date: c.iso }));
                  }}
                  className={`relative h-9 rounded-lg text-xs font-semibold transition-colors ${
                    selectedDate === c.iso
                      ? 'bg-primary text-white'
                      : 'hover:bg-foreground/5 text-foreground'
                  }`}
                >
                  {c.day}
                  {eventDates.has(c.iso) && (
                    <span className={`absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full ${selectedDate === c.iso ? 'bg-white' : 'bg-primary'}`} />
                  )}
                </button>
              ) : (
                <div key={`empty-${idx}`} />
              )
            )}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {canWrite && (
            <form onSubmit={handleAdd} className="rounded-2xl border border-foreground/10 bg-surface p-5 space-y-3">
              <h3 className="text-sm font-bold flex items-center gap-1.5"><Plus size={15} /> Add to {scope === 'core' ? 'Core' : 'BOD'} Calendar ({selectedDate})</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input required maxLength={150} placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
                <input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
              </div>
              <input placeholder="Avenue (optional)" value={form.avenue} onChange={(e) => setForm({ ...form, avenue: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
              <textarea rows={2} placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
              <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-white text-xs font-semibold">Add Entry</button>
            </form>
          )}

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-muted">Events on {selectedDate} ({selectedItems.length})</p>
            {!canRead ? <p className="text-xs text-muted">No view permission.</p> : loading ? <p className="text-xs text-muted">Loading...</p> : selectedItems.length === 0 ? <p className="text-xs text-muted">No events on this date.</p> : selectedItems.map((item) => (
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
      </div>
    </AdminShell>
  );
};

export default CalendarPage;
