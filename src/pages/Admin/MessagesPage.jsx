import { useState, useEffect, useCallback } from 'react';
import { Mail, RefreshCw } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import AdminShell from '../../Components/Admin/AdminShell';

const BACKEND_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const MessagesPage = () => {
  const { getToken } = useAdminAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/contacts`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load messages');
      setMessages(Array.isArray(data) ? data : data.items || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  return (
    <AdminShell
      title="Contact Messages"
      subtitle="Submissions from the public Contact Us form"
      headerActions={
        <button
          type="button"
          onClick={loadMessages}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-foreground/15 text-xs font-medium"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-danger/10 border border-danger/25 text-danger text-xs">
          {error}
        </div>
      )}
      {loading ? (
        <p className="text-xs text-muted">Loading messages...</p>
      ) : messages.length === 0 ? (
        <p className="text-xs text-muted">No messages yet.</p>
      ) : (
        <div className="space-y-3">
          {messages.map((m, i) => (
            <div
              key={m.id || i}
              className="rounded-xl border border-foreground/10 bg-surface p-4 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Mail size={15} className="text-primary shrink-0" />
                  <span className="text-sm font-bold">{m.name || 'Anonymous'}</span>
                  {m.email && <span className="text-xs text-muted">({m.email})</span>}
                </div>
                {m.createdAt && (
                  <span className="text-[11px] text-muted">
                    {new Date(m.createdAt).toLocaleString()}
                  </span>
                )}
              </div>
              {m.subject && <p className="text-xs font-semibold text-foreground">{m.subject}</p>}
              <p className="text-xs text-muted whitespace-pre-wrap">{m.message || m.body || ''}</p>
            </div>
          ))}
        </div>
      )}
    </AdminShell>
  );
};

export default MessagesPage;
