import { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { API_URL } from '../lib/env.js';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Pill } from '../components/ui/Pill.jsx';
import { Icon } from '../components/ui/Icon.jsx';

const ASSET_HOST = API_URL.replace(/\/api\/v1$/, '');

function photoUrl(path) {
  if (!path) return null;
  if (/^https?:/.test(path)) return path;
  return `${ASSET_HOST}${path}`;
}

export default function Profile() {
  const { user, updateProfile, uploadPhoto } = useAuth();
  const fileInput = useRef(null);
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [info, setInfo] = useState(null);
  const [error, setError] = useState(null);

  async function handleSave(e) {
    e.preventDefault();
    setInfo(null);
    setError(null);
    setSavingProfile(true);
    try {
      await updateProfile(form);
      setInfo('Profile updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setInfo(null);
    setError(null);
    setUploadingPhoto(true);
    try {
      await uploadPhoto(file);
      setInfo('Photo uploaded.');
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  }

  const initials = (user?.name || '?')
    .split(' ')
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase();

  return (
    <div className="space-y-section-gap">
      <div>
        <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
          Account
        </span>
        <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">
          Your Profile
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
        <Card className="lg:col-span-1 flex flex-col items-center text-center">
          <div className="relative">
            {user?.profilePhoto ? (
              <img
                src={photoUrl(user.profilePhoto)}
                alt={user.name}
                className="w-32 h-32 rounded-4xl object-cover border-4 border-white/80 dark:border-white/20 shadow-glass-lg"
              />
            ) : (
              <div className="w-32 h-32 rounded-4xl bg-gradient-to-br from-primary-container to-secondary text-white flex items-center justify-center text-headline-xl font-display border-4 border-white/80 dark:border-white/20 shadow-glass-lg">
                {initials}
              </div>
            )}
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={uploadingPhoto}
              className="absolute -bottom-2 -right-2 w-10 h-10 vibrant-btn rounded-2xl flex items-center justify-center shadow-vibrant disabled:opacity-60"
              aria-label="Change profile photo"
            >
              {uploadingPhoto ? (
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Icon name="photo_camera" size={20} />
              )}
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={handlePhotoChange}
            />
          </div>
          <h3 className="text-headline-lg font-display mt-4">{user?.name}</h3>
          <p className="text-body-sm text-on-surface-variant dark:text-outline-variant">{user?.email}</p>
          <Pill tone="primary" className="mt-3" icon={<Icon name="verified_user" size={14} />}>
            {user?.role.replace('_', ' ').toUpperCase()}
          </Pill>
          <p className="text-body-sm text-on-surface-variant dark:text-outline-variant mt-4">
            JPG / PNG / WebP, max 2MB.
          </p>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            icon={<Icon name="badge" className="text-primary" size={28} />}
            title="Account Details"
            subtitle="Update your contact information"
          />
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <Input
              label="Full Name"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              leadingIcon={<Icon name="person" className="text-outline" />}
            />
            <Input
              label="Phone"
              type="tel"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              leadingIcon={<Icon name="phone" className="text-outline" />}
            />
            <Input
              label="Email"
              type="email"
              value={user?.email}
              disabled
              hint="Email cannot be changed. Contact support if needed."
              leadingIcon={<Icon name="mail" className="text-outline" />}
            />
            {info && <p className="text-body-sm text-emerald-600 dark:text-emerald-300">{info}</p>}
            {error && <p className="text-body-sm text-error">{error}</p>}
            <div className="flex justify-end">
              <Button type="submit" variant="vibrant" loading={savingProfile}>
                Save Changes
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
