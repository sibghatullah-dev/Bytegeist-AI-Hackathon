import nodemailer from 'nodemailer';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.warn('[email] SMTP not configured, emails will be logged to console only');
    return null;
  }
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: false,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return transporter;
}

export async function sendEmail({ to, subject, text, html }) {
  const t = getTransporter();
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  if (!t) {
    console.log(`[email:dry-run] to=${to} subject="${subject}"\n${text || html}`);
    return { dryRun: true };
  }
  try {
    const info = await t.sendMail({ from, to, subject, text, html });
    return { messageId: info.messageId };
  } catch (err) {
    console.error('[email] send failed:', err.message);
    return { error: err.message };
  }
}

export async function sendOtpEmail(to, code) {
  return sendEmail({
    to,
    subject: 'Your CivicConnect verification code',
    text: `Your verification code is ${code}. It expires in 10 minutes.`,
    html: `<div style="font-family:system-ui,sans-serif"><h2>CivicConnect</h2><p>Your verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:4px">${code}</p><p style="color:#666">This code expires in 10 minutes. If you did not request this, you can ignore this email.</p></div>`,
  });
}
