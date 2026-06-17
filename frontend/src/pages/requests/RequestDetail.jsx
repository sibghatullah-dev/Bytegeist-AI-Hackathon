import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { API_URL } from '../../lib/env.js';
import { fetchRequest, updateRequest, addComment } from '../../lib/requestsApi.js';
import { fetchStaff } from '../../lib/staffApi.js';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Textarea } from '../../components/ui/Input.jsx';
import { Pill } from '../../components/ui/Pill.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { StatusPipeline } from '../../components/requests/StatusPipeline.jsx';
import { StatusBadge, STATUS_META } from '../../components/requests/StatusBadge.jsx';
import { SlaCircle } from '../../components/requests/SlaCircle.jsx';

const ASSET_HOST = API_URL.replace(/\/api\/v1$/, '');
const PRIORITY_TONE = { low: 'neutral', medium: 'primary', high: 'tertiary', emergency: 'error' };
const STATUS_OPTIONS = [
  'submitted',
  'under_review',
  'assigned',
  'in_progress',
  'resolved',
  'closed',
];

function attachmentUrl(path) {
  if (!path) return '#';
  if (/^https?:/.test(path)) return path;
  return `${ASSET_HOST}${path}`;
}

function formatDateTime(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString();
}

export default function RequestDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [statusNote, setStatusNote] = useState('');
  const [pendingStatus, setPendingStatus] = useState('');
  const [comment, setComment] = useState('');
  const [internal, setInternal] = useState(false);
  const [posting, setPosting] = useState(false);
  const [commentError, setCommentError] = useState(null);
  const [staffMembers, setStaffMembers] = useState([]);

  useEffect(() => {
    let cancelled = false;
    fetchRequest(id)
      .then((d) => {
        if (!cancelled) {
          setData(d);
          setPendingStatus(d.request.status);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message || 'Failed to load request');
      });

    if (['dept_admin', 'super_admin'].includes(user.role)) {
      fetchStaff()
        .then((d) => {
          if (!cancelled) setStaffMembers(d.staff || []);
        })
        .catch((err) => console.warn('Failed to load staff:', err));
    }

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) {
    return (
      <Card>
        <p className="text-body-md text-error">{error}</p>
        <Button as={Link} to="/requests" variant="ghost" className="mt-4">
          Back to list
        </Button>
      </Card>
    );
  }

  if (!data) {
    return (
      <div className="space-y-section-gap">
        <Skeleton height={120} />
        <Skeleton height={200} />
        <Skeleton height={140} />
      </div>
    );
  }

  const { request, comments } = data;
  const canEdit =
    user.role === 'super_admin' ||
    ((user.role === 'staff' || user.role === 'dept_admin') &&
      String(request.department._id) === String(user.department));
  const isOwner = String(request.submittedBy._id) === String(user.id);
  const isResolvedOrClosed = request.status === 'resolved' || request.status === 'closed';

  async function handleStatusUpdate() {
    if (!pendingStatus || pendingStatus === request.status) return;
    setUpdating(true);
    try {
      const updated = await updateRequest(id, { status: pendingStatus, note: statusNote });
      setData((d) => ({ ...d, request: updated }));
      setStatusNote('');
    } catch (err) {
      setError(err.response?.data?.message || 'Status update failed');
    } finally {
      setUpdating(false);
    }
  }

  async function handleSelfAssign() {
    setUpdating(true);
    try {
      const updated = await updateRequest(id, { assignedTo: user.id });
      setData((d) => ({ ...d, request: updated }));
      setPendingStatus(updated.status);
    } catch (err) {
      setError(err.response?.data?.message || 'Assign failed');
    } finally {
      setUpdating(false);
    }
  }

  async function handleComment(e) {
    e.preventDefault();
    if (comment.trim().length < 1) return;
    setPosting(true);
    setCommentError(null);
    try {
      const c = await addComment(id, comment, internal);
      setData((d) => ({ ...d, comments: [...d.comments, c] }));
      setComment('');
      setInternal(false);
    } catch (err) {
      setCommentError(err.response?.data?.message || 'Post failed');
    } finally {
      setPosting(false);
    }
  }

  return (
    <div className="space-y-section-gap">
      <div className="flex items-center gap-2 text-label-bold text-outline">
        <Link to="/" className="hover:text-primary uppercase tracking-widest">
          Dashboard
        </Link>
        <Icon name="chevron_right" size={16} className="opacity-40" />
        <Link to="/requests" className="hover:text-primary uppercase tracking-widest">
          Requests
        </Link>
        <Icon name="chevron_right" size={16} className="opacity-40" />
        <span className="text-primary uppercase tracking-widest">{request.ticketId}</span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter items-stretch">
        <Card className="xl:col-span-2">
          <div className="flex-1 min-w-0">
            <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
              Ticket #{request.ticketId}
            </span>
            <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1 leading-tight">
              {request.title}
            </h2>
            <div className="flex flex-wrap gap-2 mt-4">
              <StatusBadge status={request.status} />
              <Pill tone={PRIORITY_TONE[request.priority]} icon={<Icon name="priority_high" size={14} />}>
                {request.priority.toUpperCase()}
              </Pill>
              <Pill tone="neutral" icon={<Icon name="apartment" size={14} />}>
                {request.department?.name}
              </Pill>
              <Pill tone="neutral">{request.category}</Pill>
              {request.slaBreached && (
                <Pill tone="error" icon={<Icon name="error" size={14} />}>SLA BREACHED</Pill>
              )}
            </div>
          </div>
          <StatusPipeline status={request.status} />
        </Card>

        <Card className="xl:col-span-1 flex flex-col items-center justify-center">
          <SlaCircle
            deadline={request.slaDeadline}
            createdAt={request.createdAt}
            status={request.status}
          />
          <p className="mt-6 text-body-sm text-on-surface-variant dark:text-outline-variant text-center leading-relaxed">
            Due {formatDateTime(request.slaDeadline)}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter items-start">
        <div className="lg:col-span-2 flex flex-col gap-gutter">
          <Card>
            <CardHeader
              icon={<Icon name="info" className="text-primary" size={28} />}
              title="Description"
            />
            <p className="text-body-md text-on-surface-variant dark:text-outline-variant whitespace-pre-wrap leading-relaxed">
              {request.description}
            </p>
            {request.location?.address && (
              <div className="flex items-center gap-2 mt-6 p-4 rounded-2xl bg-white/40 dark:bg-white/5 border border-white/60 dark:border-white/10">
                <Icon name="location_on" className="text-primary" />
                <span className="text-body-sm">{request.location.address}</span>
              </div>
            )}
          </Card>

          {request.attachments?.length > 0 && (
            <Card>
              <CardHeader
                icon={<Icon name="attach_file" className="text-primary" size={28} />}
                title="Attachments"
                subtitle={`${request.attachments.length} file${request.attachments.length === 1 ? '' : 's'}`}
              />
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {request.attachments.map((a) => (
                  <a
                    key={a.filename}
                    href={attachmentUrl(a.path)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-2xl overflow-hidden border border-white/60 dark:border-white/10 bg-white/40 dark:bg-white/5 hover:border-primary/60 transition-all aspect-square flex flex-col items-center justify-center p-3 group"
                  >
                    {a.mimeType?.startsWith('image/') ? (
                      <img
                        src={attachmentUrl(a.path)}
                        alt={a.originalName}
                        className="w-full h-full object-cover rounded-xl group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <>
                        <Icon name="description" size={40} className="text-primary mb-2" />
                        <p className="text-body-sm font-medium truncate w-full text-center">
                          {a.originalName}
                        </p>
                      </>
                    )}
                  </a>
                ))}
              </div>
            </Card>
          )}

          <Card>
            <CardHeader
              icon={<Icon name="forum" className="text-primary" size={28} />}
              title="Activity & Comments"
              subtitle={`${comments.length} comment${comments.length === 1 ? '' : 's'}`}
            />
            <ul className="flex flex-col gap-4 mb-6">
              {comments.length === 0 && (
                <li className="text-body-sm text-on-surface-variant dark:text-outline-variant italic">
                  No comments yet.
                </li>
              )}
              {comments.map((c) => (
                <li
                  key={c._id}
                  className={`p-4 rounded-2xl border ${
                    c.isInternal
                      ? 'bg-amber-500/10 border-amber-500/30'
                      : 'bg-white/40 dark:bg-white/5 border-white/60 dark:border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-body-sm">{c.author?.name || 'Unknown'}</span>
                      <Pill tone="neutral" className="text-[10px]">
                        {(c.author?.role || '').replace('_', ' ')}
                      </Pill>
                      {c.isInternal && (
                        <Pill tone="warning" className="text-[10px]" icon={<Icon name="lock" size={12} />}>
                          INTERNAL
                        </Pill>
                      )}
                    </div>
                    <span className="text-body-sm text-on-surface-variant dark:text-outline-variant">
                      {formatDateTime(c.createdAt)}
                    </span>
                  </div>
                  <p className="text-body-md whitespace-pre-wrap">{c.body}</p>
                </li>
              ))}
            </ul>

            <form onSubmit={handleComment} className="flex flex-col gap-3">
              <Textarea
                label="Add a comment"
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={canEdit ? 'Update the resident or leave an internal note...' : 'Add a follow-up...'}
                required
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                {canEdit && (
                  <label className="flex items-center gap-2 text-body-sm cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={internal}
                      onChange={(e) => setInternal(e.target.checked)}
                      className="w-4 h-4 rounded accent-amber-500"
                    />
                    <Icon name="lock" size={16} className="text-amber-600 dark:text-amber-300" />
                    Internal-only note (resident won't see this)
                  </label>
                )}
                <div className="flex items-center gap-2 ml-auto">
                  {commentError && <p className="text-body-sm text-error">{commentError}</p>}
                  <Button type="submit" variant="vibrant" loading={posting} disabled={!comment.trim()}>
                    Post
                  </Button>
                </div>
              </div>
            </form>
          </Card>
        </div>

        <div className="flex flex-col gap-gutter">
          <Card>
            <CardHeader
              icon={<Icon name="person" className="text-primary" size={28} />}
              title="People"
            />
            <div className="flex flex-col gap-3 text-body-sm">
              <div>
                <p className="text-label-bold uppercase text-outline">Submitted by</p>
                <p className="font-medium mt-1">{request.submittedBy?.name}</p>
                <p className="text-on-surface-variant dark:text-outline-variant">{request.submittedBy?.email}</p>
              </div>
              <div>
                <p className="text-label-bold uppercase text-outline">Assigned to</p>
                {canEdit && ['dept_admin', 'super_admin'].includes(user.role) ? (
                  <div className="mt-1 flex gap-2">
                    <select
                      className="px-3 py-2 rounded-xl bg-white/50 dark:bg-white/5 border border-white/60 dark:border-white/10 text-body-sm outline-none focus:border-primary flex-1"
                      value={request.assignedTo?._id || request.assignedTo?.id || ''}
                      onChange={async (e) => {
                        const val = e.target.value;
                        setUpdating(true);
                        try {
                          const updated = await updateRequest(id, { assignedTo: val || null });
                          setData((d) => ({ ...d, request: updated }));
                          setPendingStatus(updated.status);
                        } catch (err) {
                          setError(err.response?.data?.message || 'Assign failed');
                        } finally {
                          setUpdating(false);
                        }
                      }}
                      disabled={updating}
                    >
                      <option value="">Unassigned</option>
                      {staffMembers
                        .filter(
                          (s) =>
                            String(s.department?._id || s.department?.id || s.department) ===
                            String(request.department?._id || request.department?.id || request.department)
                        )
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.email})
                          </option>
                        ))}
                    </select>
                  </div>
                ) : request.assignedTo ? (
                  <>
                    <p className="font-medium mt-1">{request.assignedTo.name}</p>
                    <p className="text-on-surface-variant dark:text-outline-variant">{request.assignedTo.email}</p>
                  </>
                ) : (
                  <p className="text-on-surface-variant dark:text-outline-variant italic mt-1">Unassigned</p>
                )}
                {canEdit && user.role === 'staff' && !request.assignedTo && (
                  <Button variant="ghost" className="mt-2" onClick={handleSelfAssign} loading={updating}>
                    Self-assign
                  </Button>
                )}
              </div>
              <div>
                <p className="text-label-bold uppercase text-outline">Created</p>
                <p className="font-medium mt-1">{formatDateTime(request.createdAt)}</p>
              </div>
              {request.resolvedAt && (
                <div>
                  <p className="text-label-bold uppercase text-outline">Resolved</p>
                  <p className="font-medium mt-1">{formatDateTime(request.resolvedAt)}</p>
                </div>
              )}
            </div>
          </Card>

          {canEdit && (
            <Card>
              <CardHeader
                icon={<Icon name="edit" className="text-primary" size={28} />}
                title="Update Status"
              />
              <div className="flex flex-col gap-3">
                <select
                  value={pendingStatus}
                  onChange={(e) => setPendingStatus(e.target.value)}
                  className="px-4 py-3 rounded-2xl bg-white/50 dark:bg-white/5 border border-white/60 dark:border-white/10 backdrop-blur-md focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm dark:text-inverse-on-surface"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_META[s]?.label || s}
                    </option>
                  ))}
                </select>
                <Textarea
                  rows={3}
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Optional note about this transition..."
                />
                <Button
                  type="button"
                  variant="vibrant"
                  loading={updating}
                  disabled={pendingStatus === request.status}
                  onClick={handleStatusUpdate}
                >
                  Update Status
                </Button>
              </div>
            </Card>
          )}

          {isOwner && isResolvedOrClosed && !request.rating && (
            <Card>
              <CardHeader
                icon={<Icon name="star" className="text-tertiary" size={28} />}
                title="Rate this resolution"
                subtitle="Help us improve city services"
              />
              <p className="text-body-sm text-on-surface-variant dark:text-outline-variant mb-3">
                Rating submission lands in a later polish commit; rate via API for now.
              </p>
            </Card>
          )}

          {request.rating && (
            <Card>
              <CardHeader
                icon={<Icon name="star" className="text-tertiary" size={28} />}
                title={`Rated ${request.rating} / 5`}
              />
              {request.ratingComment && (
                <p className="text-body-sm text-on-surface-variant dark:text-outline-variant italic">
                  "{request.ratingComment}"
                </p>
              )}
            </Card>
          )}

          <Button as={Link} to="/requests" variant="ghost">
            <Icon name="arrow_back" /> Back to list
          </Button>
        </div>
      </div>
    </div>
  );
}
