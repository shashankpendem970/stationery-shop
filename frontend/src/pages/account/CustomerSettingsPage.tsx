import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, Save, Loader2, LogOut } from 'lucide-react';
import { authApi, ApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';

export const CustomerSettingsPage: React.FC = () => {
  const { checkSession, logout } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    let active = true;
    authApi
      .getProfile()
      .then((prof) => {
        if (!active) return;
        setName(prof.name);
        setEmail(prof.email);
        setPhone(prof.phone || '');
      })
      .catch(() => {
        if (active) toastError('Load Failed', 'Could not load account settings.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toastError]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toastError('Validation Error', 'Name must be at least 2 characters.');
      return;
    }
    try {
      setSavingProfile(true);
      await authApi.updateProfile({ name: name.trim(), phone: phone.trim() || null });
      await checkSession();
      success('Profile Updated', 'Your account details have been saved.');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to update profile.';
      toastError('Update Failed', msg);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toastError('Validation Error', 'New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toastError('Validation Error', 'New password and confirmation do not match.');
      return;
    }
    try {
      setSavingPassword(true);
      await authApi.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      success('Password Changed', 'Your password has been updated securely.');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to update password.';
      toastError('Password Update Failed', msg);
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />;
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <span className="text-xs font-semibold text-[#173B68] uppercase tracking-wider">
          Security &amp; Details
        </span>
        <h2 className="text-2xl font-serif font-bold text-[#0B1F3A] mt-0.5">
          Account Settings
        </h2>
      </div>

      {/* Personal Information */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3A] pb-2 border-b border-slate-100">
          <User className="w-4 h-4 text-[#173B68]" />
          <span>Personal Details</span>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700">Full Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#173B68]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">Email Address</label>
            <input
              type="email"
              value={email}
              disabled
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#173B68]"
            />
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={savingProfile}
          leftIcon={
            savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />
          }
        >
          {savingProfile ? 'Saving...' : 'Save Changes'}
        </Button>
      </form>

      {/* Change Password */}
      <form
        onSubmit={handleChangePassword}
        className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3A] pb-2 border-b border-slate-100">
          <Lock className="w-4 h-4 text-[#D9AD55]" />
          <span>Change Password</span>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700">Current Password</label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#173B68]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#173B68]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#173B68]"
            />
          </div>
        </div>

        <Button
          type="submit"
          variant="outline"
          size="md"
          disabled={savingPassword}
          leftIcon={
            savingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />
          }
        >
          {savingPassword ? 'Updating...' : 'Update Password'}
        </Button>
      </form>

      {/* Sign Out Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-slate-900">Sign Out</p>
          <p className="text-xs text-slate-500">End your current session on this device.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<LogOut className="w-4 h-4" />}
          onClick={async () => {
            await logout();
            navigate('/', { replace: true });
          }}
        >
          Sign Out
        </Button>
      </div>
    </div>
  );
};
