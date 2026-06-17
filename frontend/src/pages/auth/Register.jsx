import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { AuthLayout } from '../../components/layout/AuthLayout.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Icon } from '../../components/ui/Icon.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  function validate() {
    if (form.name.trim().length < 2) return 'Name must be at least 2 characters';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return 'Enter a valid email';
    if (form.password.length < 8) return 'Password must be at least 8 characters';
    if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      return 'Password needs letters and at least one number';
    }
    if (form.password !== form.confirm) return 'Passwords do not match';
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const v = validate();
    if (v) {
      setError(v);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phone: form.phone.trim(),
      });
      navigate(`/verify-otp?email=${encodeURIComponent(res.email)}`, {
        state: { devOtp: res.devOtp || null },
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Create your account" subtitle="Join CivicConnect to access city services">
      <Card>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="Full Name"
            required
            autoComplete="name"
            value={form.name}
            onChange={update('name')}
            leadingIcon={<Icon name="person" className="text-outline" />}
          />
          <Input
            label="Email"
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={update('email')}
            leadingIcon={<Icon name="mail" className="text-outline" />}
          />
          <Input
            label="Phone (optional)"
            type="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={update('phone')}
            leadingIcon={<Icon name="phone" className="text-outline" />}
          />
          <Input
            label="Password"
            type="password"
            required
            autoComplete="new-password"
            value={form.password}
            onChange={update('password')}
            hint="Min 8 chars, mix of letters and numbers"
            leadingIcon={<Icon name="lock" className="text-outline" />}
          />
          <Input
            label="Confirm Password"
            type="password"
            required
            autoComplete="new-password"
            value={form.confirm}
            onChange={update('confirm')}
            leadingIcon={<Icon name="lock_reset" className="text-outline" />}
          />
          {error && <p className="text-body-sm text-error">{error}</p>}
          <Button type="submit" variant="vibrant" loading={loading}>
            Create Account
          </Button>
          <p className="text-body-sm text-on-surface-variant dark:text-outline-variant text-center">
            Already have an account?{' '}
            <Link to="/login" className="text-primary font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </Card>
    </AuthLayout>
  );
}
