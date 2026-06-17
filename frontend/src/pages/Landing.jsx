import { Link, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ThemeToggle } from '../components/ui/ThemeToggle.jsx';

const FEATURES = [
  {
    icon: 'assignment',
    title: 'Civic Requests',
    description:
      'Report potholes, water main issues, street light outages, and public safety concerns. Track every ticket with live status updates and SLA timers.',
    tone: 'primary',
  },
  {
    icon: 'description',
    title: 'Permit Applications',
    description:
      'Apply for construction, event, and business permits through a guided wizard. Auto-saved drafts, digital certificates with QR verification.',
    tone: 'secondary',
  },
  {
    icon: 'campaign',
    title: 'City Announcements',
    description:
      'Stay informed about emergencies, road closures, community events, and public health updates pushed in real time.',
    tone: 'tertiary',
  },
  {
    icon: 'analytics',
    title: 'Smart Analytics',
    description:
      'Dept admins get a live dashboard with status charts, SLA breach rates, top-issue rankings, and CSV/PDF reports.',
    tone: 'primary',
  },
  {
    icon: 'auto_awesome',
    title: 'AI Categorization',
    description:
      'Powered by Google Gemini, the system suggests the right department, category, and priority from your description.',
    tone: 'secondary',
  },
  {
    icon: 'verified_user',
    title: 'Secure by Design',
    description:
      'JWT + refresh rotation, role-based access control, 2FA for admins, rate limiting, audit logs on every sensitive action.',
    tone: 'tertiary',
  },
];

const STATS = [
  { value: '4', label: 'Mandatory modules', icon: 'apps' },
  { value: '3', label: 'Departments', icon: 'apartment' },
  { value: '4', label: 'User roles', icon: 'groups' },
  { value: '20+', label: 'API endpoints', icon: 'api' },
];

export default function Landing() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) navigate('/', { replace: true });
  }, [user, loading, navigate]);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 backdrop-blur-md bg-white/30 dark:bg-inverse-surface/30 border-b border-white/40 dark:border-white/10">
        <div className="max-w-[1280px] mx-auto px-container-margin h-20 flex items-center justify-between">
          <h1 className="text-headline-lg font-display bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            CivicConnect
          </h1>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button as={Link} to="/login" variant="ghost" className="!py-2 !px-4 text-pill-label">
              Sign in
            </Button>
            <Button as={Link} to="/register" variant="vibrant" className="!py-2 !px-4 text-pill-label">
              Get started
            </Button>
          </div>
        </div>
      </header>

      <section className="px-container-margin pt-16 pb-12 max-w-[1280px] mx-auto">
        <div className="text-center">
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/30 text-primary text-pill-label backdrop-blur-md">
            <Icon name="bolt" size={16} /> AUREX AI 2026 · MLSA BSEAS · Bahria University
          </span>
          <h2 className="text-display-lg font-display mt-6 leading-tight text-on-surface dark:text-inverse-on-surface" style={{ fontSize: 'clamp(40px, 6vw, 72px)' }}>
            The smart city portal
            <br />
            <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              residents actually use.
            </span>
          </h2>
          <p className="text-body-md text-on-surface-variant dark:text-outline-variant mt-6 max-w-2xl mx-auto leading-relaxed" style={{ fontSize: '18px' }}>
            CivicConnect is a multi-role web portal for a smart city of 500,000 residents.
            Submit complaints, apply for permits, broadcast announcements, and analyze department
            performance — all in one place.
          </p>
          <div className="flex items-center justify-center gap-3 mt-8 flex-wrap">
            <Button as={Link} to="/register" variant="vibrant" className="!py-3 !px-6">
              <Icon name="rocket_launch" /> Create your account
            </Button>
            <Button as={Link} to="/login" variant="ghost" className="!py-3 !px-6">
              <Icon name="login" /> Sign in
            </Button>
          </div>

          <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
            {STATS.map((s) => (
              <div key={s.label} className="liquid-glass rounded-3xl p-5 text-center">
                <Icon name={s.icon} size={24} className="text-primary mb-2" />
                <p className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface">
                  {s.value}
                </p>
                <p className="text-body-sm text-on-surface-variant dark:text-outline-variant mt-1">
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-container-margin pb-16 max-w-[1280px] mx-auto">
        <div className="text-center mb-10">
          <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
            What's inside
          </span>
          <h3 className="text-headline-xl font-display mt-1">Everything a city needs</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter">
          {FEATURES.map((f) => (
            <article key={f.title} className="liquid-glass rounded-4xl p-6 hover:-translate-y-1 transition-all duration-300 hover:shadow-glass-lg">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 ${
                f.tone === 'primary' ? 'bg-primary/15 text-primary' :
                f.tone === 'secondary' ? 'bg-secondary/15 text-secondary' :
                'bg-tertiary/15 text-tertiary'
              }`}>
                <Icon name={f.icon} size={28} />
              </div>
              <h4 className="text-headline-md font-display">{f.title}</h4>
              <p className="text-body-md text-on-surface-variant dark:text-outline-variant mt-2 leading-relaxed">
                {f.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="px-container-margin pb-16 max-w-[1280px] mx-auto">
        <div className="liquid-glass rounded-5xl p-10 text-center relative overflow-hidden">
          <div className="absolute inset-0 vibrant-btn opacity-10" />
          <div className="relative">
            <Icon name="public" size={48} className="text-primary mb-3" />
            <h3 className="text-headline-xl font-display">Built in 6 hours by bytegeist</h3>
            <p className="text-body-md text-on-surface-variant dark:text-outline-variant mt-3 max-w-2xl mx-auto">
              MERN stack · MongoDB Atlas · JWT auth with refresh rotation · Multer file uploads ·
              Nodemailer · Google Gemini · Recharts · jsPDF · Tailwind CSS
            </p>
            <div className="flex items-center justify-center gap-3 mt-6 flex-wrap">
              <Button as={Link} to="/register" variant="vibrant" className="!py-3 !px-6">
                Get started — it's free
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="px-container-margin py-8 max-w-[1280px] mx-auto text-center text-body-sm text-on-surface-variant dark:text-outline-variant">
        <p>
          CivicConnect · AUREX AI 2026 Web Development Competition · Team bytegeist ·{' '}
          <Link to="/login" className="text-primary font-semibold hover:underline">Sign in</Link>
        </p>
      </footer>
    </div>
  );
}
