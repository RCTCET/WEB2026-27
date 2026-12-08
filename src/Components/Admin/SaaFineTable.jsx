import { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { useAdminAuth } from '../../context/AdminAuthContext';
import AdminShell from './AdminShell';
import SEO from '../SEO';
import { Plus, X, Search, CheckCircle, RefreshCw, Trash2 } from 'lucide-react';

export default function SaaFineTable() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [members, setMembers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [isNonMember, setIsNonMember] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    mail: '',
    reason: '',
    baseAmount: 50,
    surcharge: 25,
    paymentDeadline: '',
  });

  const [adding, setAdding] = useState(false);
  const { getToken, hasPermission } = useAdminAuth();
  const canWriteFines = hasPermission('saa:fines:write');

  const fetchMembers = useCallback(async () => {
    try {
      const token = await getToken();
      if (!token) return;
      const res = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL}/api/attendance/members`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (res.data.status === 'success') {
        setMembers([...res.data.homeMembers, ...res.data.ambassadorials]);
      }
    } catch (error) {
      console.error('Error fetching members:', error);
    }
  }, [getToken]);

  const fetchSaaFine = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getToken();
      const res = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL}/getSaaFine`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setData(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error('Error fetching SaaFine:', error);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    fetchSaaFine();
    fetchMembers();

    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    setFormData((prev) => ({
      ...prev,
      paymentDeadline: nextWeek.toISOString().split('T')[0],
    }));
  }, [fetchSaaFine, fetchMembers]);

  const handleMemberSelect = (member) => {
    setFormData({
      ...formData,
      name: member.name,
      mail: member.email,
    });
    setSearchTerm(member.name);
    setShowDropdown(false);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setAdding(true);
    try {
      const token = await getToken();
      const newRecord = {
        ...formData,
        id: Date.now().toString(),
        date: new Date().toISOString().split('T')[0],
        status: 'UNPAID',
      };

      await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/addSaaFine`,
        newRecord,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setShowModal(false);
      setSearchTerm('');
      setIsNonMember(false);
      setFormData({
        name: '',
        mail: '',
        reason: '',
        baseAmount: 50,
        surcharge: 25,
        paymentDeadline: new Date(new Date().setDate(new Date().getDate() + 7))
          .toISOString()
          .split('T')[0],
      });
      fetchSaaFine();
      alert('Fine added and email notification sent!');
    } catch (error) {
      console.error('Error adding SaaFine:', error);
      alert('Failed to add record.');
    } finally {
      setAdding(false);
    }
  };

  const calculateTotal = (row) => {
    if (row.status === 'PAID') {
      return Number(row.totalPaid) || Number(row.baseAmount) || 0;
    }

    const base = Number(row.baseAmount) || 50;
    const surcharge = Number(row.surcharge) || 25;

    if (!row.paymentDeadline) return base;

    const deadline = new Date(row.paymentDeadline);
    const now = new Date();

    deadline.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);

    if (now <= deadline) return base;

    const diffTime = Math.abs(now - deadline);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const weeksLate = Math.ceil(diffDays / 7);

    return base + weeksLate * surcharge;
  };

  const handleMarkPaid = async (row) => {
    if (
      !confirm(
        `Are you sure you want to mark this as paid? This will send a receipt email to ${row.name}.`
      )
    ) {
      return;
    }

    try {
      const token = await getToken();
      const totalPaid = calculateTotal(row);

      await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/admin/saafine/${row.id}/pay`,
        {
          totalPaid,
          mail: row.mail,
          name: row.name,
          reason: row.reason,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      fetchSaaFine();
      alert('Marked as Paid! Receipt sent to member.');
    } catch (error) {
      console.error('Error marking as paid:', error);
      alert('Failed to mark as paid.');
    }
  };

  const filteredMembers = members.filter((m) =>
    m.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const unpaidCount = data.filter((r) => r.status !== 'PAID').length;

  return (
    <AdminShell
      title="SAA Fine Ledger"
      subtitle="Issue club fines, calculate late surcharges, and mark settlements."
      meta={
        !loading && (
          <p className="text-xs sm:text-sm text-muted tabular-nums">
            <strong className="font-semibold text-foreground">{data.length}</strong> records ·{' '}
            <strong className="font-semibold text-danger">{unpaidCount}</strong> unpaid
          </p>
        )
      }
      headerActions={
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={fetchSaaFine}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-foreground/15 dark:border-white/15 bg-card hover:bg-foreground/[0.04] text-foreground text-xs sm:text-sm font-medium transition-colors disabled:opacity-50 min-h-[40px]"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-lg transition-colors text-xs sm:text-sm font-semibold min-h-[40px]"
          >
            <Plus size={16} /> Add Fine
          </button>
        </div>
      }
    >
      <SEO title="SAA Fine Ledger" description="Rotaract TCET SAA Fine Ledger" />

      <section className="bg-card border border-foreground/10 dark:border-white/10 rounded-xl overflow-hidden">
        {loading ? (
          <div className="divide-y divide-foreground/[0.07] dark:divide-white/[0.07]">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="px-5 py-4 flex justify-between animate-pulse">
                <div className="space-y-2 w-1/2">
                  <div className="h-4 bg-foreground/10 rounded w-3/4" />
                  <div className="h-3 bg-foreground/10 rounded w-1/2" />
                </div>
                <div className="h-6 w-20 bg-foreground/10 rounded" />
              </div>
            ))}
          </div>
        ) : data.length === 0 ? (
          <div className="py-14 px-6 text-center text-sm text-muted">
            No SAA fine records found.
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-foreground/10 dark:border-white/10 bg-foreground/[0.02] dark:bg-white/[0.02] text-xs text-muted">
                    <th className="px-5 py-3 font-semibold">Member</th>
                    <th className="px-4 py-3 font-semibold">Reason</th>
                    <th className="px-4 py-3 font-semibold">Base / Surcharge</th>
                    <th className="px-4 py-3 font-semibold">Deadline</th>
                    <th className="px-4 py-3 font-semibold">Accrued Fine</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-foreground/[0.07] dark:divide-white/[0.07]">
                  {data.map((row) => {
                    const total = calculateTotal(row);
                    const isLate =
                      row.status === 'UNPAID' &&
                      new Date() > new Date(row.paymentDeadline);

                    return (
                      <tr
                        key={row.id}
                        className="hover:bg-foreground/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="px-5 py-3.5">
                          <div className="text-sm font-semibold text-foreground">
                            {row.name}
                          </div>
                          <div className="text-xs text-muted">{row.mail}</div>
                          <div className="font-mono text-[10px] text-muted/75 mt-0.5">
                            {row.id}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-sm text-foreground/85">
                          {row.reason}
                        </td>
                        <td className="px-4 py-3.5 text-sm tabular-nums">
                          <span className="font-semibold">₹{row.baseAmount || 50}</span>
                          <div className="text-xs text-muted">
                            +₹{row.surcharge || 25}/wk
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-sm tabular-nums">
                          <span className={isLate ? 'text-danger font-semibold' : 'text-foreground/85'}>
                            {row.paymentDeadline
                              ? new Date(row.paymentDeadline).toLocaleDateString('en-GB')
                              : 'N/A'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 tabular-nums">
                          <div className="text-primary font-bold text-base">
                            ₹{total}
                          </div>
                          {isLate && (
                            <div className="text-[11px] text-danger font-medium">
                              Late penalty added
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              row.status === 'PAID'
                                ? 'bg-success/15 text-success'
                                : 'bg-danger/15 text-danger'
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2 justify-end">
                            {row.status === 'UNPAID' ? (
                              canWriteFines ? (
                                <button
                                  type="button"
                                  onClick={() => handleMarkPaid(row)}
                                  className="inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                                >
                                  <CheckCircle size={13} /> Mark Paid
                                </button>
                              ) : (
                                <span className="text-xs font-medium text-muted">Unpaid</span>
                              )
                            ) : (
                              <span className="text-xs font-medium text-muted">
                                Settled
                              </span>
                            )}
                            {canWriteFines && (
                              <button
                                type="button"
                                title="Delete Fine"
                                onClick={async () => {
                                  if (!window.confirm('Delete this fine record?')) return;
                                  try {
                                    const token = await getToken();
                                    await axios.delete(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/admin/saafine/${row.id}`, {
                                      headers: { Authorization: `Bearer ${token}` },
                                    });
                                    fetchFines();
                                  } catch (e) {
                                    console.error(e);
                                  }
                                }}
                                className="p-1.5 rounded-lg border border-danger/30 text-danger hover:bg-danger/10 transition-colors"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-foreground/10 dark:divide-white/10">
              {data.map((row) => {
                const total = calculateTotal(row);
                const isLate =
                  row.status === 'UNPAID' &&
                  new Date() > new Date(row.paymentDeadline);

                return (
                  <div key={row.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {row.name}
                        </p>
                        <p className="text-xs text-muted truncate">{row.reason}</p>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <p className="text-base font-bold text-primary">₹{total}</p>
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            row.status === 'PAID'
                              ? 'bg-success/15 text-success'
                              : 'bg-danger/15 text-danger'
                          }`}
                        >
                          {row.status}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-muted tabular-nums">
                      <span>
                        Due:{' '}
                        <strong className={isLate ? 'text-danger' : 'text-foreground/80'}>
                          {row.paymentDeadline
                            ? new Date(row.paymentDeadline).toLocaleDateString('en-GB')
                            : 'N/A'}
                        </strong>
                      </span>
                      <span>Base ₹{row.baseAmount || 50} (+₹{row.surcharge || 25}/wk)</span>
                    </div>

                    {row.status === 'UNPAID' && (
                      <button
                        type="button"
                        onClick={() => handleMarkPaid(row)}
                        className="w-full inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-hover text-white py-2.5 rounded-lg text-xs font-semibold min-h-[42px]"
                      >
                        <CheckCircle size={14} /> Mark as Paid
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-fine-title"
          className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-card p-6 rounded-xl w-full max-w-md shadow-2xl border border-foreground/15 dark:border-white/15 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              aria-label="Close dialog"
              className="absolute top-4 right-4 p-2 hover:bg-foreground/5 rounded-lg text-muted hover:text-foreground transition-colors"
            >
              <X size={18} />
            </button>
            <h3 id="add-fine-title" className="text-lg font-bold text-foreground mb-5">
              Add New Fine
            </h3>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="nonMemberToggle"
                  checked={isNonMember}
                  onChange={(e) => {
                    setIsNonMember(e.target.checked);
                    setSearchTerm('');
                    setFormData({ ...formData, name: '', mail: '' });
                  }}
                  className="accent-primary w-4 h-4"
                />
                <label
                  htmlFor="nonMemberToggle"
                  className="text-xs font-semibold text-foreground/80 cursor-pointer"
                >
                  Non-Member / Manual Entry
                </label>
              </div>

              {!isNonMember ? (
                <div className="relative">
                  <label className="block text-xs font-semibold text-muted mb-1.5">
                    Search Member
                  </label>
                  <div className="relative">
                    <Search
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                      size={16}
                    />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => {
                        setSearchTerm(e.target.value);
                        setShowDropdown(true);
                      }}
                      onFocus={() => setShowDropdown(true)}
                      className="w-full bg-background border border-foreground/15 dark:border-white/15 rounded-lg pl-9 pr-4 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary min-h-[42px]"
                      placeholder="Type member name..."
                    />
                  </div>
                  {showDropdown && searchTerm && (
                    <ul className="absolute z-10 w-full mt-1 bg-card border border-foreground/15 dark:border-white/15 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                      {filteredMembers.length > 0 ? (
                        filteredMembers.map((m, idx) => (
                          <li
                            key={idx}
                            onClick={() => handleMemberSelect(m)}
                            className="px-3.5 py-2.5 hover:bg-primary/10 cursor-pointer text-sm border-b border-foreground/[0.06] dark:border-white/[0.06] last:border-0"
                          >
                            <div className="font-semibold text-foreground">{m.name}</div>
                            <div className="text-xs text-muted">{m.email}</div>
                          </li>
                        ))
                      ) : (
                        <li className="px-3.5 py-2.5 text-xs text-muted">
                          No member found
                        </li>
                      )}
                    </ul>
                  )}
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-muted mb-1.5">
                      Name
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className="w-full bg-background border border-foreground/15 dark:border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary min-h-[42px]"
                      placeholder="e.g. John Doe"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-muted mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.mail}
                      onChange={(e) =>
                        setFormData({ ...formData, mail: e.target.value })
                      }
                      className="w-full bg-background border border-foreground/15 dark:border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary min-h-[42px]"
                      placeholder="john@example.com"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-muted mb-1.5">
                  Reason for Fine
                </label>
                <input
                  type="text"
                  required
                  value={formData.reason}
                  onChange={(e) =>
                    setFormData({ ...formData, reason: e.target.value })
                  }
                  className="w-full bg-background border border-foreground/15 dark:border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary min-h-[42px]"
                  placeholder="e.g. Late to GBM, Absent, etc."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1.5">
                    Fine Amount (₹)
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.baseAmount}
                    onChange={(e) =>
                      setFormData({ ...formData, baseAmount: e.target.value })
                    }
                    className="w-full bg-background border border-foreground/15 dark:border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary min-h-[42px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1.5">
                    Weekly Surcharge (₹)
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.surcharge}
                    onChange={(e) =>
                      setFormData({ ...formData, surcharge: e.target.value })
                    }
                    className="w-full bg-background border border-foreground/15 dark:border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary min-h-[42px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted mb-1.5">
                  Payment Deadline
                </label>
                <input
                  type="date"
                  required
                  value={formData.paymentDeadline}
                  onChange={(e) =>
                    setFormData({ ...formData, paymentDeadline: e.target.value })
                  }
                  className="w-full bg-background border border-foreground/15 dark:border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary min-h-[42px]"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={adding || (!isNonMember && !formData.name)}
                  className="w-full bg-primary hover:bg-primary-hover text-white text-sm font-semibold py-2.5 rounded-lg transition-colors flex justify-center items-center gap-2 disabled:opacity-50 min-h-[44px]"
                >
                  {adding ? (
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin block" />
                  ) : (
                    'Create Fine & Email'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
