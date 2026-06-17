import { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input, Textarea } from '../../components/ui/Input.jsx';
import { Pill } from '../../components/ui/Pill.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.jsx';
import { FileDrop } from '../../components/ui/FileDrop.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { fetchDepartments, submitRequest, aiCategorize } from '../../lib/requestsApi.js';

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  {
    value: 'emergency',
    label: 'Emergency',
    activeClass: 'bg-error text-on-error border-transparent shadow-lg shadow-error/30',
  },
];

const PRIORITY_TONE = {
  low: 'neutral',
  medium: 'primary',
  high: 'tertiary',
  emergency: 'error',
};

export default function SubmitRequest() {
  const [params] = useSearchParams();
  const [departments, setDepartments] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    departmentId: '',
    category: '',
    priority: params.get('priority') === 'emergency' ? 'emergency' : 'medium',
    location: '',
  });
  const [files, setFiles] = useState([]);
  const [pin, setPin] = useState({ lat: null, lng: null });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [created, setCreated] = useState(null);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);

  useEffect(() => {
    fetchDepartments()
      .then((d) => {
        setDepartments(d);
        if (d.length > 0) {
          setForm((f) =>
            f.departmentId
              ? f
              : {
                  ...f,
                  departmentId: d[0].id,
                  category: d[0].categories?.[0] || '',
                }
          );
        }
      })
      .catch((err) => setLoadError(err.response?.data?.message || 'Could not load departments'));
  }, []);

  const selectedDept = useMemo(
    () => departments?.find((d) => d.id === form.departmentId) || null,
    [departments, form.departmentId]
  );
  const categories = selectedDept?.categories || [];

  function updateField(field, value) {
    setForm((f) => {
      const next = { ...f, [field]: value };
      if (field === 'departmentId') {
        const d = departments?.find((x) => x.id === value);
        next.category = d?.categories?.[0] || '';
      }
      return next;
    });
  }

  async function runAiSuggest() {
    if (aiLoading) return;
    if (form.description.trim().length < 10) {
      setAiError('Write at least 10 characters first so the AI has something to work with.');
      return;
    }
    setAiError(null);
    setAiLoading(true);
    try {
      const sug = await aiCategorize({ title: form.title, description: form.description });
      setAiSuggestion(sug);
      
      // Auto-apply the suggestion directly
      if (departments) {
        const dept = departments.find((d) => d.code === sug.department);
        if (dept) {
          setForm((f) => ({
            ...f,
            title: sug.title || f.title,
            description: sug.description || f.description,
            departmentId: dept.id,
            category: dept.categories.includes(sug.category) ? sug.category : dept.categories[0],
            priority: sug.priority,
          }));
        }
      }
    } catch (err) {
      setAiError(err.response?.data?.message || 'AI suggestion failed');
    } finally {
      setAiLoading(false);
    }
  }

  function validate() {
    if (form.title.trim().length < 4) return 'Title must be at least 4 characters';
    if (form.description.trim().length < 10) return 'Description must be at least 10 characters';
    if (!form.departmentId) return 'Pick a department';
    if (!form.category) return 'Pick a category';
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const v = validate();
    if (v) {
      setError(v);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const hasLocation = form.location.trim() || (pin.lat != null && pin.lng != null);
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        departmentId: form.departmentId,
        category: form.category,
        priority: form.priority,
        location: hasLocation
          ? {
              address: form.location.trim(),
              lat: pin.lat,
              lng: pin.lng,
            }
          : null,
      };
      const req = await submitRequest(payload, files);
      setCreated(req);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  }

  function startAnother() {
    setCreated(null);
    setForm((f) => ({
      ...f,
      title: '',
      description: '',
      location: '',
      priority: 'medium',
    }));
    setFiles([]);
    setError(null);
  }

  if (created) {
    return (
      <div className="space-y-section-gap">
        <div>
          <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
            Civic Request Management
          </span>
          <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">
            Request Submitted
          </h2>
        </div>

        <Card>
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 vibrant-btn rounded-2xl flex items-center justify-center shadow-vibrant shrink-0">
              <Icon name="check_circle" size={28} className="text-white" />
            </div>
            <div className="flex-1">
              <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
                Ticket Created
              </span>
              <h3 className="text-headline-lg font-display mt-1">{created.ticketId}</h3>
              <p className="text-body-md text-on-surface-variant dark:text-outline-variant mt-2">
                {created.title}
              </p>
              <div className="flex items-center flex-wrap gap-2 mt-4">
                <Pill tone={PRIORITY_TONE[created.priority]} icon={<Icon name="priority_high" size={14} />}>
                  {created.priority.toUpperCase()}
                </Pill>
                <Pill tone="neutral" icon={<Icon name="schedule" size={14} />}>
                  SLA: {new Date(created.slaDeadline).toLocaleString()}
                </Pill>
                <Pill tone="neutral">{created.category}</Pill>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button as={Link} to="/requests" variant="vibrant">
                  View My Requests
                </Button>
                <Button onClick={startAnother} variant="ghost">
                  Submit Another
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-section-gap">
      <div>
        <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
          Civic Request Management
        </span>
        <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">
          Submit a Request
        </h2>
        <p className="text-body-md text-on-surface-variant dark:text-outline-variant mt-2 max-w-2xl">
          Report a civic issue. Include as much detail as possible — photos help our teams respond faster.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader
            icon={<Icon name="edit_note" className="text-primary" size={28} />}
            title="Request Details"
            subtitle="Required fields are marked with *"
          />
          {loadError && <p className="text-body-sm text-error mb-4">{loadError}</p>}

          <div className="flex flex-col gap-4">
            <Input
              label="Title *"
              required
              maxLength={200}
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="e.g. Large pothole on Maple Ave near 4th St"
              leadingIcon={<Icon name="title" className="text-outline" />}
            />
            <div className="flex flex-col gap-2">
              <Textarea
                label="Description *"
                required
                rows={6}
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Describe the issue in detail. When did you first notice it? Is it getting worse? Any safety concerns?"
              />
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={runAiSuggest}
                  loading={aiLoading}
                  className="!py-2 !px-3 text-pill-label"
                >
                  <Icon name="auto_awesome" size={16} className="text-primary" /> Suggest with AI
                </Button>
                {aiError && <span className="text-body-sm text-error">{aiError}</span>}
              </div>
              {aiSuggestion && (
                <div className="p-4 rounded-2xl bg-primary/10 border border-primary/30 flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <Icon name="auto_awesome" className="text-primary" />
                    <span className="text-label-bold uppercase text-primary tracking-wider">AI Suggestion Auto-Applied</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Pill tone="primary" icon={<Icon name="apartment" size={14} />}>
                      {aiSuggestion.departmentName || aiSuggestion.department}
                    </Pill>
                    <Pill tone="secondary">{aiSuggestion.category}</Pill>
                    <Pill tone={PRIORITY_TONE[aiSuggestion.priority]}>
                      {aiSuggestion.priority.toUpperCase()}
                    </Pill>
                  </div>
                  {aiSuggestion.reasoning && (
                    <p className="text-body-sm text-on-surface-variant dark:text-outline-variant italic">
                      "{aiSuggestion.reasoning}"
                    </p>
                  )}
                  <div className="flex gap-2 flex-wrap">
                    <Button type="button" variant="ghost" onClick={() => setAiSuggestion(null)} className="!py-2 !px-3 text-pill-label">
                      <Icon name="close" size={16} /> Dismiss
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-label-bold uppercase text-on-surface-variant dark:text-outline-variant">
                  Department *
                </label>
                {!departments ? (
                  <Skeleton height={48} />
                ) : (
                  <select
                    value={form.departmentId}
                    onChange={(e) => updateField('departmentId', e.target.value)}
                    className="px-4 py-3 rounded-2xl bg-white/50 dark:bg-white/5 border border-white/60 dark:border-white/10 backdrop-blur-md focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm dark:text-inverse-on-surface"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-label-bold uppercase text-on-surface-variant dark:text-outline-variant">
                  Category *
                </label>
                <select
                  value={form.category}
                  onChange={(e) => updateField('category', e.target.value)}
                  disabled={!selectedDept}
                  className="px-4 py-3 rounded-2xl bg-white/50 dark:bg-white/5 border border-white/60 dark:border-white/10 backdrop-blur-md focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm dark:text-inverse-on-surface disabled:opacity-50"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-label-bold uppercase text-on-surface-variant dark:text-outline-variant">
                Priority *
              </label>
              <SegmentedControl
                name="Priority"
                value={form.priority}
                onChange={(v) => updateField('priority', v)}
                options={PRIORITY_OPTIONS}
              />
              <p className="text-body-sm text-on-surface-variant dark:text-outline-variant">
                {form.priority === 'emergency'
                  ? 'Emergency requests target 2-hour resolution.'
                  : form.priority === 'high'
                  ? 'High-priority requests target 8-hour resolution.'
                  : form.priority === 'medium'
                  ? 'Medium-priority requests target 48-hour resolution.'
                  : 'Low-priority requests target one-week resolution.'}
              </p>
            </div>

            <Input
              label="Location"
              value={form.location}
              onChange={(e) => updateField('location', e.target.value)}
              placeholder="Street address or landmark"
              leadingIcon={<Icon name="location_on" className="text-outline" />}
            />

            <FileDrop files={files} onChange={setFiles} />

            {error && <p className="text-body-sm text-error">{error}</p>}

            <div className="flex justify-end gap-3 mt-2">
              <Button as={Link} to="/" variant="ghost">
                Cancel
              </Button>
              <Button type="submit" variant="vibrant" loading={submitting}>
                Submit Request
              </Button>
            </div>
          </div>
        </Card>
      </form>
    </div>
  );
}
