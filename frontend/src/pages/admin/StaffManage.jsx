import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { fetchStaff, createStaff, updateStaff } from '../../lib/staffApi.js';
import { fetchDepartments } from '../../lib/requestsApi.js';
import { Card } from '../../components/ui/Card.jsx';
import { Pill } from '../../components/ui/Pill.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Icon } from '../../components/ui/Icon.jsx';

export default function StaffManage() {
  const { user } = useAuth();
  const [staff, setStaff] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', password: '', phone: '', department: '' });
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [staffRes, depts] = await Promise.all([
          fetchStaff(),
          user.role === 'super_admin' ? fetchDepartments() : Promise.resolve([])
        ]);
        if (!cancelled) {
          setStaff(staffRes.staff);
          setDepartments(depts);
        }
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || 'Failed to load staff');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [user.role]);

  const handleToggleActive = async (id, currentStatus) => {
    try {
      const updated = await updateStaff(id, { isActive: !currentStatus });
      setStaff((prev) => prev.map((s) => (s.id === id ? updated.staff : s)));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const created = await createStaff(formData);
      setStaff([created.staff, ...staff]);
      setShowForm(false);
      setFormData({ name: '', email: '', password: '', phone: '', department: '' });
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create staff');
    } finally {
      setSubmitting(false);
    }
  };

  const isSuperAdmin = user.role === 'super_admin';

  if (loading) return <div className="space-y-section-gap p-6"><p>Loading...</p></div>;
  if (error) return <div className="space-y-section-gap p-6 text-error">{error}</div>;

  return (
    <div className="space-y-section-gap">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
            Administration
          </span>
          <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">
            Staff Management
          </h2>
        </div>
        <Button onClick={() => setShowForm(!showForm)} variant={showForm ? 'outline' : 'vibrant'}>
          <Icon name={showForm ? 'close' : 'add'} /> {showForm ? 'Cancel' : 'Add Staff'}
        </Button>
      </div>

      {showForm && (
        <Card className="p-6">
          <h3 className="text-headline-md font-display mb-4">Add New Staff Member</h3>
          {formError && <p className="text-error mb-4">{formError}</p>}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
              <Input
                label="Email Address"
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
              <Input
                label="Temporary Password"
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              />
              <Input
                label="Phone (Optional)"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
              {isSuperAdmin && (
                <div className="flex flex-col gap-1">
                  <label className="text-label-bold text-on-surface-variant">Department</label>
                  <select
                    required
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="h-12 px-4 rounded-xl border border-outline bg-transparent focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all text-body-lg text-on-surface"
                  >
                    <option value="">Select Department</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="flex justify-end mt-2">
              <Button type="submit" variant="primary" disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Staff'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card padded={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-variant/30">
                <th className="p-4 text-label-bold text-on-surface-variant">Name</th>
                <th className="p-4 text-label-bold text-on-surface-variant">Contact</th>
                <th className="p-4 text-label-bold text-on-surface-variant">Role</th>
                {isSuperAdmin && <th className="p-4 text-label-bold text-on-surface-variant">Department</th>}
                <th className="p-4 text-label-bold text-on-surface-variant">Status</th>
                <th className="p-4 text-label-bold text-on-surface-variant text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {staff.length === 0 ? (
                <tr>
                  <td colSpan={isSuperAdmin ? 6 : 5} className="p-8 text-center text-on-surface-variant">
                    No staff members found.
                  </td>
                </tr>
              ) : (
                staff.map((s) => (
                  <tr key={s.id} className="border-b border-outline-variant last:border-0 hover:bg-surface-variant/20 transition-colors">
                    <td className="p-4 font-bold">{s.name}</td>
                    <td className="p-4">
                      <div className="text-body-sm">{s.email}</div>
                      {s.phone && <div className="text-body-sm text-on-surface-variant">{s.phone}</div>}
                    </td>
                    <td className="p-4">
                      <Pill tone={s.role === 'dept_admin' ? 'primary' : 'neutral'}>
                        {s.role.replace('_', ' ').toUpperCase()}
                      </Pill>
                    </td>
                    {isSuperAdmin && (
                      <td className="p-4 text-body-sm">
                        {s.department?.name || 'None'}
                      </td>
                    )}
                    <td className="p-4">
                      <Pill tone={s.isActive ? 'success' : 'error'}>
                        {s.isActive ? 'ACTIVE' : 'INACTIVE'}
                      </Pill>
                    </td>
                    <td className="p-4 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleActive(s.id, s.isActive)}
                        className={s.isActive ? 'text-error border-error hover:bg-error/10' : 'text-success border-success hover:bg-success/10'}
                      >
                        {s.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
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
