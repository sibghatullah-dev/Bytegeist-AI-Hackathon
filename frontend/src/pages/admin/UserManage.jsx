import { useEffect, useState } from 'react';
import { fetchUsers, updateUser } from '../../lib/superAdminApi.js';
import { Card } from '../../components/ui/Card.jsx';
import { Pill } from '../../components/ui/Pill.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.jsx';

const ROLE_FILTERS = [
  { value: '', label: 'All Roles' },
  { value: 'resident', label: 'Resident' },
  { value: 'staff', label: 'Staff' },
  { value: 'dept_admin', label: 'Dept Admin' },
  { value: 'super_admin', label: 'Super Admin' },
];

export default function UserManage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchUsers()
      .then(res => {
        if (!cancelled) {
          setUsers(res);
          setLoading(false);
        }
      })
      .catch(err => {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Failed to load users');
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, []);

  const handleToggleActive = async (id, currentStatus) => {
    try {
      const updated = await updateUser(id, { isActive: !currentStatus });
      setUsers(prev => prev.map(u => u.id === id ? updated : u));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update user');
    }
  };

  const filteredUsers = users.filter(u => {
    if (roleFilter && u.role !== roleFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return (
        u.name.toLowerCase().includes(s) ||
        u.email.toLowerCase().includes(s) ||
        (u.phone && u.phone.includes(s))
      );
    }
    return true;
  });

  if (loading) return <div className="space-y-section-gap p-6"><p>Loading...</p></div>;
  if (error) return <div className="space-y-section-gap p-6 text-error">{error}</div>;

  return (
    <div className="space-y-section-gap">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
            System Administration
          </span>
          <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">
            User Management
          </h2>
        </div>
      </div>

      <Card padded={false} className="p-6 flex flex-col gap-4">
        <Input
          type="search"
          placeholder="Search by name, email, or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leadingIcon={<Icon name="search" className="text-outline" />}
        />
        <SegmentedControl
          name="Role filter"
          value={roleFilter}
          onChange={setRoleFilter}
          options={ROLE_FILTERS}
        />
      </Card>

      <Card padded={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-variant/30">
                <th className="p-4 text-label-bold text-on-surface-variant">Name</th>
                <th className="p-4 text-label-bold text-on-surface-variant">Contact</th>
                <th className="p-4 text-label-bold text-on-surface-variant">Role</th>
                <th className="p-4 text-label-bold text-on-surface-variant">Department</th>
                <th className="p-4 text-label-bold text-on-surface-variant">Status</th>
                <th className="p-4 text-label-bold text-on-surface-variant text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-on-surface-variant">
                    No users match your filters.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.id} className="border-b border-outline-variant last:border-0 hover:bg-surface-variant/20 transition-colors">
                    <td className="p-4 font-bold">{u.name}</td>
                    <td className="p-4">
                      <div className="text-body-sm">{u.email}</div>
                      {u.phone && <div className="text-body-sm text-on-surface-variant">{u.phone}</div>}
                    </td>
                    <td className="p-4">
                      <Pill tone={u.role === 'resident' ? 'secondary' : (u.role === 'super_admin' ? 'error' : 'primary')}>
                        {u.role.replace('_', ' ').toUpperCase()}
                      </Pill>
                    </td>
                    <td className="p-4 text-body-sm">
                      {u.department?.name || 'None'}
                    </td>
                    <td className="p-4">
                      <Pill tone={u.isActive ? 'success' : 'error'}>
                        {u.isActive ? 'ACTIVE' : 'SUSPENDED'}
                      </Pill>
                    </td>
                    <td className="p-4 text-right">
                      {u.role !== 'super_admin' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleActive(u.id, u.isActive)}
                          className={u.isActive ? 'text-error border-error hover:bg-error/10' : 'text-success border-success hover:bg-success/10'}
                        >
                          {u.isActive ? 'Suspend' : 'Activate'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
