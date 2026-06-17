import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Pill } from '../components/ui/Pill.jsx';
import { Icon } from '../components/ui/Icon.jsx';

export default function Settings() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="space-y-section-gap">
      <div>
        <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">Account</span>
        <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">
          Settings
        </h2>
        <p className="text-body-md text-on-surface-variant dark:text-outline-variant mt-2">
          Manage your profile, appearance, and notification preferences.
        </p>
      </div>

      <Card>
        <CardHeader
          icon={<Icon name="person" className="text-primary" size={28} />}
          title="Profile"
          subtitle="Personal details, contact info, photo"
        />
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <p className="font-semibold">{user?.name}</p>
            <p className="text-body-sm text-on-surface-variant dark:text-outline-variant">{user?.email}</p>
            <Pill tone="primary" className="mt-2">
              {user?.role.replace('_', ' ').toUpperCase()}
            </Pill>
          </div>
          <Button as={Link} to="/profile" variant="vibrant">
            <Icon name="edit" /> Edit profile
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader
          icon={<Icon name="palette" className="text-primary" size={28} />}
          title="Appearance"
          subtitle="Choose how CivicConnect looks on this device"
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            { value: 'light', label: 'Light', icon: 'light_mode' },
            { value: 'dark', label: 'Dark', icon: 'dark_mode' },
          ].map((opt) => {
            const active = theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTheme(opt.value)}
                className={`p-5 rounded-3xl border text-left transition-all ${
                  active
                    ? 'active-gradient border-primary'
                    : 'bg-white dark:bg-white/5 border-outline-variant dark:border-white/15 hover:border-primary/60'
                }`}
              >
                <Icon name={opt.icon} size={28} className={active ? 'text-primary' : 'text-on-surface-variant dark:text-outline-variant'} />
                <p className="font-bold mt-2">{opt.label}</p>
                <p className="text-body-sm text-on-surface-variant dark:text-outline-variant mt-1">
                  {opt.value === 'light' ? 'Bright pastel theme' : 'Easy on the eyes at night'}
                </p>
              </button>
            );
          })}
        </div>
      </Card>

      <Card>
        <CardHeader
          icon={<Icon name="notifications" className="text-primary" size={28} />}
          title="Notifications"
          subtitle="How you hear from us"
        />
        <ul className="flex flex-col gap-3">
          <li className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white dark:bg-white/5 border border-outline-variant dark:border-white/15">
            <div className="flex items-center gap-3">
              <Icon name="mail" className="text-primary" />
              <div>
                <p className="font-semibold">Email notifications</p>
                <p className="text-body-sm text-on-surface-variant dark:text-outline-variant">
                  Status changes, SLA alerts, permit decisions
                </p>
              </div>
            </div>
            <Pill tone="success">ENABLED</Pill>
          </li>
          <li className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white dark:bg-white/5 border border-outline-variant dark:border-white/15">
            <div className="flex items-center gap-3">
              <Icon name="notifications_active" className="text-primary" />
              <div>
                <p className="font-semibold">In-app notifications</p>
                <p className="text-body-sm text-on-surface-variant dark:text-outline-variant">
                  Bell icon in the top bar, polled every 30s
                </p>
              </div>
            </div>
            <Pill tone="success">ENABLED</Pill>
          </li>
        </ul>
      </Card>

      <Card>
        <CardHeader
          icon={<Icon name="logout" className="text-error" size={28} />}
          title="Sign out"
          subtitle="End your session on this device"
        />
        <Button variant="danger" onClick={handleLogout}>
          <Icon name="logout" /> Log out of CivicConnect
        </Button>
      </Card>
    </div>
  );
}
