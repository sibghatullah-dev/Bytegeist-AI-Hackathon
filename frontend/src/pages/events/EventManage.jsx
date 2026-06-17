import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchEvents, createEvent, updateEvent, deleteEvent } from '../../lib/eventsApi.js';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input, Textarea } from '../../components/ui/Input.jsx';
import { Pill } from '../../components/ui/Pill.jsx';
import { Icon } from '../../components/ui/Icon.jsx';

const CATEGORIES = ['health', 'infrastructure', 'culture', 'emergency'];

const empty = () => ({
  title: '', description: '', category: 'culture', location: '',
  startsAt: '', endsAt: '', capacity: 0,
});

export default function EventManage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty());
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function load() {
    const r = await fetchEvents({ upcoming: false });
    setItems(r.items);
  }
  useEffect(() => { load(); }, []);

  function reset() { setForm(empty()); setEditingId(null); setError(null); }

  function loadInto(ev) {
    setForm({
      title: ev.title, description: ev.description, category: ev.category, location: ev.location || '',
      startsAt: new Date(ev.startsAt).toISOString().slice(0, 16),
      endsAt: new Date(ev.endsAt).toISOString().slice(0, 16),
      capacity: ev.capacity || 0,
    });
    setEditingId(ev._id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true); setError(null);
    try {
      const payload = {
        ...form,
        capacity: Number(form.capacity) || 0,
        startsAt: new Date(form.startsAt).toISOString(),
        endsAt: new Date(form.endsAt).toISOString(),
      };
      if (editingId) await updateEvent(editingId, payload);
      else await createEvent(payload);
      reset();
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(ev) {
    if (!confirm(`Delete "${ev.title}"?`)) return;
    await deleteEvent(ev._id);
    await load();
  }

  return (
    <div className="space-y-section-gap">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">Admin Tools</span>
          <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">Manage Events</h2>
        </div>
        <Button as={Link} to="/events" variant="ghost"><Icon name="event" /> Public view</Button>
      </div>

      <Card>
        <CardHeader
          icon={<Icon name={editingId ? 'edit' : 'add_circle'} className="text-primary" size={28} />}
          title={editingId ? 'Edit event' : 'Create event'}
          action={editingId && <Button variant="ghost" onClick={reset}><Icon name="close" /> Cancel</Button>}
        />
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input label="Title *" required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
          <Textarea label="Description *" rows={4} required value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-label-bold uppercase text-on-surface-variant dark:text-outline-variant">Category *</label>
              <select required value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className="px-4 py-3 rounded-2xl bg-white/50 dark:bg-white/5 border border-white/60 dark:border-white/10 backdrop-blur-md focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm dark:text-inverse-on-surface">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <Input label="Location" value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} leadingIcon={<Icon name="location_on" className="text-outline" />} />
            <Input label="Starts At *" type="datetime-local" required value={form.startsAt} onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))} />
            <Input label="Ends At *" type="datetime-local" required value={form.endsAt} onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))} />
            <Input label="Capacity (0 = unlimited)" type="number" min="0" value={form.capacity} onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))} leadingIcon={<Icon name="groups" className="text-outline" />} />
          </div>
          {error && <p className="text-body-sm text-error">{error}</p>}
          <div className="flex justify-end">
            <Button type="submit" variant="vibrant" loading={saving}>{editingId ? 'Save' : 'Create event'}</Button>
          </div>
        </form>
      </Card>

      {items.map((ev) => (
        <Card key={ev._id}>
          <div className="flex items-start justify-between gap-3 mb-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <Pill tone="primary">{ev.category.toUpperCase()}</Pill>
              <Pill tone="neutral" icon={<Icon name="groups" size={14} />}>{ev.registeredCount}{ev.capacity ? `/${ev.capacity}` : ''}</Pill>
              <span className="text-body-sm text-on-surface-variant dark:text-outline-variant">{new Date(ev.startsAt).toLocaleString()}</span>
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => loadInto(ev)}><Icon name="edit" /> Edit</Button>
              <Button variant="danger" onClick={() => handleDelete(ev)}><Icon name="delete" /></Button>
            </div>
          </div>
          <h4 className="text-headline-md font-display mt-1">{ev.title}</h4>
          <p className="text-body-md text-on-surface-variant dark:text-outline-variant mt-1 whitespace-pre-wrap">{ev.description}</p>
        </Card>
      ))}

      {items.length === 0 && (
        <Card><p className="text-body-md text-on-surface-variant text-center">No events yet — create one above.</p></Card>
      )}
    </div>
  );
}
