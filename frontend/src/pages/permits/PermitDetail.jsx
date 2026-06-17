import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { API_URL } from '../../lib/env.js';
import {
  fetchPermit,
  updatePermit,
  resubmitPermit,
  uploadPermitDocuments,
  downloadCertificate,
  downloadReceipt,
} from '../../lib/permitsApi.js';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import { Pill } from '../../components/ui/Pill.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input, Textarea } from '../../components/ui/Input.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { FileDrop } from '../../components/ui/FileDrop.jsx';
import { PermitStatusPipeline } from '../../components/permits/PermitStatusPipeline.jsx';

const ASSET_HOST = API_URL.replace(/\/api\/v1$/, '');

const TYPE_LABEL = {
  construction: 'Construction',
  event: 'Event',
  business_license: 'Business License',
};

const STATUS_TONE = {
  submitted: 'neutral',
  doc_verification: 'primary',
  inspection_scheduled: 'secondary',
  approved: 'success',
  rejected: 'error',
};

function attachmentUrl(path) {
  if (!path) return '#';
  if (/^https?:/.test(path)) return path;
  return `${ASSET_HOST}${path}`;
}

function prettify(key) {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()).trim();
}

function formatDateTime(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString();
}

export default function PermitDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [permit, setPermit] = useState(null);
  const [error, setError] = useState(null);
  const [acting, setActing] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [scheduleMode, setScheduleMode] = useState(false);
  const [inspectionDate, setInspectionDate] = useState('');
  const [newDocs, setNewDocs] = useState([]);
  const [uploading, setUploading] = useState(false);
  const docInputRef = useRef(null);

  useEffect(() => {
    fetchPermit(id).then(setPermit).catch((err) => setError(err.response?.data?.message || 'Load failed'));
  }, [id]);

  if (error) {
    return (
      <Card>
        <p className="text-body-md text-error">{error}</p>
        <Button as={Link} to="/permits" variant="ghost" className="mt-4">Back</Button>
      </Card>
    );
  }
  if (!permit) {
    return (
      <div className="space-y-section-gap">
        <Skeleton height={120} />
        <Skeleton height={300} />
      </div>
    );
  }

  const formData = permit.formData || {};
  const applicantInfo = formData.applicant || {};
  const isApplicant = String(permit.applicant?._id) === String(user?.id);
  const canReview = ['staff', 'dept_admin', 'super_admin'].includes(user?.role);
  const isApproved = permit.status === 'approved';
  const isRejected = permit.status === 'rejected';

  async function doAction(payload) {
    setActing(true);
    setActionError(null);
    try {
      const updated = await updatePermit(id, payload);
      setPermit(updated);
      setRejectMode(false);
      setScheduleMode(false);
      setRejectReason('');
      setInspectionDate('');
    } catch (err) {
      setActionError(err.response?.data?.message || 'Action failed');
    } finally {
      setActing(false);
    }
  }

  async function handleResubmit() {
    setActing(true);
    setActionError(null);
    try {
      const updated = await resubmitPermit(id);
      setPermit(updated);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Resubmit failed');
    } finally {
      setActing(false);
    }
  }

  async function handleUpload() {
    if (newDocs.length === 0) return;
    setUploading(true);
    setActionError(null);
    try {
      const updated = await uploadPermitDocuments(id, newDocs);
      setPermit((p) => ({ ...p, documents: updated.documents }));
      setNewDocs([]);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  function submitReject() {
    if (!rejectReason.trim()) {
      setActionError('Rejection reason is required');
      return;
    }
    doAction({ status: 'rejected', rejectionReason: rejectReason.trim() });
  }

  function submitSchedule() {
    if (!inspectionDate) {
      setActionError('Pick an inspection date');
      return;
    }
    doAction({ status: 'inspection_scheduled', inspectionDate });
  }

  return (
    <div className="space-y-section-gap">
      <div className="flex items-center gap-2 text-label-bold text-outline">
        <Link to="/" className="hover:text-primary uppercase tracking-widest">Dashboard</Link>
        <Icon name="chevron_right" size={16} className="opacity-40" />
        <Link to="/permits" className="hover:text-primary uppercase tracking-widest">Permits</Link>
        <Icon name="chevron_right" size={16} className="opacity-40" />
        <span className="text-primary uppercase tracking-widest">{permit.permitId}</span>
      </div>

      <Card>
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-6">
          <div className="flex-1 min-w-0">
            <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
              Application {permit.permitId}
            </span>
            <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">
              {formData.eventName || formData.businessName || formData.projectAddress || TYPE_LABEL[permit.type]}
            </h2>
            <div className="flex flex-wrap gap-2 mt-4">
              <Pill tone={STATUS_TONE[permit.status] || 'neutral'} icon={<Icon name="info" size={14} />}>
                {permit.status.replace('_', ' ').toUpperCase()}
              </Pill>
              <Pill tone="primary" icon={<Icon name="description" size={14} />}>{TYPE_LABEL[permit.type]}</Pill>
              <Pill tone="neutral" icon={<Icon name="payments" size={14} />}>Fee: PKR {permit.fee?.toLocaleString() || 0}</Pill>
              {permit.inspectionDate && (
                <Pill tone="secondary" icon={<Icon name="event" size={14} />}>
                  Inspection: {formatDateTime(permit.inspectionDate)}
                </Pill>
              )}
            </div>
          </div>
          <Button as={Link} to="/permits" variant="ghost">
            <Icon name="arrow_back" /> All permits
          </Button>
        </div>

        <PermitStatusPipeline status={permit.status} />

        {isRejected && permit.rejectionReason && (
          <div className="mt-6 p-4 rounded-2xl bg-error/10 border border-error/30">
            <h4 className="text-label-bold uppercase text-error mb-1">Rejection Reason</h4>
            <p className="text-body-md text-on-surface dark:text-inverse-on-surface">{permit.rejectionReason}</p>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter items-start">
        <div className="lg:col-span-2 flex flex-col gap-gutter">
          <Card>
            <CardHeader icon={<Icon name="assignment" className="text-primary" size={28} />} title="Application Details" />
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {Object.entries(formData)
                .filter(([k]) => k !== 'applicant')
                .map(([key, value]) => (
                  <div key={key} className="p-3 rounded-2xl bg-white/40 dark:bg-white/5 border border-white/60 dark:border-white/10">
                    <dt className="text-label-bold uppercase text-outline text-[11px]">{prettify(key)}</dt>
                    <dd className="text-body-sm font-medium mt-1 break-words">
                      {typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value)}
                    </dd>
                  </div>
                ))}
            </dl>
          </Card>

          <Card>
            <CardHeader
              icon={<Icon name="attach_file" className="text-primary" size={28} />}
              title="Documents"
              subtitle={`${permit.documents?.length || 0} on file`}
            />
            {permit.documents?.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
                {permit.documents.map((d) => (
                  <a
                    key={d.filename}
                    href={attachmentUrl(d.path)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-2xl overflow-hidden border border-white/60 dark:border-white/10 bg-white/40 dark:bg-white/5 hover:border-primary/60 transition-all aspect-square flex flex-col items-center justify-center p-3 group"
                  >
                    {d.mimeType?.startsWith('image/') ? (
                      <img
                        src={attachmentUrl(d.path)}
                        alt={d.originalName}
                        className="w-full h-full object-cover rounded-xl group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <>
                        <Icon name="description" size={40} className="text-primary mb-2" />
                        <p className="text-body-sm font-medium truncate w-full text-center">{d.originalName}</p>
                      </>
                    )}
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-body-sm text-on-surface-variant dark:text-outline-variant italic mb-4">No documents yet.</p>
            )}

            {isApplicant && !isApproved && (
              <>
                <hr className="border-white/40 dark:border-white/10 my-4" />
                <FileDrop
                  files={newDocs}
                  onChange={setNewDocs}
                  maxFiles={10}
                  maxSize={10 * 1024 * 1024}
                  accept="image/*,application/pdf"
                  label="Add more documents"
                  hint="Useful if reviewers asked for additional paperwork."
                />
                {newDocs.length > 0 && (
                  <div className="flex justify-end mt-3">
                    <Button variant="vibrant" onClick={handleUpload} loading={uploading}>
                      Upload {newDocs.length} file{newDocs.length === 1 ? '' : 's'}
                    </Button>
                  </div>
                )}
              </>
            )}
          </Card>

          <Card>
            <CardHeader
              icon={<Icon name="history" className="text-primary" size={28} />}
              title="Activity Log"
              subtitle={`${permit.statusHistory?.length || 0} event${permit.statusHistory?.length === 1 ? '' : 's'}`}
            />
            <ol className="flex flex-col gap-3">
              {(permit.statusHistory || []).map((h, i) => (
                <li
                  key={i}
                  className="p-3 rounded-2xl bg-white/40 dark:bg-white/5 border border-white/60 dark:border-white/10"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Pill tone={STATUS_TONE[h.status] || 'neutral'}>{h.status.replace('_', ' ').toUpperCase()}</Pill>
                    <span className="text-body-sm text-on-surface-variant dark:text-outline-variant">{formatDateTime(h.at)}</span>
                  </div>
                  {h.note && <p className="text-body-sm mt-2">{h.note}</p>}
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="flex flex-col gap-gutter">
          <Card>
            <CardHeader icon={<Icon name="person" className="text-primary" size={28} />} title="Applicant" />
            <div className="flex flex-col gap-2 text-body-sm">
              <div>
                <p className="text-label-bold uppercase text-outline">Name</p>
                <p className="font-medium mt-1">{applicantInfo.name || permit.applicant?.name}</p>
              </div>
              <div>
                <p className="text-label-bold uppercase text-outline">Email</p>
                <p className="font-medium mt-1">{applicantInfo.email || permit.applicant?.email}</p>
              </div>
              {(applicantInfo.phone || permit.applicant?.phone) && (
                <div>
                  <p className="text-label-bold uppercase text-outline">Phone</p>
                  <p className="font-medium mt-1">{applicantInfo.phone || permit.applicant?.phone}</p>
                </div>
              )}
              <div>
                <p className="text-label-bold uppercase text-outline">Submitted</p>
                <p className="font-medium mt-1">{formatDateTime(permit.createdAt)}</p>
              </div>
              {permit.reviewedBy && (
                <div>
                  <p className="text-label-bold uppercase text-outline">Last reviewed by</p>
                  <p className="font-medium mt-1">{permit.reviewedBy.name}</p>
                  <p className="text-on-surface-variant dark:text-outline-variant">{formatDateTime(permit.reviewedAt)}</p>
                </div>
              )}
            </div>
          </Card>

          {canReview && !isApproved && !isRejected && (
            <Card>
              <CardHeader icon={<Icon name="gavel" className="text-primary" size={28} />} title="Review" />

              {!rejectMode && !scheduleMode && (
                <div className="flex flex-col gap-3">
                  {permit.status === 'submitted' && (
                    <Button
                      variant="primary"
                      loading={acting}
                      onClick={() => doAction({ status: 'doc_verification', note: 'Documents under verification' })}
                    >
                      <Icon name="fact_check" /> Start Verification
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    loading={acting}
                    onClick={() => setScheduleMode(true)}
                  >
                    <Icon name="event" /> Schedule Inspection
                  </Button>
                  <Button
                    variant="vibrant"
                    loading={acting}
                    onClick={() => doAction({ status: 'approved', note: 'Approved' })}
                  >
                    <Icon name="task_alt" /> Approve
                  </Button>
                  <Button
                    variant="danger"
                    loading={acting}
                    onClick={() => setRejectMode(true)}
                  >
                    <Icon name="cancel" /> Reject...
                  </Button>
                </div>
              )}

              {rejectMode && (
                <div className="flex flex-col gap-3">
                  <Textarea
                    label="Rejection Reason (required)"
                    rows={4}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    autoFocus
                    placeholder="Be specific so the applicant knows what to correct..."
                  />
                  <div className="flex gap-2 justify-end">
                    <Button variant="ghost" onClick={() => { setRejectMode(false); setRejectReason(''); setActionError(null); }}>Cancel</Button>
                    <Button variant="danger" loading={acting} onClick={submitReject}>
                      Confirm Rejection
                    </Button>
                  </div>
                </div>
              )}

              {scheduleMode && (
                <div className="flex flex-col gap-3">
                  <Input
                    label="Inspection Date"
                    type="datetime-local"
                    value={inspectionDate}
                    onChange={(e) => setInspectionDate(e.target.value)}
                    leadingIcon={<Icon name="event" className="text-outline" />}
                  />
                  <div className="flex gap-2 justify-end">
                    <Button variant="ghost" onClick={() => { setScheduleMode(false); setInspectionDate(''); setActionError(null); }}>Cancel</Button>
                    <Button variant="secondary" loading={acting} onClick={submitSchedule}>
                      Schedule
                    </Button>
                  </div>
                </div>
              )}

              {actionError && <p className="text-body-sm text-error mt-3">{actionError}</p>}
            </Card>
          )}

          {isApplicant && isRejected && (
            <Card>
              <CardHeader icon={<Icon name="refresh" className="text-primary" size={28} />} title="Resubmit with corrections" />
              <p className="text-body-sm text-on-surface-variant dark:text-outline-variant mb-3">
                Upload corrected documents above, then resubmit your application to restart the review.
              </p>
              <Button variant="vibrant" loading={acting} onClick={handleResubmit}>
                Resubmit Application
              </Button>
              {actionError && <p className="text-body-sm text-error mt-3">{actionError}</p>}
            </Card>
          )}

          {isApproved && (
            <Card>
              <CardHeader
                icon={<Icon name="verified" className="text-emerald-600 dark:text-emerald-400" size={28} />}
                title="Approved"
                subtitle={permit.certificate?.expiresAt ? `Valid until ${formatDateTime(permit.certificate.expiresAt)}` : 'Valid for 1 year'}
              />
              <div className="flex flex-col gap-3">
                <Button variant="vibrant" onClick={() => downloadCertificate(id, permit.permitId)}>
                  <Icon name="picture_as_pdf" /> Download Certificate
                </Button>
                <Button variant="ghost" onClick={() => downloadReceipt(id, permit.permitId)}>
                  <Icon name="receipt_long" /> Download Receipt
                </Button>
                <p className="text-body-sm text-on-surface-variant dark:text-outline-variant">
                  Certificate includes permit number, expiry, and a scannable QR code linking to the verification record.
                </p>
              </div>
            </Card>
          )}

          {!isApproved && (
            <Card>
              <CardHeader
                icon={<Icon name="receipt_long" className="text-primary" size={28} />}
                title="Payment Receipt"
              />
              <p className="text-body-sm text-on-surface-variant dark:text-outline-variant mb-3">
                Estimated fee for this application.
              </p>
              <Button variant="ghost" onClick={() => downloadReceipt(id, permit.permitId)}>
                <Icon name="download" /> Download Receipt (PKR {permit.fee?.toLocaleString() || 0})
              </Button>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
