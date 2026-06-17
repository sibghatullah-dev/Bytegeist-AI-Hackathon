import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { ThemeToggle } from '../ui/ThemeToggle.jsx';

export function AuthLayout({ title, subtitle, children, redirectIfAuthed = true }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (redirectIfAuthed && !loading && user) navigate('/', { replace: true });
  }, [user, loading, redirectIfAuthed, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <h1 className="text-headline-xl font-display text-primary">CivicConnect</h1>
          {title && <p className="text-headline-md font-display mt-2">{title}</p>}
          {subtitle && (
            <p className="text-body-sm text-on-surface-variant dark:text-outline-variant mt-1">
              {subtitle}
            </p>
          )}
        </div>

        {children}

        <p className="mt-12 text-body-sm text-outline-variant text-center opacity-80">
          AUREX AI 2026 · Team bytegeist
        </p>
      </div>
    </div>
  );
}
