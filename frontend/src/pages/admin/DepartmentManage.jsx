import { useEffect, useState } from 'react';
import { fetchAllDepartments, createDepartment, updateDepartment } from '../../lib/superAdminApi.js';
import { Card } from '../../components/ui/Card.jsx';
import { Pill } from '../../components/ui/Pill.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Icon } from '../../components/ui/Icon.jsx';

export default function DepartmentManage() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    emergencySla: 2,
    highSla: 8,
    mediumSla: 48,
    lowSla: 168
  });

  useEffect(() => {
    let cancelled = false;
    fetchAllDepartments()
      .then(res => {
        if (!cancelled) {
          setDepartments(res);
          setLoading(false);
        }
      })
      .catch(err => {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Failed to load departments');
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, []);

  const handleToggleActive = async (id, currentStatus) => {
    try {
      const updated = await updateDepartment(id, { isActive: !currentStatus });
      setDepartments(prev => prev.map(d => d.id === id ? updated : d));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update department');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const payload = {
        name: formData.name,
        code: formData.code,
        description: formData.description,
        slaHoursByPriority: {
          emergency: Number(formData.emergencySla),
          high: Number(formData.highSla),
          medium: Number(formData.mediumSla),
          low: Number(formData.lowSla)
        }
      };
      const created = await createDepartment(payload);
      setDepartments([...departments, created]);
      setShowForm(false);
      setFormData({ name: '', code: '', description: '', emergencySla: 2, highSla: 8, mediumSla: 48, lowSla: 168 });
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create department');
    } finally {
      setSubmitting(false);
    }
  };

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
            Department Management
          </h2>
        </div>
        <Button onClick={() => setShowForm(!showForm)} variant={showForm ? 'outline' : 'vibrant'}>
          <Icon name={showForm ? 'close' : 'add'} /> {showForm ? 'Cancel' : 'New Department'}
        </Button>
      </div>

      {showForm && (
        <Card className="p-6">
          <h3 className="text-headline-md font-display mb-4">Create Department</h3>
          {formError && <p className="text-error mb-4">{formError}</p>}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Department Name"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
              <Input
                label="Department Code (e.g. INF)"
                required
                maxLength={8}
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
              />
              <div className="md:col-span-2">
                <Input
                  label="Description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <h4 className="text-label-bold text-on-surface-variant md:col-span-2 mt-2">SLA Hours by Priority</h4>
              <Input
                label="Emergency (Hours)"
                type="number"
                min={1}
                required
                value={formData.emergencySla}
                onChange={(e) => setFormData({ ...formData, emergencySla: e.target.value })}
              />
              <Input
                label="High (Hours)"
                type="number"
                min={1}
                required
                value={formData.highSla}
                onChange={(e) => setFormData({ ...formData, highSla: e.target.value })}
              />
              <Input
                label="Medium (Hours)"
                type="number"
                min={1}
                required
                value={formData.mediumSla}
                onChange={(e) => setFormData({ ...formData, mediumSla: e.target.value })}
              />
              <Input
                label="Low (Hours)"
                type="number"
                min={1}
                required
                value={formData.lowSla}
                onChange={(e) => setFormData({ ...formData, lowSla: e.target.value })}
              />
            </div>
            <div className="flex justify-end mt-2">
              <Button type="submit" variant="primary" disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Department'}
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
                <th className="p-4 text-label-bold text-on-surface-variant">Code</th>
                <th className="p-4 text-label-bold text-on-surface-variant">Name</th>
                <th className="p-4 text-label-bold text-on-surface-variant">SLA (E/H/M/L)</th>
                <th className="p-4 text-label-bold text-on-surface-variant">Status</th>
                <th className="p-4 text-label-bold text-on-surface-variant text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {departments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-on-surface-variant">
                    No departments found.
                  </td>
                </tr>
              ) : (
                departments.map((d) => (
                  <tr key={d.id} className="border-b border-outline-variant last:border-0 hover:bg-surface-variant/20 transition-colors">
                    <td className="p-4 font-bold">{d.code}</td>
                    <td className="p-4">
                      <div className="font-bold">{d.name}</div>
                      <div className="text-body-sm text-on-surface-variant">{d.description}</div>
                    </td>
                    <td className="p-4 text-body-sm">
                      {d.slaHoursByPriority?.emergency}h / {d.slaHoursByPriority?.high}h / {d.slaHoursByPriority?.medium}h / {d.slaHoursByPriority?.low}h
                    </td>
                    <td className="p-4">
                      <Pill tone={d.isActive ? 'success' : 'error'}>
                        {d.isActive ? 'ACTIVE' : 'INACTIVE'}
                      </Pill>
                    </td>
                    <td className="p-4 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleActive(d.id, d.isActive)}
                        className={d.isActive ? 'text-error border-error hover:bg-error/10' : 'text-success border-success hover:bg-success/10'}
                      >
                        {d.isActive ? 'Deactivate' : 'Activate'}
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
