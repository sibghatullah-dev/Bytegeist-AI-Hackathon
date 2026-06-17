import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { AuthLayout } from '../../components/layout/AuthLayout.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Icon } from '../../components/ui/Icon.jsx';

export default function Login() {
  const { login, verifyTwoFactor } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [stage, setStage] = useState('login');
  const [pendingUserId, setPendingUserId] = useState(null);
  const [devOtp, setDevOtp] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const justRegistered = location.state?.justVerified;

  const goNext = () => {
    const dest = location.state?.from?.pathname || '/';
    navigate(dest, { replace: true });
  };

  async function handleLogin(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await login(email, password);
      if (res.twoFactorRequired) {
        setStage('2fa');
        setPendingUserId(res.userId);
        setDevOtp(res.devOtp || null);
      } else {
        goNext();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  async function handle2fa(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await verifyTwoFactor(pendingUserId, otp);
      goNext();
    } catch (err) {
      setError(err.response?.data?.message || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title={stage === 'login' ? 'Sign in' : 'Two-factor verification'}
      subtitle={
        stage === 'login'
          ? 'Sign in to your Smart City portal'
          : 'Enter the 6-digit code we sent to your email'
      }
    >
      <Card>
        {justRegistered && stage === 'login' && (
          <div className="mb-4 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-body-sm flex items-center gap-2">
            <Icon name="check_circle" size={18} />
            Email verified. You can sign in now.
          </div>
        )}
        {stage === 'login' ? (
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leadingIcon={<Icon name="mail" className="text-outline" />}
            />
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leadingIcon={<Icon name="lock" className="text-outline" />}
            />
            {error && <p className="text-body-sm text-error">{error}</p>}
            <Button type="submit" variant="vibrant" loading={loading}>
              Sign In
            </Button>
            <div className="flex items-center justify-between text-body-sm flex-wrap gap-2">
              <Link to="/register" className="text-primary font-semibold hover:underline">
                Create an account
              </Link>
              <Link to="/welcome" className="text-on-surface-variant dark:text-outline-variant hover:text-primary">
                ← Back to home
              </Link>
            </div>
            <p className="text-body-sm text-on-surface-variant dark:text-outline-variant text-center opacity-70 mt-2">
              Demo resident: aisha.resident@example.com / Demo@1234
            </p>
          </form>
        ) : (
          <form onSubmit={handle2fa} className="flex flex-col gap-4">
            <Input
              label="Verification Code"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              leadingIcon={<Icon name="shield" className="text-outline" />}
              autoFocus
            />
            {devOtp && (
              <p className="text-body-sm text-amber-600 dark:text-amber-300">
                Dev OTP (visible only in development): <strong>{devOtp}</strong>
              </p>
            )}
            {error && <p className="text-body-sm text-error">{error}</p>}
            <Button type="submit" variant="vibrant" loading={loading}>
              Verify
            </Button>
            <button
              type="button"
              onClick={() => {
                setStage('login');
                setOtp('');
                setError(null);
              }}
              className="text-body-sm text-on-surface-variant dark:text-outline-variant hover:text-primary text-center"
            >
              Back to login
            </button>
          </form>
        )}
      </Card>
    </AuthLayout>
  );
}
