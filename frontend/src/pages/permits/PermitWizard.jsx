import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input, Textarea } from '../../components/ui/Input.jsx';
import { Pill } from '../../components/ui/Pill.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { FileDrop } from '../../components/ui/FileDrop.jsx';
import { Stepper } from '../../components/permits/Stepper.jsx';
import { saveDraft, fetchDraft, submitPermit, discardDraft } from '../../lib/permitsApi.js';

const DRAFT_KEY = 'cc.permitDraft.v1';

const PERMIT_TYPES = [
  {
    value: 'construction',
    label: 'Construction Permit',
    description: 'For new builds, renovations, demolitions, or major repairs.',
    icon: 'construction',
    baseFee: 25000,
  },
  {
    value: 'event',
    label: 'Event Permit',
    description: 'Public gatherings, concerts, festivals, street fairs, sports events.',
    icon: 'event',
    baseFee: 5000,
  },
  {
    value: 'business_license',
    label: 'Business License Renewal',
    description: 'Renew an existing business license that is about to expire.',
    icon: 'storefront',
    baseFee: 10000,
  },
];

const PROJECT_TYPES = ['residential', 'commercial', 'industrial', 'public'];
const EVENT_TYPES = ['concert', 'festival', 'sports', 'community', 'business', 'other'];
const BUSINESS_TYPES = ['retail', 'restaurant', 'services', 'office', 'manufacturing', 'other'];

const STEPS = [
  { key: 'type', label: 'Type' },
  { key: 'applicant', label: 'Applicant' },
  { key: 'details', label: 'Details' },
  { key: 'documents', label: 'Documents' },
  { key: 'review', label: 'Review' },
];

function emptyForm() {
  return {
    type: '',
    applicant: { name: '', email: '', phone: '' },
    formData: {},
  };
}

function feeFor(type, formData) {
  if (type === 'construction') {
    const cost = Number(formData?.estimatedCost) || 0;
    return 25000 + Math.round(cost * 0.005);
  }
  if (type === 'event') {
    const attendees = Number(formData?.expectedAttendees) || 0;
    return 5000 + Math.round(attendees * 10);
  }
  if (type === 'business_license') return 10000;
  return 0;
}

function validateStep(step, data) {
  switch (step) {
    case 0:
      return data.type ? null : 'Pick a permit type.';
    case 1:
      if (!data.applicant.name?.trim()) return 'Name is required.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.applicant.email || '')) return 'Valid email required.';
      return null;
    case 2: {
      const f = data.formData;
      if (data.type === 'construction') {
        if (!f.projectAddress?.trim()) return 'Project address required.';
        if (!f.projectType) return 'Project type required.';
        if (!f.estimatedCost || Number(f.estimatedCost) <= 0) return 'Estimated cost must be > 0.';
        if (!f.estimatedDurationDays || Number(f.estimatedDurationDays) <= 0) return 'Duration must be > 0.';
      } else if (data.type === 'event') {
        if (!f.eventName?.trim()) return 'Event name required.';
        if (!f.venueAddress?.trim()) return 'Venue address required.';
        if (!f.expectedAttendees || Number(f.expectedAttendees) < 1) return 'Expected attendees must be >= 1.';
        if (!f.startsAt) return 'Start date/time required.';
      } else if (data.type === 'business_license') {
        if (!f.businessName?.trim()) return 'Business name required.';
        if (!f.registrationNumber?.trim()) return 'Registration number required.';
        if (!f.businessType) return 'Business type required.';
      }
      return null;
    }
    default:
      return null;
  }
}

export default function PermitWizard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [data, setData] = useState(emptyForm);
  const [files, setFiles] = useState([]);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState('idle');
  const [created, setCreated] = useState(null);

  useEffect(() => {
    const local = localStorage.getItem(DRAFT_KEY);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        setData((d) => ({ ...d, ...parsed }));
      } catch {
        /* ignore */
      }
    }
    fetchDraft()
      .then((draft) => {
        if (draft && !localStorage.getItem(DRAFT_KEY)) {
          setData({
            type: draft.type || '',
            applicant: draft.formData?.applicant || { name: user?.name || '', email: user?.email || '', phone: user?.phone || '' },
            formData: draft.formData?.formData || {},
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!data.applicant.name && user) {
      setData((d) => ({
        ...d,
        applicant: { name: user.name || '', email: user.email || '', phone: user.phone || '' },
      }));
    }
  }, [user]);

  useEffect(() => {
    if (created) return;
    localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
    if (!data.type) return;
    setAutoSaveStatus('saving');
    const timer = setTimeout(async () => {
      try {
        await saveDraft({ type: data.type, formData: { applicant: data.applicant, formData: data.formData } });
        setAutoSaveStatus('saved');
      } catch {
        setAutoSaveStatus('error');
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [data, created]);

  function updateApplicant(field, value) {
    setData((d) => ({ ...d, applicant: { ...d.applicant, [field]: value } }));
  }
  function updateFormData(field, value) {
    setData((d) => ({ ...d, formData: { ...d.formData, [field]: value } }));
  }
  function setType(type) {
    setData((d) => ({ ...d, type, formData: {} }));
  }

  function next() {
    const err = validateStep(step, data);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }
  function back() {
    setError(null);
    setStep((s) => Math.max(0, s - 1));
  }

  async function handleSubmit() {
    for (let i = 0; i < STEPS.length; i++) {
      const err = validateStep(i, data);
      if (err) {
        setStep(i);
        setError(err);
        return;
      }
    }
    setSubmitting(true);
    try {
      const payload = { ...data.formData, applicant: data.applicant };
      const permit = await submitPermit(data.type, payload, files);
      setCreated(permit);
      localStorage.removeItem(DRAFT_KEY);
      try { await discardDraft(); } catch { /* ignore */ }
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  }

  if (created) {
    return (
      <div className="space-y-section-gap">
        <div>
          <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
            Permit & Application Portal
          </span>
          <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">
            Application Submitted
          </h2>
        </div>
        <Card>
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 vibrant-btn rounded-2xl flex items-center justify-center shadow-vibrant shrink-0">
              <Icon name="task_alt" size={28} className="text-white" />
            </div>
            <div className="flex-1">
              <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
                Permit Application
              </span>
              <h3 className="text-headline-lg font-display mt-1">{created.permitId}</h3>
              <div className="flex flex-wrap gap-2 mt-3">
                <Pill tone="primary" icon={<Icon name="description" size={14} />}>
                  {created.type.replace('_', ' ').toUpperCase()}
                </Pill>
                <Pill tone="neutral" icon={<Icon name="payments" size={14} />}>
                  Fee: PKR {created.fee?.toLocaleString()}
                </Pill>
                <Pill tone="neutral" icon={<Icon name="inbox" size={14} />}>
                  SUBMITTED
                </Pill>
              </div>
              <p className="text-body-md text-on-surface-variant dark:text-outline-variant mt-4">
                Your application is queued for document verification. You will be notified at every step.
              </p>
              <div className="flex flex-wrap gap-3 mt-6">
                <Button as={Link} to="/permits" variant="vibrant">View My Permits</Button>
                <Button as={Link} to={`/permits/${created._id}`} variant="ghost">Open application</Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const selectedType = PERMIT_TYPES.find((t) => t.value === data.type);

  return (
    <div className="space-y-section-gap">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
            Permit & Application Portal
          </span>
          <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">
            Apply for a Permit
          </h2>
        </div>
        <Pill
          tone={autoSaveStatus === 'error' ? 'error' : 'neutral'}
          icon={<Icon name={autoSaveStatus === 'saving' ? 'sync' : autoSaveStatus === 'saved' ? 'cloud_done' : 'cloud_off'} size={14} />}
        >
          {autoSaveStatus === 'saving' ? 'Saving draft...' : autoSaveStatus === 'saved' ? 'Draft saved' : autoSaveStatus === 'error' ? 'Draft save failed' : 'Draft auto-saves as you type'}
        </Pill>
      </div>

      <Card>
        <Stepper steps={STEPS} current={step} onJump={(i) => i <= step && setStep(i)} />

        {step === 0 && (
          <div>
            <CardHeader title="Choose your permit type" subtitle="Each type has its own required fields" icon={<Icon name="category" className="text-primary" size={28} />} />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {PERMIT_TYPES.map((t) => {
                const active = data.type === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setType(t.value)}
                    className={`text-left p-5 rounded-3xl border transition-all ${
                      active
                        ? 'active-gradient border-primary'
                        : 'bg-white/40 dark:bg-white/5 border-white/60 dark:border-white/10 hover:border-primary/60'
                    }`}
                  >
                    <Icon name={t.icon} size={28} className={active ? 'text-primary' : 'text-on-surface-variant dark:text-outline-variant'} />
                    <h4 className="text-headline-md font-display mt-3">{t.label}</h4>
                    <p className="text-body-sm text-on-surface-variant dark:text-outline-variant mt-1">{t.description}</p>
                    <p className="text-label-bold uppercase text-primary mt-3">Base fee: PKR {t.baseFee.toLocaleString()}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 1 && (
          <div>
            <CardHeader title="Applicant Information" subtitle="Auto-filled from your profile; you can override" icon={<Icon name="person" className="text-primary" size={28} />} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Full Name *" required value={data.applicant.name} onChange={(e) => updateApplicant('name', e.target.value)} leadingIcon={<Icon name="badge" className="text-outline" />} />
              <Input label="Email *" type="email" required value={data.applicant.email} onChange={(e) => updateApplicant('email', e.target.value)} leadingIcon={<Icon name="mail" className="text-outline" />} />
              <Input label="Phone" type="tel" value={data.applicant.phone} onChange={(e) => updateApplicant('phone', e.target.value)} leadingIcon={<Icon name="phone" className="text-outline" />} />
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <CardHeader title={selectedType ? `${selectedType.label} details` : 'Details'} subtitle="Fill in fields specific to this permit type" icon={<Icon name={selectedType?.icon || 'edit_note'} className="text-primary" size={28} />} />

            {data.type === 'construction' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Project Address *" required value={data.formData.projectAddress || ''} onChange={(e) => updateFormData('projectAddress', e.target.value)} className="md:col-span-2" leadingIcon={<Icon name="location_on" className="text-outline" />} />
                <div className="flex flex-col gap-1.5">
                  <label className="text-label-bold uppercase text-on-surface-variant dark:text-outline-variant">Project Type *</label>
                  <select required value={data.formData.projectType || ''} onChange={(e) => updateFormData('projectType', e.target.value)} className="px-4 py-3 rounded-2xl bg-white/50 dark:bg-white/5 border border-white/60 dark:border-white/10 backdrop-blur-md focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm dark:text-inverse-on-surface">
                    <option value="">Select...</option>
                    {PROJECT_TYPES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <Input label="Estimated Cost (PKR) *" type="number" min="0" required value={data.formData.estimatedCost || ''} onChange={(e) => updateFormData('estimatedCost', e.target.value)} leadingIcon={<Icon name="payments" className="text-outline" />} />
                <Input label="Estimated Duration (days) *" type="number" min="1" required value={data.formData.estimatedDurationDays || ''} onChange={(e) => updateFormData('estimatedDurationDays', e.target.value)} leadingIcon={<Icon name="schedule" className="text-outline" />} />
                <Input label="Planned Start Date" type="date" value={data.formData.plannedStartDate || ''} onChange={(e) => updateFormData('plannedStartDate', e.target.value)} />
                <Input label="Contractor Name" value={data.formData.contractorName || ''} onChange={(e) => updateFormData('contractorName', e.target.value)} />
                <Input label="Contractor License #" value={data.formData.contractorLicense || ''} onChange={(e) => updateFormData('contractorLicense', e.target.value)} />
                <Textarea label="Additional notes" rows={3} value={data.formData.notes || ''} onChange={(e) => updateFormData('notes', e.target.value)} className="md:col-span-2" />
              </div>
            )}

            {data.type === 'event' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Event Name *" required value={data.formData.eventName || ''} onChange={(e) => updateFormData('eventName', e.target.value)} className="md:col-span-2" />
                <div className="flex flex-col gap-1.5">
                  <label className="text-label-bold uppercase text-on-surface-variant dark:text-outline-variant">Event Type</label>
                  <select value={data.formData.eventType || ''} onChange={(e) => updateFormData('eventType', e.target.value)} className="px-4 py-3 rounded-2xl bg-white/50 dark:bg-white/5 border border-white/60 dark:border-white/10 backdrop-blur-md focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm dark:text-inverse-on-surface">
                    <option value="">Select...</option>
                    {EVENT_TYPES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <Input label="Expected Attendees *" type="number" min="1" required value={data.formData.expectedAttendees || ''} onChange={(e) => updateFormData('expectedAttendees', e.target.value)} leadingIcon={<Icon name="groups" className="text-outline" />} />
                <Input label="Venue Address *" required value={data.formData.venueAddress || ''} onChange={(e) => updateFormData('venueAddress', e.target.value)} className="md:col-span-2" leadingIcon={<Icon name="location_on" className="text-outline" />} />
                <Input label="Starts At *" type="datetime-local" required value={data.formData.startsAt || ''} onChange={(e) => updateFormData('startsAt', e.target.value)} />
                <Input label="Ends At" type="datetime-local" value={data.formData.endsAt || ''} onChange={(e) => updateFormData('endsAt', e.target.value)} />
                <label className="flex items-center gap-2 text-body-sm cursor-pointer md:col-span-2">
                  <input type="checkbox" className="w-4 h-4 rounded accent-primary" checked={!!data.formData.alcoholServed} onChange={(e) => updateFormData('alcoholServed', e.target.checked)} />
                  Alcohol will be served (requires additional review)
                </label>
                <Textarea label="Description" rows={3} value={data.formData.description || ''} onChange={(e) => updateFormData('description', e.target.value)} className="md:col-span-2" />
              </div>
            )}

            {data.type === 'business_license' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Business Name *" required value={data.formData.businessName || ''} onChange={(e) => updateFormData('businessName', e.target.value)} className="md:col-span-2" leadingIcon={<Icon name="storefront" className="text-outline" />} />
                <Input label="Registration # *" required value={data.formData.registrationNumber || ''} onChange={(e) => updateFormData('registrationNumber', e.target.value)} />
                <div className="flex flex-col gap-1.5">
                  <label className="text-label-bold uppercase text-on-surface-variant dark:text-outline-variant">Business Type *</label>
                  <select required value={data.formData.businessType || ''} onChange={(e) => updateFormData('businessType', e.target.value)} className="px-4 py-3 rounded-2xl bg-white/50 dark:bg-white/5 border border-white/60 dark:border-white/10 backdrop-blur-md focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm dark:text-inverse-on-surface">
                    <option value="">Select...</option>
                    {BUSINESS_TYPES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <Input label="Business Address" value={data.formData.businessAddress || ''} onChange={(e) => updateFormData('businessAddress', e.target.value)} className="md:col-span-2" />
                <Input label="Employee Count" type="number" min="0" value={data.formData.employeeCount || ''} onChange={(e) => updateFormData('employeeCount', e.target.value)} />
                <Input label="Last Renewal Date" type="date" value={data.formData.lastRenewalDate || ''} onChange={(e) => updateFormData('lastRenewalDate', e.target.value)} />
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div>
            <CardHeader title="Supporting Documents" subtitle="Upload supporting paperwork (PDFs or images, up to 10 MB each)" icon={<Icon name="cloud_upload" className="text-primary" size={28} />} />
            <FileDrop
              files={files}
              onChange={setFiles}
              maxFiles={10}
              maxSize={10 * 1024 * 1024}
              accept="image/*,application/pdf"
              hint="Drop PDFs or images. Up to 10 files, 10 MB each."
              label=""
            />
          </div>
        )}

        {step === 4 && (
          <div>
            <CardHeader title="Review & Submit" subtitle="Double-check before sending" icon={<Icon name="fact_check" className="text-primary" size={28} />} />
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <ReviewRow label="Permit Type" value={selectedType?.label} />
              <ReviewRow label="Estimated Fee" value={`PKR ${feeFor(data.type, data.formData).toLocaleString()}`} />
              <ReviewRow label="Applicant" value={data.applicant.name} />
              <ReviewRow label="Email" value={data.applicant.email} />
              <ReviewRow label="Phone" value={data.applicant.phone || '—'} />
              {Object.entries(data.formData).map(([key, val]) => (
                <ReviewRow key={key} label={prettify(key)} value={String(val)} />
              ))}
              <ReviewRow label="Documents" value={files.length === 0 ? 'None attached' : `${files.length} file${files.length === 1 ? '' : 's'}`} />
            </dl>
            <p className="text-body-sm text-on-surface-variant dark:text-outline-variant">
              By submitting, you confirm the information is accurate. The portal will notify you at every status change.
            </p>
          </div>
        )}

        {error && <p className="text-body-sm text-error mt-4">{error}</p>}

        <div className="flex justify-between items-center mt-8">
          <div className="flex gap-3">
            <Button as={Link} to="/permits" variant="ghost">
              <Icon name="arrow_back" /> Cancel
            </Button>
            {step > 0 && (
              <Button type="button" variant="outline" onClick={back}>
                Back
              </Button>
            )}
          </div>
          {step < STEPS.length - 1 ? (
            <Button type="button" variant="vibrant" onClick={next}>
              Continue <Icon name="arrow_forward" />
            </Button>
          ) : (
            <Button type="button" variant="vibrant" onClick={handleSubmit} loading={submitting}>
              Submit Application
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

function ReviewRow({ label, value }) {
  return (
    <div className="p-3 rounded-2xl bg-white/40 dark:bg-white/5 border border-white/60 dark:border-white/10">
      <dt className="text-label-bold uppercase text-outline text-[11px]">{label}</dt>
      <dd className="text-body-sm font-medium mt-1 break-words">{value || '—'}</dd>
    </div>
  );
}

function prettify(key) {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
}
