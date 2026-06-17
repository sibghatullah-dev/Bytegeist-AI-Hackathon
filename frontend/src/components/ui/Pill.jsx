const TONES = {
  primary: 'bg-primary/10 text-primary border-primary/30',
  secondary: 'bg-secondary/10 text-secondary border-secondary/30',
  tertiary: 'bg-tertiary/10 text-tertiary border-tertiary/30',
  error: 'bg-error/10 text-error border-error/30',
  success: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  warning: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30',
  neutral:
    'bg-white/50 dark:bg-white/10 text-on-surface-variant dark:text-outline-variant border-white/60 dark:border-white/10',
};

export function Pill({ tone = 'neutral', icon, children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-pill-label border backdrop-blur-md ${TONES[tone] || TONES.neutral} ${className}`}
    >
      {icon}
      {children}
    </span>
  );
}
