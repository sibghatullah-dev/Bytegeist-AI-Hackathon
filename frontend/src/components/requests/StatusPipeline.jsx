import { Icon } from '../ui/Icon.jsx';

const STEPS = [
  { value: 'submitted', label: 'Submitted', icon: 'inbox' },
  { value: 'under_review', label: 'Review', icon: 'search' },
  { value: 'assigned', label: 'Assigned', icon: 'assignment_ind' },
  { value: 'in_progress', label: 'Active', icon: 'sync' },
  { value: 'resolved', label: 'Resolved', icon: 'verified' },
];

function progressFor(status) {
  const idx = STEPS.findIndex((s) => s.value === status);
  if (status === 'closed') return STEPS.length - 1;
  return Math.max(0, idx);
}

export function StatusPipeline({ status }) {
  const currentIdx = progressFor(status);
  const isClosed = status === 'closed';
  const fillPercent = isClosed ? 100 : (currentIdx / (STEPS.length - 1)) * 100;

  return (
    <div className="relative pt-4 pb-4">
      <div className="absolute top-1/2 left-0 right-0 h-1 bg-white/40 dark:bg-white/10 -translate-y-1/2 rounded-full" />
      <div
        className="absolute top-1/2 left-0 h-1 vibrant-btn -translate-y-1/2 rounded-full shadow-[0_0_15px_rgba(37,99,235,0.4)] transition-all duration-700"
        style={{ width: `${fillPercent}%` }}
      />
      <div className="relative z-10 flex justify-between">
        {STEPS.map((step, i) => {
          const past = i < currentIdx;
          const current = i === currentIdx && !isClosed;
          const future = i > currentIdx && !isClosed;
          return (
            <div
              key={step.value}
              className={`flex flex-col items-center gap-3 ${current ? 'scale-110' : ''} ${
                future ? 'opacity-40' : ''
              }`}
            >
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-md transition-all ${
                  past || isClosed
                    ? 'vibrant-btn text-white shadow-vibrant'
                    : current
                    ? 'bg-white dark:bg-inverse-surface border-2 border-secondary text-secondary animate-pulse'
                    : 'bg-white/40 dark:bg-white/5 border border-white/60 dark:border-white/10 text-on-surface-variant dark:text-outline-variant'
                }`}
              >
                <Icon name={past || isClosed ? 'check' : step.icon} fill={past || isClosed} />
              </div>
              <span
                className={`text-label-bold font-bold uppercase ${
                  past || isClosed
                    ? 'text-primary'
                    : current
                    ? 'text-secondary'
                    : 'text-on-surface-variant dark:text-outline-variant'
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export { STEPS as PIPELINE_STEPS };
