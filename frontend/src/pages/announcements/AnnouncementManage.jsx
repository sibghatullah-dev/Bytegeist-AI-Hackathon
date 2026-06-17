import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from '../../lib/announcementsApi.js';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input, Textarea } from '../../components/ui/Input.jsx';
import { Pill } from '../../components/ui/Pill.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.jsx';

const PRIORITY_OPTIONS = [
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
  {
    value: 'emergency',
    label: 'Emergency',
    activeClass: 'bg-error text-on-error border-transparent shadow-lg shadow-error/30',
  },
];

const PRIORITY_TONE = { normal: 'neutral', high: 'tertiary', emergency: 'error' };

export default function AnnouncementManage() {
  const [items, setItems] = useState([]);
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ title: '', body: '', priority: 'normal', expiresAt: '' });
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const [active, archived] = await Promise.all([
        fetchAnnouncements({}),
        fetchAnnouncements({ archived: true }),
      ]);
      setItems([...active.items, ...archived.items.filter((a) => !active.items.find((b) => b._id === a._id))]);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  function resetForm() {
    setForm({ title: '', body: '', priority: 'normal', expiresAt: '' });
    setEditingId(null);
    setError(null);
  }

  function loadIntoForm(a) {
    setForm({
      title: a.title,
      body: a.body,
      priority: a.priority,
      expiresAt: a.expiresAt ? new Date(a.expiresAt).toISOString().slice(0, 16) : '',
    });
    setEditingId(a._id);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.title.trim().length < 4) { setError('Title must be at least 4 chars'); return; }
    if (form.body.trim().length < 5) { setError('Body must be at least 5 chars'); return; }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: form.title.trim(),
        body: form.body.trim(),
        priority: form.priority,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      };
      if (editingId) {
        await updateAnnouncement(editingId, payload);
      } else {
        await createAnnouncement(payload);
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(a) {
    await updateAnnouncement(a._id, { isArchived: !a.isArchived });
    await load();
  }

  async function handleDelete(a) {
    if (!confirm(`Delete "${a.title}"? This cannot be undone.`)) return;
    await deleteAnnouncement(a._id);
    await load();
  }

  const visible = showArchived ? items : items.filter((a) => !a.isArchived);

  return (
    <div className="space-y-section-gap">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">Admin Tools</span>
          <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">
            Manage Announcements
          </h2>
        </div>
        <Button as={Link} to="/announcements" variant="ghost">
          <Icon name="campaign" /> Resident view
        </Button>
      </div>

      <Card>
        <CardHeader
          icon={<Icon name={editingId ? 'edit' : 'add_circle'} className="text-primary" size={28} />}
          title={editingId ? 'Edit announcement' : 'New announcement'}
          action={editingId && <Button variant="ghost" onClick={resetForm}><Icon name="close" /> Cancel</Button>}
        />
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="Title *"
            required
            maxLength={200}
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            leadingIcon={<Icon name="title" className="text-outline" />}
          />
          <Textarea
            label="Body *"
            rows={5}
            required
            value={form.body}
            onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-label-bold uppercase text-on-surface-variant dark:text-outline-variant">Priority</label>
              <SegmentedControl
                name="Priority"
                value={form.priority}
                onChange={(v) => setForm((f) => ({ ...f, priority: v }))}
                options={PRIORITY_OPTIONS}
              />
            </div>
            <Input
              label="Expires (optional)"
              type="datetime-local"
              value={form.expiresAt}
              onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))}
              hint="Leave blank for no expiry. Past expiry auto-archives."
            />
          </div>
          {error && <p className="text-body-sm text-error">{error}</p>}
          <div className="flex justify-end">
            <Button type="submit" variant="vibrant" loading={saving}>
              {editingId ? 'Save changes' : 'Publish announcement'}
            </Button>
          </div>
        </form>
      </Card>

      <Card padded={false} className="p-6 flex items-center justify-between">
        <h3 className="text-headline-md font-display">All announcements</h3>
        <label className="flex items-center gap-2 text-body-sm cursor-pointer select-none">
          <input type="checkbox" className="w-4 h-4 accent-primary rounded" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          Include archived
        </label>
      </Card>

      {loading && <Card><p className="text-body-md text-on-surface-variant">Loading...</p></Card>}

      {!loading && visible.map((a) => {
        const tone = PRIORITY_TONE[a.priority] || 'neutral';
        return (
          <Card key={a._id}>
            <div className="flex items-start justify-between gap-3 mb-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <Pill tone={tone}>{a.priority.toUpperCase()}</Pill>
                {a.isArchived && <Pill tone="neutral">ARCHIVED</Pill>}
                {a.expiresAt && new Date(a.expiresAt) < new Date() && <Pill tone="warning">EXPIRED</Pill>}
                <span className="text-body-sm text-on-surface-variant dark:text-outline-variant">{new Date(a.publishedAt).toLocaleString()}</span>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => loadIntoForm(a)}><Icon name="edit" /> Edit</Button>
                <Button variant="ghost" onClick={() => handleArchive(a)}>
                  <Icon name={a.isArchived ? 'unarchive' : 'archive'} /> {a.isArchived ? 'Unarchive' : 'Archive'}
                </Button>
                <Button variant="danger" onClick={() => handleDelete(a)}><Icon name="delete" /></Button>
              </div>
            </div>
            <h4 className="text-headline-md font-display mt-2">{a.title}</h4>
            <p className="text-body-md text-on-surface-variant dark:text-outline-variant whitespace-pre-wrap mt-2">{a.body}</p>
            <p className="text-body-sm text-outline mt-3">{a.readByCount || (a.readBy?.length) || 0} read</p>
          </Card>
        );
      })}

      {!loading && visible.length === 0 && (
        <Card>
          <p className="text-body-md text-on-surface-variant dark:text-outline-variant text-center">
            No announcements yet — publish the first one above.
          </p>
        </Card>
      )}
    </div>
  );
}
