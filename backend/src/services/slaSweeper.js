import { Request, User } from '../models/index.js';
import { notifySlaBreach, notifySlaWarning } from './notifications.js';

const SWEEP_INTERVAL_MS = 60_000;
const WARNING_FRACTION = 0.2;
const WARNING_MAX_HOURS = 1;

let timer = null;
let lastSweepAt = null;
let lastSweepCounts = { breached: 0, warned: 0, scanned: 0 };

async function adminsForDept(departmentId) {
  if (!departmentId) return [];
  return User.find({
    role: 'dept_admin',
    department: departmentId,
    isActive: true,
  }).lean();
}

async function sweep() {
  const now = new Date();
  let breached = 0;
  let warned = 0;

  const candidates = await Request.find({
    status: { $nin: ['resolved', 'closed'] },
    slaDeadline: { $ne: null },
    $or: [{ slaBreached: false }, { slaWarningSent: false }],
  }).populate('department', '_id');

  for (const req of candidates) {
    const deadline = req.slaDeadline.getTime();
    const created = req.createdAt.getTime();
    const totalWindow = deadline - created;
    const remaining = deadline - now.getTime();
    const isBreached = remaining <= 0;

    if (isBreached && !req.slaBreached) {
      req.slaBreached = true;
      req.escalated = true;
      req.escalatedAt = now;
      await req.save();
      const deptAdmins = await adminsForDept(req.department._id);
      await notifySlaBreach({ request: req, deptAdmins });
      breached++;
      continue;
    }

    if (!req.slaWarningSent && !isBreached && totalWindow > 0) {
      const fractionLeft = remaining / totalWindow;
      const hoursLeft = remaining / 3_600_000;
      const approaching = fractionLeft <= WARNING_FRACTION || hoursLeft <= WARNING_MAX_HOURS;
      if (approaching) {
        req.slaWarningSent = true;
        await req.save();
        const deptAdmins = await adminsForDept(req.department._id);
        await notifySlaWarning({ request: req, deptAdmins });
        warned++;
      }
    }
  }

  lastSweepAt = now;
  lastSweepCounts = { breached, warned, scanned: candidates.length };
  if (breached || warned) {
    console.log(`[sla] swept ${candidates.length}: ${breached} breached, ${warned} warned`);
  }
}

export function startSlaSweeper() {
  if (timer) return;
  sweep().catch((err) => console.error('[sla] initial sweep failed:', err.message));
  timer = setInterval(() => {
    sweep().catch((err) => console.error('[sla] sweep failed:', err.message));
  }, SWEEP_INTERVAL_MS);
  console.log(`[sla] sweeper started, interval ${SWEEP_INTERVAL_MS}ms`);
}

export function stopSlaSweeper() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

export function getSweeperStatus() {
  return { lastSweepAt, lastSweepCounts, running: !!timer };
}

export async function runSweepNow() {
  await sweep();
  return getSweeperStatus();
}
