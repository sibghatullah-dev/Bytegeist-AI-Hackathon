import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { Icon } from '../ui/Icon.jsx';

const NAV_BY_ROLE = {
  resident: [
    { to: '/', icon: 'dashboard', label: 'Dashboard' },
    { to: '/requests/new', icon: 'add_circle', label: 'Submit Request' },
    { to: '/requests', icon: 'assignment', label: 'My Requests' },
    { to: '/permits', icon: 'description', label: 'Permits' },
    { to: '/announcements', icon: 'campaign', label: 'Announcements' },
    { to: '/events', icon: 'event', label: 'Events' },
    { to: '/settings', icon: 'settings', label: 'Settings' },
  ],
  staff: [
    { to: '/', icon: 'dashboard', label: 'Dashboard' },
    { to: '/requests', icon: 'assignment', label: 'Tickets' },
    { to: '/permits', icon: 'description', label: 'Permits' },
    { to: '/announcements', icon: 'campaign', label: 'Announcements' },
    { to: '/events', icon: 'event', label: 'Events' },
    { to: '/settings', icon: 'settings', label: 'Settings' },
  ],
  dept_admin: [
    { to: '/', icon: 'dashboard', label: 'Analytics' },
    { to: '/admin/tickets', icon: 'assignment', label: 'Tickets' },
    { to: '/admin/permits', icon: 'description', label: 'Permits' },
    { to: '/admin/announcements', icon: 'campaign', label: 'Announcements' },
    { to: '/admin/events', icon: 'event', label: 'Events' },
    { to: '/admin/staff', icon: 'groups', label: 'Staff' },
    { to: '/settings', icon: 'settings', label: 'Settings' },
  ],
  super_admin: [
    { to: '/', icon: 'dashboard', label: 'Analytics' },
    { to: '/admin/tickets', icon: 'assignment', label: 'All Tickets' },
    { to: '/admin/permits', icon: 'description', label: 'All Permits' },
    { to: '/admin/announcements', icon: 'campaign', label: 'Announcements' },
    { to: '/admin/events', icon: 'event', label: 'Events' },
    { to: '/admin/departments', icon: 'apartment', label: 'Departments' },
    { to: '/admin/users', icon: 'groups', label: 'Users' },
    { to: '/admin/audit', icon: 'shield', label: 'Audit Log' },
    { to: '/settings', icon: 'settings', label: 'Settings' },
  ],
};

const ROLE_LABEL = {
  resident: 'Resident Portal',
  staff: 'Staff Portal',
  dept_admin: 'Admin Portal',
  super_admin: 'System Admin',
};

export function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const role = user?.role || 'resident';
  const items = NAV_BY_ROLE[role] || NAV_BY_ROLE.resident;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/30 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-full w-64 flex flex-col liquid-glass z-[60] border-r border-white/40 dark:border-white/10 transform transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        aria-label="Primary navigation"
      >
        <div className="py-8 px-6">
          <h1 className="text-headline-lg font-display text-primary mb-1">CivicConnect</h1>
          <p className="text-label-bold text-outline uppercase tracking-wider opacity-80">
            {ROLE_LABEL[role]}
          </p>
        </div>

        <nav className="flex flex-col gap-1 mt-2 px-2">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `px-4 py-3 flex items-center gap-3 rounded-xl mx-2 transition-all ${
                  isActive
                    ? 'active-gradient text-primary border-l-4 border-primary font-bold'
                    : 'text-on-surface-variant dark:text-outline-variant hover:bg-white/40 dark:hover:bg-white/10'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon name={item.icon} fill={isActive} />
                  <span className="text-label-bold uppercase">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto p-6 flex flex-col gap-4">
          {role === 'resident' && (
            <button
              type="button"
              className="w-full bg-error text-on-error py-3 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-error/20 hover:brightness-110 transition-all"
              onClick={() => navigate('/requests/new?priority=emergency')}
            >
              <Icon name="report" />
              Report Emergency
            </button>
          )}
          <div className="border-t border-white/40 dark:border-white/10 pt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleLogout}
              className="text-on-surface-variant dark:text-outline-variant flex items-center gap-2 text-body-sm px-2 py-1 hover:text-primary transition-colors"
            >
              <Icon name="logout" size={20} />
              Log Out
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
