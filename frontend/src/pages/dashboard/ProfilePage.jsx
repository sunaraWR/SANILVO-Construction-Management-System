import { useEffect, useRef, useState } from 'react';
import { User } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getMediaUrl } from '../../utils/mediaUrl';
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader';
import FormField from '../../components/dashboard/FormField';

function AvatarPreview({ user, previewUrl }) {
  const src = previewUrl || (user?.avatar_url ? getMediaUrl(user.avatar_url) : null);

  if (src) {
    return (
      <img
        src={src}
        alt={user?.name || 'Profile'}
        className="h-24 w-24 rounded-full object-cover ring-2 ring-sanilvo-500/40"
      />
    );
  }

  return (
    <div className="flex h-24 w-24 items-center justify-center rounded-full bg-slate-800 ring-2 ring-white/10">
      <User className="h-10 w-10 text-slate-500" aria-hidden />
    </div>
  );
}

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const fileInputRef = useRef(null);
  const [name, setName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    setName(user?.name || '');
  }, [user?.name]);

  const showStatus = (type, message) => {
    setStatus({ type, message });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setStatus(null);
    try {
      const payload = { name: name.trim() };
      if (newPassword) {
        if (newPassword !== confirmPassword) {
          showStatus('error', 'New passwords do not match.');
          return;
        }
        payload.current_password = currentPassword;
        payload.new_password = newPassword;
      }
      const updated = await api.updateProfile(payload);
      await refreshUser(updated);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showStatus('success', newPassword ? 'Profile and password updated.' : 'Profile updated.');
    } catch (err) {
      showStatus('error', err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarPick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarPreview(URL.createObjectURL(file));
    setSavingAvatar(true);
    setStatus(null);
    const formData = new FormData();
    formData.append('avatar', file);
    api
      .uploadProfileAvatar(formData)
      .then(async (updated) => {
        await refreshUser(updated);
        setAvatarPreview(null);
        showStatus('success', 'Profile photo updated.');
      })
      .catch((err) => {
        setAvatarPreview(null);
        showStatus('error', err.message);
      })
      .finally(() => {
        setSavingAvatar(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      });
  };

  const handleRemoveAvatar = async () => {
    if (!user?.avatar_url) return;
    if (!confirm('Remove your profile photo?')) return;
    setSavingAvatar(true);
    setStatus(null);
    try {
      const updated = await api.removeProfileAvatar();
      await refreshUser(updated);
      setAvatarPreview(null);
      showStatus('success', 'Profile photo removed.');
    } catch (err) {
      showStatus('error', err.message);
    } finally {
      setSavingAvatar(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <DashboardPageHeader
        title="My Profile"
        description="Update your display name, password, and profile photo. Email and role are managed by admin."
      />

      {status && (
        <div
          role="status"
          className={`mt-4 rounded-lg border p-3 text-sm ${
            status.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-red-500/30 bg-red-500/10 text-red-300'
          }`}
        >
          {status.message}
        </div>
      )}

      <div className="card mt-6">
        <h2 className="dash-section-title">Profile photo</h2>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <AvatarPreview user={user} previewUrl={avatarPreview} />
          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarPick}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={savingAvatar}
              className="btn-amber text-sm disabled:opacity-60"
            >
              {savingAvatar ? 'Uploading…' : user?.avatar_url ? 'Replace photo' : 'Upload photo'}
            </button>
            {user?.avatar_url && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                disabled={savingAvatar}
                className="block text-sm text-red-400 hover:underline disabled:opacity-60"
              >
                Remove photo
              </button>
            )}
            <p className="text-xs text-slate-500">JPG or PNG, max 2 MB.</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSaveProfile} className="card mt-6 space-y-4">
        <h2 className="dash-section-title">Account details</h2>

        <FormField label="Email">
          <input value={user?.email || ''} disabled className="input-field opacity-70" />
        </FormField>

        <FormField label="Role">
          <input
            value={user?.role ? user.role.replace('_', ' ') : ''}
            disabled
            className="input-field capitalize opacity-70"
          />
        </FormField>

        <FormField label="Display name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="input-field"
          />
        </FormField>

        <div className="border-t border-white/10 pt-4">
          <h3 className="text-sm font-semibold text-white">Change password</h3>
          <p className="mt-1 text-xs text-slate-500">Leave blank to keep your current password.</p>
        </div>

        <FormField label="Current password">
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            autoComplete="current-password"
            className="input-field"
          />
        </FormField>

        <FormField label="New password">
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            className="input-field"
            minLength={6}
          />
        </FormField>

        <FormField label="Confirm new password">
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            className="input-field"
            minLength={6}
          />
        </FormField>

        <button type="submit" className="btn-amber" disabled={savingProfile}>
          {savingProfile ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </div>
  );
}
