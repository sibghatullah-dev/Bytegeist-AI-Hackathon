import { Icon } from '../ui/Icon.jsx';

const STEPS = [
  { value: 'submitted', label: 'Submitted', icon: 'inbox' },
  { value: 'doc_verification', label: 'Doc Verify', icon: 'fact_check' },
  { value: 'inspection_scheduled', label: 'Inspection', icon: 'event' },
  { value: 'approved', label: 'Approved', icon: 'verified' },
];

function progressFor(status) {
  if (status === 'rejected') return -1;
  const idx = STEPS.findIndex((s) => s.value === status);
  return Math.max(0, idx);
}

export function PermitStatusPipeline({ status }) {
  const currentIdx = progressFor(status);
  const isRejected = status === 'rejected';
  const isApproved = status === 'approved';
  const fillPercent = isApproved
    ? 100
    : isRejected
    ? 0
    : (currentIdx / (STEPS.length - 1)) * 100;

  return (
    <div className="relative pt-4 pb-4">
      <div className="absolute top-1/2 left-0 right-0 h-1 bg-white/40 dark:bg-white/10 -translate-y-1/2 rounded-full" />
      <div
        className={`absolute top-1/2 left-0 h-1 -translate-y-1/2 rounded-full transition-all duration-700 ${
          isRejected ? 'bg-error/40' : 'vibrant-btn shadow-[0_0_15px_rgba(37,99,235,0.4)]'
        }`}
        style={{ width: `${fillPercent}%` }}
      />
      <div className="relative z-10 flex justify-between">
        {STEPS.map((step, i) => {
          const past = i < currentIdx;
          const current = i === currentIdx && !isApproved;
          const isFinalStep = step.value === 'approved' && isApproved;
          const future = i > currentIdx && !isApproved;
          return (
            <div
              key={step.value}
              className={`flex flex-col items-center gap-3 ${current ? 'scale-110' : ''} ${
                future ? 'opacity-40' : ''
              } ${isRejected ? 'opacity-50' : ''}`}
            >
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-md transition-all ${
                  past || isFinalStep
                    ? 'vibrant-btn text-white shadow-vibrant'
                    : current
                    ? 'bg-white dark:bg-inverse-surface border-2 border-secondary text-secondary animate-pulse'
                    : 'bg-white/40 dark:bg-white/5 border border-white/60 dark:border-white/10 text-on-surface-variant dark:text-outline-variant'
                }`}
              >
                <Icon
                  name={past || isFinalStep ? 'check' : step.icon}
                  fill={past || isFinalStep || current}
                />
              </div>
              <span
                className={`text-label-bold font-bold uppercase ${
                  past || isFinalStep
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
      {isRejected && (
        <div className="mt-6 p-3 rounded-2xl bg-error/10 border border-error/30 text-error flex items-center gap-2">
          <Icon name="cancel" />
          <span className="font-bold text-pill-label uppercase">Rejected — applicant can resubmit with corrections</span>
        </div>
      )}
    </div>
  );
}
