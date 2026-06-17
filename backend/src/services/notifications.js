import { Notification } from '../models/index.js';
import { sendEmail } from './email.js';

export async function createNotification({
  user,
  type,
  title,
  message = '',
  relatedTo = {},
  link = '',
}) {
  if (!user) return null;
  return Notification.create({
    user: user._id || user,
    type,
    title,
    message,
    relatedTo,
    link,
    isRead: false,
  });
}

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

function buildLink(path = '') {
  if (!path) return FRONTEND_URL;
  if (/^https?:/.test(path)) return path;
  return `${FRONTEND_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

export async function notifyStatusChange({ request, submitter, newStatus, note, actor }) {
  if (!submitter) return;
  const link = `/requests/${request._id}`;
  await createNotification({
    user: submitter,
    type: 'status_change',
    title: `${request.ticketId}: ${newStatus.replace('_', ' ')}`,
    message: note || `Your request was moved to ${newStatus.replace('_', ' ')}.`,
    relatedTo: { kind: 'Request', id: request._id },
    link,
  });

  const submitterEmail = submitter.email;
  if (!submitterEmail) return;
  await sendEmail({
    to: submitterEmail,
    subject: `Update on ${request.ticketId}: now ${newStatus.replace('_', ' ')}`,
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:560px;margin:auto;padding:20px">
        <h2 style="color:#004ac6">CivicConnect</h2>
        <p>Your request <strong>${request.ticketId}</strong> "${request.title}" has been updated.</p>
        <p>
          <span style="display:inline-block;padding:6px 12px;border-radius:8px;background:#dbe1ff;color:#004ac6;font-weight:600">${newStatus
            .replace('_', ' ')
            .toUpperCase()}</span>
        </p>
        ${note ? `<p style="color:#434655">${note}</p>` : ''}
        ${actor ? `<p style="color:#737686">Updated by ${actor.name} (${actor.role.replace('_', ' ')})</p>` : ''}
        <p><a href="${buildLink(link)}" style="color:#2563eb">View request</a></p>
      </div>`,
  });
}

export async function notifyAssignment({ request, assignee, actor }) {
  if (!assignee) return;
  await createNotification({
    user: assignee,
    type: 'status_change',
    title: `Assigned: ${request.ticketId}`,
    message: `${actor?.name || 'Admin'} assigned this request to you.`,
    relatedTo: { kind: 'Request', id: request._id },
    link: `/requests/${request._id}`,
  });
}

export async function notifySlaBreach({ request, deptAdmins }) {
  if (!deptAdmins?.length) return;
  const link = `/requests/${request._id}`;
  const title = `SLA breach: ${request.ticketId}`;
  const message = `"${request.title}" passed its SLA deadline.`;

  await Promise.all(
    deptAdmins.map((admin) =>
      createNotification({
        user: admin,
        type: 'sla_breach',
        title,
        message,
        relatedTo: { kind: 'Request', id: request._id },
        link,
      })
    )
  );

  const adminEmails = deptAdmins.map((a) => a.email).filter(Boolean);
  if (adminEmails.length === 0) return;
  await sendEmail({
    to: adminEmails.join(','),
    subject: `[Escalation] ${title}`,
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:560px;margin:auto;padding:20px">
        <h2 style="color:#ba1a1a">SLA Breach Detected</h2>
        <p>Request <strong>${request.ticketId}</strong> passed its SLA deadline without resolution.</p>
        <p style="color:#434655">"${request.title}"</p>
        <p>Priority: <strong>${request.priority.toUpperCase()}</strong></p>
        <p>SLA was due: ${new Date(request.slaDeadline).toLocaleString()}</p>
        <p><a href="${buildLink(link)}" style="color:#2563eb">Open in CivicConnect</a></p>
      </div>`,
  });
}

export async function notifyPermitStatusChange({ permit, applicant, newStatus, note, actor }) {
  if (!applicant) return;
  const link = `/permits/${permit._id}`;
  const niceStatus = newStatus.replace('_', ' ');
  await createNotification({
    user: applicant,
    type: 'permit_update',
    title: `${permit.permitId}: ${niceStatus}`,
    message: note || `Your permit application moved to ${niceStatus}.`,
    relatedTo: { kind: 'Permit', id: permit._id },
    link,
  });

  if (!applicant.email) return;
  await sendEmail({
    to: applicant.email,
    subject: `Update on permit ${permit.permitId}: ${niceStatus}`,
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:560px;margin:auto;padding:20px">
        <h2 style="color:#004ac6">CivicConnect</h2>
        <p>Your permit application <strong>${permit.permitId}</strong> has been updated.</p>
        <p>
          <span style="display:inline-block;padding:6px 12px;border-radius:8px;background:#dbe1ff;color:#004ac6;font-weight:600">${niceStatus.toUpperCase()}</span>
        </p>
        ${note ? `<p style="color:#434655;border-left:3px solid #004ac6;padding:6px 10px;background:#f7f9fb">${note}</p>` : ''}
        ${actor ? `<p style="color:#737686">Reviewed by ${actor.name}</p>` : ''}
        <p><a href="${buildLink(link)}" style="color:#2563eb">Open in CivicConnect</a></p>
      </div>`,
  });
}

export async function notifySlaWarning({ request, deptAdmins }) {
  if (!deptAdmins?.length) return;
  const link = `/requests/${request._id}`;
  const title = `SLA warning: ${request.ticketId}`;
  const message = `"${request.title}" is approaching its SLA deadline.`;

  await Promise.all(
    deptAdmins.map((admin) =>
      createNotification({
        user: admin,
        type: 'sla_warning',
        title,
        message,
        relatedTo: { kind: 'Request', id: request._id },
        link,
      })
    )
  );

  const adminEmails = deptAdmins.map((a) => a.email).filter(Boolean);
  if (adminEmails.length === 0) return;
  await sendEmail({
    to: adminEmails.join(','),
    subject: `[Approaching SLA] ${title}`,
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:560px;margin:auto;padding:20px">
        <h2 style="color:#8e3c00">SLA Warning</h2>
        <p>Request <strong>${request.ticketId}</strong> is approaching its SLA deadline.</p>
        <p style="color:#434655">"${request.title}"</p>
        <p>SLA due: ${new Date(request.slaDeadline).toLocaleString()}</p>
        <p><a href="${buildLink(link)}" style="color:#2563eb">Open in CivicConnect</a></p>
      </div>`,
  });
}
