import { useState, useEffect, useCallback } from 'react';
import { Wallet, Plus } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import AdminShell from '../../Components/Admin/AdminShell';

const BACKEND_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const BudgetTracker = () => {
  const { getToken, hasPermission } = useAdminAuth();
  const canRead = hasPermission('finance:read');
  const canWrite = hasPermission('finance:write');

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ eventName: '', type: 'EXPENSE', amount: '', description: '', receiptUrl: '' });
  const [error, setError] = useState(null);

  const loadBudget = useCallback(async () => {
    if (!canRead) { setLoading(false); return; }
    setLoading(true);
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/budget`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setItems((await res.json()).items || []);
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  }, [getToken, canRead]);

  useEffect(() => { loadBudget(); }, [loadBudget]);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/budget`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save entry');
      setForm({ eventName: '', type: 'EXPENSE', amount: '', description: '', receiptUrl: '' });
      loadBudget();
    } catch (e) { setError(e.message); }
  };

  return (
    <AdminShell title="Event Budget Tracker" subtitle="Per-event income & expense ledger">
      {error && <div className="mb-4 p-3 rounded-xl bg-danger/10 border border-danger/25 text-danger text-xs">{error}</div>}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {canWrite && (
          <form onSubmit={handleAdd} className="lg:col-span-4 rounded-2xl border border-foreground/10 bg-surface p-5 space-y-3">
            <h3 className="text-sm font-bold flex items-center gap-1.5"><Plus size={15} /> Log Entry</h3>
            <input required maxLength={150} placeholder="Event Name" value={form.eventName} onChange={(e) => setForm({ ...form, eventName: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs">
              <option value="EXPENSE">Expense</option>
              <option value="INCOME">Income</option>
            </select>
            <input required type="number" min="0" placeholder="Amount (₹)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
            <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
            <input type="url" placeholder="Receipt URL (optional)" value={form.receiptUrl} onChange={(e) => setForm({ ...form, receiptUrl: e.target.value })} className="w-full bg-background border border-foreground/15 rounded-lg px-3 py-2 text-xs" />
            <button type="submit" className="w-full py-2 rounded-lg bg-primary text-white text-xs font-semibold">Save Entry</button>
          </form>
        )}
        <div className={`${canWrite ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-2.5`}>
          {loading ? <p className="text-xs text-muted">Loading...</p> : items.length === 0 ? <p className="text-xs text-muted">No budget entries yet.</p> : items.map((item) => (
            <div key={item.id} className="rounded-xl border border-foreground/10 bg-surface p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Wallet size={16} className={item.type === 'INCOME' ? 'text-success' : 'text-danger'} />
                <div>
                  <p className="text-sm font-bold">{item.eventName}</p>
                  <p className="text-xs text-muted">{item.description || item.type}</p>
                </div>
              </div>
              <div className="text-right">
                <p className={`text-sm font-bold ${item.type === 'INCOME' ? 'text-success' : 'text-danger'}`}>
                  {item.type === 'INCOME' ? '+' : '-'}₹{item.amount}
                </p>
                {item.receiptUrl && <a href={item.receiptUrl} target="_blank" rel="noreferrer" className="text-[11px] text-primary underline">Receipt</a>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
};

export default BudgetTracker;
