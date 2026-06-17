import { useState, useEffect } from 'react';
import { useNavigate, useLocation, useSearchParams, Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { AuthLayout } from '../../components/layout/AuthLayout.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Icon } from '../../components/ui/Icon.jsx';

export default function VerifyOtp() {
  const { verifyOtp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const email = params.get('email') || '';
  const [code, setCode] = useState('');
  const [devOtp, setDevOtp] = useState(location.state?.devOtp || null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);

  useEffect(() => {
    if (!email) {
      navigate('/register', { replace: true });
    }
  }, [email, navigate]);

  async function handleVerify(e) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      await verifyOtp(email, code);
      navigate('/login', { replace: true, state: { justVerified: true } });
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError(null);
    setInfo(null);
    setResending(true);
    try {
      const { data } = await api.post('/auth/resend-otp', { email });
      if (data.devOtp) setDevOtp(data.devOtp);
      setInfo('A new code has been sent.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not resend code');
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthLayout title="Verify your email" subtitle={`Enter the 6-digit code we emailed to ${email || 'you'}`}>
      <Card>
        <form onSubmit={handleVerify} className="flex flex-col gap-4">
          <Input
            label="Verification Code"
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            required
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            leadingIcon={<Icon name="shield" className="text-outline" />}
          />
          {devOtp && (
            <p className="text-body-sm text-amber-600 dark:text-amber-300">
              Dev OTP (visible only in development): <strong>{devOtp}</strong>
            </p>
          )}
          {info && <p className="text-body-sm text-emerald-600 dark:text-emerald-300">{info}</p>}
          {error && <p className="text-body-sm text-error">{error}</p>}
          <Button type="submit" variant="vibrant" loading={loading}>
            Verify Email
          </Button>
          <div className="flex items-center justify-between text-body-sm">
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="text-primary font-semibold hover:underline disabled:opacity-60"
            >
              {resending ? 'Sending...' : 'Resend code'}
            </button>
            <Link to="/login" className="text-on-surface-variant dark:text-outline-variant hover:text-primary">
              Cancel
            </Link>
          </div>
        </form>
      </Card>
    </AuthLayout>
  );
}
