export function SegmentedControl({ value, onChange, options, name, className = '' }) {
  return (
    <div
      role="radiogroup"
      aria-label={name}
      className={`flex flex-wrap gap-2 ${className}`}
    >
      {options.map((opt) => {
        const isActive = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onChange(opt.value)}
            className={`px-4 py-2.5 rounded-2xl text-pill-label border backdrop-blur-md transition-all ${
              isActive
                ? `${opt.activeClass || 'vibrant-btn text-white border-transparent shadow-glass'}`
                : 'bg-white/40 dark:bg-white/5 text-on-surface-variant dark:text-outline-variant border-white/60 dark:border-white/10 hover:bg-white/60 dark:hover:bg-white/10'
            }`}
          >
            {opt.icon}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
