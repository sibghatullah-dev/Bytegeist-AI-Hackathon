import { useTheme } from '../../context/ThemeContext.jsx';
import { Icon } from './Icon.jsx';

export function ThemeToggle({ className = '' }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`p-2.5 bg-white/40 dark:bg-white/10 hover:bg-white/60 dark:hover:bg-white/20 rounded-xl transition-all text-on-surface-variant dark:text-inverse-on-surface border border-white/60 dark:border-white/15 ${className}`}
    >
      <Icon name={isDark ? 'light_mode' : 'dark_mode'} />
    </button>
  );
}
