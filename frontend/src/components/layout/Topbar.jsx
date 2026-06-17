import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { API_URL } from '../../lib/env.js';
import { Icon } from '../ui/Icon.jsx';
import { ThemeToggle } from '../ui/ThemeToggle.jsx';
import { NotificationBell } from './NotificationBell.jsx';

const ASSET_HOST = API_URL.replace(/\/api\/v1$/, '');

function photoUrl(path) {
  if (!path) return null;
  if (/^https?:/.test(path)) return path;
  return `${ASSET_HOST}${path}`;
}

export function Topbar({ onMenuClick }) {
  const { user } = useAuth();
  const initials = (user?.name || '?')
    .split(' ')
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 w-full h-20 liquid-glass border-b border-white/40 dark:border-white/10 flex justify-between items-center px-container-margin">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden text-on-surface dark:text-inverse-on-surface p-2"
          aria-label="Open navigation"
        >
          <Icon name="menu" />
        </button>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden sm:flex items-center bg-white/40 dark:bg-white/5 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 focus-within:border-primary transition-all">
          <Icon name="search" className="text-outline" />
          <input
            type="search"
            placeholder="Search resources..."
            className="bg-transparent border-none focus:ring-0 outline-none text-body-sm w-48 placeholder:text-outline/60 dark:placeholder:text-outline-variant/60 dark:text-inverse-on-surface ml-2"
          />
        </div>

        <ThemeToggle />

        <NotificationBell />

        <Link
          to="/profile"
          className="block"
          aria-label="Open profile"
          title={user?.name ? `${user.name} (open profile)` : 'Open profile'}
        >
          {user?.profilePhoto ? (
            <img
              src={photoUrl(user.profilePhoto)}
              alt={user.name}
              className="w-10 h-10 rounded-xl border-2 border-white/80 dark:border-white/20 shadow-md object-cover hover:scale-105 transition-transform"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl border-2 border-white/80 dark:border-white/20 shadow-md bg-gradient-to-br from-primary-container to-secondary text-white flex items-center justify-center font-bold hover:scale-105 transition-transform">
              {initials}
            </div>
          )}
        </Link>
      </div>
    </header>
  );
}
