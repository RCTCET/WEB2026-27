import { useState, useEffect, useCallback } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import AdminShell from '../../Components/Admin/AdminShell';
import { CheckCircle, AlertCircle, RefreshCw, ChevronDown } from 'lucide-react';
import SEO from '../../Components/SEO';

const BACKEND_URL = import.meta.env.VITE_API_BASE_URL;

const POSITIONS = [
  'GBM',
  'PRESIDENT',
  'SECRETARY',
  'JOINT_SECRETARY',
  'SAA',
  'CPF',
  'VICE_PRESIDENT',
  'TECH_LEAD',
  'CP_HRD',
  'CPP',
  'PR_HEAD',
  'AVENUE_DIRECTOR',
  'CORE',
];

const AVENUES = [
  'Sports', 'Shiksha', 'Club Service', 'Community Service', 'Public Relations',
  'Digital Communication', 'Social media relations', 'Entrepreneurship Development',
  'Editorial Service', 'Partners in Service', 'Professional Development',
  'International Service', 'Marketing', 'Club Ambassador',
];

const PERMISSION_GROUPS = [
  {
    title: 'Events & Attendance',
    items: [
      { key: 'events:manage', label: 'Manage Events' },
      { key: 'attendance:read', label: 'Attendance View' },
      { key: 'attendance:write', label: 'Attendance Edit' },
      { key: 'attendance:visibility:manage', label: 'Publish Attendance' },
      { key: 'hrd:read', label: 'HRD Read' },
      { key: 'certificates:approve', label: 'Approve Certs' },
    ],
  },
  {
    title: 'BOD Hub (POA & Reports)',
    items: [
      { key: 'poa:read', label: 'POA View' },
      { key: 'poa:write', label: 'POA Create' },
      { key: 'reports:read', label: 'Reports View' },
      { key: 'reports:write', label: 'Reports Submit' },
    ],
  },
  {
    title: 'Calendars',
    items: [
      { key: 'calendar:core:read', label: 'Core Cal View' },
      { key: 'calendar:core:write', label: 'Core Cal Edit' },
      { key: 'calendar:bod:read', label: 'BOD Cal View' },
      { key: 'calendar:bod:write', label: 'BOD Cal Edit' },
    ],
  },
  {
    title: 'Finance & SAA',
    items: [
      { key: 'finance:read', label: 'Finance View' },
      { key: 'finance:write', label: 'Finance Edit' },
      { key: 'saa:fines:read', label: 'SAA Fines View' },
      { key: 'saa:fines:write', label: 'SAA Fines Edit' },
    ],
  },
  {
    title: 'System & Tech',
    items: [
      { key: 'system:diagnostics:read', label: 'System Diagnostics' },
      { key: 'cache:manage', label: 'Cache Manage' },
      { key: 'contact:read', label: 'Contact Messages' },
    ],
  },
];

const RoleManager = () => {
  const { getToken } = useAdminAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const [selectedUser, setSelectedUser] = useState('');
  const [selectedPosition, setSelectedPosition] = useState('GBM');
  const [assigning, setAssigning] = useState(false);
  const [viewFilter, setViewFilter] = useState('office_bearers');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredUsers = users.filter((u) => {
    const pos = (u.position || 'GBM').toUpperCase();
    if (viewFilter === 'office_bearers' && (pos === 'GBM' || pos === 'MEMBER')) {
      return false;
    }
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      (u.name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      pos.toLowerCase().includes(q)
    );
  });

  const selectedUserObj = users.find((u) => u.uid === selectedUser) || null;

  const handleTogglePermission = async (permKey) => {
    if (!selectedUserObj) return;
    setAssigning(true);
    setError(null);
    setSuccessMsg(null);

    const currentExtra = Array.isArray(selectedUserObj.extraPermissions) ? selectedUserObj.extraPermissions : [];
    const currentRevoked = Array.isArray(selectedUserObj.revokedPermissions) ? selectedUserObj.revokedPermissions : [];
    const effective = Array.isArray(selectedUserObj.effectivePermissions)
      ? selectedUserObj.effectivePermissions
      : currentExtra;
    const isCurrentlyActive = effective.includes(permKey);

    const nextExtra = isCurrentlyActive
      ? currentExtra.filter((p) => p !== permKey)
      : [...new Set([...currentExtra, permKey])];
    const nextRevoked = isCurrentlyActive
      ? [...new Set([...currentRevoked, permKey])]
      : currentRevoked.filter((p) => p !== permKey);

    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/assign-permissions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetUid: selectedUserObj.uid,
          extraPermissions: nextExtra,
          revokedPermissions: nextRevoked,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update permissions');
      setSuccessMsg(`Updated permissions for ${selectedUserObj.name}.`);
      fetchUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setAssigning(false);
    }
  };

  const handleToggleAvenue = async (avenue) => {
    if (!selectedUserObj) return;
    setAssigning(true);
    setError(null);
    setSuccessMsg(null);
    const current = Array.isArray(selectedUserObj.assignedAvenues) ? selectedUserObj.assignedAvenues : [];
    const nextAvenues = current.includes(avenue)
      ? current.filter((a) => a !== avenue)
      : [...current, avenue];
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/assign-permissions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetUid: selectedUserObj.uid,
          extraPermissions: selectedUserObj.extraPermissions || [],
          revokedPermissions: selectedUserObj.revokedPermissions || [],
          assignedAvenues: nextAvenues,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update avenues');
      setSuccessMsg(`Updated avenues for ${selectedUserObj.name}.`);
      fetchUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setAssigning(false);
    }
  };

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch users');
      const data = await res.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleAssignRole = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;

    setAssigning(true);
    setError(null);
    setSuccessMsg(null);

    let roles = ['MEMBER'];
    if (selectedPosition === 'PRESIDENT') roles.push('MASTER_ADMIN');
    if (selectedPosition === 'SAA') roles.push('SAA');
    if (selectedPosition === 'CPF') roles.push('FINANCE');
    if (selectedPosition === 'SECRETARY') roles.push('SECRETARY');
    if (selectedPosition === 'TECH_LEAD') roles.push('TECH_LEAD');

    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/assign-position`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetUid: selectedUser,
          newPosition: selectedPosition,
          roles,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to assign role');
      }

      setSuccessMsg(`Successfully updated role to ${selectedPosition}.`);
      fetchUsers();
      setSelectedUser('');
      setSelectedPosition('GBM');
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err) {
      setError(err.message);
    } finally {
      setAssigning(false);
    }
  };

  return (
    <AdminShell
      title="Role Manager"
      subtitle="Assign club positions and system privileges."
      headerActions={
        <button
          type="button"
          onClick={fetchUsers}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-foreground/15 dark:border-white/15 bg-card hover:bg-foreground/[0.04] text-foreground text-xs sm:text-sm font-medium transition-colors disabled:opacity-50 min-h-[40px]"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      }
    >
      <SEO title="Role Manager" description="Manage User Roles and Permissions" />

      {error && (
        <div className="mb-5 p-3.5 bg-danger/10 text-danger border border-danger/25 rounded-lg flex items-center gap-2.5 text-sm font-medium">
          <AlertCircle className="shrink-0" size={16} />
          <p>{error}</p>
        </div>
      )}

      {successMsg && (
        <div className="mb-5 p-3.5 bg-success/10 text-success border border-success/25 rounded-lg flex items-center gap-2.5 text-sm font-medium">
          <CheckCircle className="shrink-0" size={16} />
          <p>{successMsg}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Assign Role Form */}
        <div className="lg:col-span-1">
          <div className="bg-card border border-foreground/10 dark:border-white/10 p-5 sm:p-6 rounded-xl lg:sticky lg:top-28">
            <h2 className="text-base font-bold text-foreground mb-4">Assign Role</h2>
            <form onSubmit={handleAssignRole} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-muted mb-1.5">
                  Member
                </label>
                <div className="relative">
                  <select
                    value={selectedUser}
                    onChange={(e) => setSelectedUser(e.target.value)}
                    className="w-full bg-background border border-foreground/15 dark:border-white/15 rounded-lg px-3 py-2.5 pr-9 text-sm text-foreground appearance-none focus:outline-none focus:border-primary min-h-[42px]"
                    required
                  >
                    <option value="" disabled>
                      Select member...
                    </option>
                    {users.map((u) => (
                      <option key={u.uid} value={u.uid}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
                    size={15}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted mb-1.5">
                  Position
                </label>
                <div className="relative">
                  <select
                    value={selectedPosition}
                    onChange={(e) => setSelectedPosition(e.target.value)}
                    className="w-full bg-background border border-foreground/15 dark:border-white/15 rounded-lg px-3 py-2.5 pr-9 text-sm text-foreground appearance-none focus:outline-none focus:border-primary min-h-[42px]"
                  >
                    {POSITIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
                    size={15}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={!selectedUser || assigning}
                className="w-full flex justify-center items-center gap-2 bg-primary hover:bg-primary-hover text-white py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 min-h-[42px]"
              >
                {assigning ? <RefreshCw className="animate-spin w-4 h-4" /> : 'Update Role'}
              </button>
            </form>

            {selectedUserObj && (
              <div className="mt-5 pt-4 border-t border-foreground/10 dark:border-white/10 space-y-3.5">
                <p className="text-xs font-semibold text-foreground">
                  Permissions ({selectedUserObj.name})
                </p>
                {PERMISSION_GROUPS.map((group) => (
                  <div key={group.title}>
                    <p className="text-[10px] uppercase tracking-wider font-semibold text-muted mb-1.5">
                      {group.title}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {group.items.map(({ key, label }) => {
                        const active = (selectedUserObj.effectivePermissions || selectedUserObj.extraPermissions || []).includes(key);
                        return (
                          <button
                            key={key}
                            type="button"
                            disabled={assigning}
                            onClick={() => handleTogglePermission(key)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                              active
                                ? 'bg-primary/15 text-primary border-primary/40'
                                : 'bg-background text-muted border-foreground/15 hover:border-foreground/30'
                            }`}
                          >
                            {active ? '✓ ' : '+ '}
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <div>
                  <p className="text-[10px] uppercase tracking-wider font-semibold text-muted mb-1.5">
                    Assigned Avenues (BOD Hub)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {AVENUES.map((av) => {
                      const active = (selectedUserObj.assignedAvenues || []).includes(av);
                      return (
                        <button
                          key={av}
                          type="button"
                          disabled={assigning}
                          onClick={() => handleToggleAvenue(av)}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-medium border transition-colors ${
                            active
                              ? 'bg-primary/15 text-primary border-primary/40'
                              : 'bg-background text-muted border-foreground/15 hover:border-foreground/30'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {av}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* User List */}
        <div className="lg:col-span-2">
          <div className="bg-card border border-foreground/10 dark:border-white/10 rounded-xl overflow-hidden">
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
            ) : users.length === 0 ? (
              <div className="p-12 text-center text-sm text-muted">
                No users found in the system.
              </div>
            ) : (
              <>
                <div className="p-3.5 border-b border-foreground/10 dark:border-white/10 flex flex-col sm:flex-row gap-2.5 sm:items-center sm:justify-between">
                  <div className="inline-flex rounded-lg border border-foreground/15 dark:border-white/15 p-0.5 bg-background w-fit">
                    <button
                      type="button"
                      onClick={() => setViewFilter('office_bearers')}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                        viewFilter === 'office_bearers'
                          ? 'bg-primary text-white'
                          : 'text-muted hover:text-foreground'
                      }`}
                    >
                      Office Bearers
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewFilter('all')}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                        viewFilter === 'all'
                          ? 'bg-primary text-white'
                          : 'text-muted hover:text-foreground'
                      }`}
                    >
                      All Members ({users.length})
                    </button>
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, email, or position..."
                    className="bg-background border border-foreground/15 dark:border-white/15 rounded-lg px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-primary sm:w-56"
                  />
                </div>
                <div className="hidden sm:block overflow-x-auto max-h-[520px] overflow-y-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-foreground/10 dark:border-white/10 bg-foreground/[0.02] dark:bg-white/[0.02] text-xs text-muted">
                        <th className="px-5 py-3 font-semibold">Member</th>
                        <th className="px-4 py-3 font-semibold">Position</th>
                        <th className="px-5 py-3 font-semibold">Privileges</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-foreground/[0.07] dark:divide-white/[0.07]">
                      {filteredUsers.map((user) => (
                        <tr
                          key={user.uid}
                          onClick={() => setSelectedUser(user.uid)}
                          className={`cursor-pointer hover:bg-foreground/[0.03] dark:hover:bg-white/[0.03] ${
                            selectedUser === user.uid ? 'bg-primary/5' : ''
                          }`}
                        >
                          <td className="px-5 py-3.5">
                            <p className="text-sm font-semibold text-foreground">{user.name}</p>
                            <p className="text-xs text-muted">{user.email}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex px-2.5 py-0.5 text-xs font-semibold rounded-full border whitespace-nowrap ${
                                user.position === 'PRESIDENT'
                                  ? 'bg-primary/10 text-primary border-primary/25'
                                  : user.position === 'SAA'
                                  ? 'bg-danger/10 text-danger border-danger/25'
                                  : user.position === 'CPF'
                                  ? 'bg-success/10 text-success border-success/25'
                                  : user.position === 'GBM' || !user.position
                                  ? 'bg-foreground/5 text-muted border-foreground/15 dark:border-white/15'
                                  : 'bg-info/10 text-info border-info/25'
                              }`}
                            >
                              {user.position || 'GBM'}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex flex-wrap gap-1.5">
                              {(user.roles || []).map((r) => (
                                <span
                                  key={r}
                                  className="font-mono text-[11px] bg-background border border-foreground/10 dark:border-white/10 px-1.5 py-0.5 rounded text-muted"
                                >
                                  {r}
                                </span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile User List */}
                <div className="sm:hidden divide-y divide-foreground/10 dark:divide-white/10">
                  {filteredUsers.map((user) => (
                    <div
                      key={user.uid}
                      onClick={() => setSelectedUser(user.uid)}
                      className={`p-4 flex items-start justify-between gap-3 cursor-pointer ${
                        selectedUser === user.uid ? 'bg-primary/5' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">{user.name}</p>
                        <p className="text-xs text-muted truncate">{user.email}</p>
                      </div>
                      <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full border border-foreground/15 bg-background text-foreground shrink-0">
                        {user.position || 'GBM'}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
};

export default RoleManager;
