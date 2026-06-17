import { Icon } from '../ui/Icon.jsx';

export function Stepper({ steps, current, onJump }) {
  return (
    <ol className="flex flex-wrap items-center gap-3 mb-8">
      {steps.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={step.key} className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onJump?.(i)}
              disabled={!done && !active}
              className={`flex items-center gap-2 px-3 py-2 rounded-2xl text-pill-label border transition-all ${
                done
                  ? 'vibrant-btn text-white border-transparent shadow-vibrant'
                  : active
                  ? 'bg-white/60 dark:bg-white/10 border-primary text-primary'
                  : 'bg-white/30 dark:bg-white/5 border-white/60 dark:border-white/10 text-on-surface-variant dark:text-outline-variant opacity-70'
              } ${done || active ? '' : 'cursor-not-allowed'}`}
            >
              <span
                className={`w-6 h-6 rounded-xl flex items-center justify-center text-[11px] font-bold ${
                  done ? 'bg-white/30' : active ? 'bg-primary text-white' : 'bg-white/40 dark:bg-white/10'
                }`}
              >
                {done ? <Icon name="check" size={14} /> : i + 1}
              </span>
              <span>{step.label}</span>
            </button>
            {i < steps.length - 1 && <Icon name="chevron_right" size={16} className="opacity-40" />}
          </li>
        );
      })}
    </ol>
  );
}
