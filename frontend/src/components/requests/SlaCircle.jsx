import { useCountdown, slaToneFor, SLA_TONE_COLORS } from '../../hooks/useCountdown.js';

const SIZE = 200;
const STROKE = 10;
const RADIUS = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * RADIUS;

export function SlaCircle({ deadline, createdAt, status, label = 'Resolution SLA' }) {
  const cd = useCountdown(deadline);
  const isResolved = status === 'resolved' || status === 'closed';

  if (!deadline) return null;

  const created = createdAt ? new Date(createdAt).getTime() : null;
  const target = new Date(deadline).getTime();
  const totalMs = created ? target - created : null;
  const remainingMs = cd ? target - (Date.now() - (cd.diffMs - (target - Date.now()))) : 0;
  const liveRemaining = cd ? cd.diffMs : 0;
  const tone = isResolved ? 'green' : slaToneFor(liveRemaining, totalMs);
  const colors = SLA_TONE_COLORS[tone];

  let fraction = 1;
  if (!isResolved && totalMs > 0) {
    fraction = Math.max(0, Math.min(1, liveRemaining / totalMs));
  }
  const dashOffset = CIRC * (1 - fraction);

  const labelText = isResolved
    ? 'RESOLVED'
    : cd.breached
    ? 'BREACHED'
    : cd.days >= 1
    ? `${cd.days}d ${cd.pad(cd.hours)}h`
    : `${cd.pad(cd.hours)}:${cd.pad(cd.minutes)}:${cd.pad(cd.seconds)}`;

  const sublabel = isResolved ? '' : cd.breached ? 'PAST DUE' : cd.days >= 1 ? 'REMAINING' : 'HOURS LEFT';

  return (
    <div className="flex flex-col items-center justify-center text-center">
      <h4 className="text-label-bold font-bold text-outline mb-6 tracking-widest uppercase">{label}</h4>
      <div className="relative flex items-center justify-center" style={{ width: SIZE, height: SIZE }}>
        <svg
          width={SIZE}
          height={SIZE}
          className="transform -rotate-90 drop-shadow-md"
          aria-hidden="true"
        >
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="transparent"
            strokeWidth={STROKE}
            stroke="rgba(255,255,255,0.4)"
          />
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="transparent"
            strokeWidth={STROKE}
            stroke={colors.ring}
            strokeDasharray={CIRC}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            className={`transition-all duration-1000 ${cd.breached && !isResolved ? 'animate-pulse' : ''}`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={`text-display-lg font-display leading-none ${
              cd.breached && !isResolved ? 'animate-pulse' : ''
            }`}
            style={{ color: tone === 'green' ? undefined : colors.text }}
          >
            {labelText}
          </span>
          {sublabel && (
            <span
              className="text-label-bold font-extrabold mt-2 uppercase"
              style={{ color: colors.label }}
            >
              {sublabel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
