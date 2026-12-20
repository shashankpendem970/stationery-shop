import React, { useEffect, useState, useCallback } from 'react';
import { ShieldCheck, UserPlus, RefreshCw, Mail, Phone, Loader2 } from 'lucide-react';
import { adminApi, authApi, ApiError, type AdminStaffRecord } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';

export const AdminStaffPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { success, error: toastError } = useToast();

  const [staff, setStaff] = useState<AdminStaffRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Create new admin via existing Email OTP workflow
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [otpStepEmail, setOtpStepEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');

  const loadStaff = useCallback(async () => {
    try {
      setLoading(true);
      const data = await adminApi.getStaff();
      setStaff(data);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to load staff accounts.';
      toastError('Load Failed', msg);
    } finally {
      setLoading(false);
    }
  }, [toastError]);

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  const handleToggleActive = async (member: AdminStaffRecord) => {
    try {
      setUpdatingId(member.id);
      const res = await adminApi.updateStaff(member.id, { isActive: !member.isActive });
      setStaff((prev) => prev.map((s) => (s.id === member.id ? res.data : s)));
      success('Staff Updated', `${member.name} is now ${res.data.isActive ? 'Active' : 'Inactive'}.`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to update staff status.';
      toastError('Update Failed', msg);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRoleChange = async (member: AdminStaffRecord, role: 'ADMIN' | 'CASHIER') => {
    try {
      setUpdatingId(member.id);
      const res = await adminApi.updateStaff(member.id, { role });
      setStaff((prev) => prev.map((s) => (s.id === member.id ? res.data : s)));
      success('Role Updated', `${member.name} role updated to ${role}.`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to update role.';
      toastError('Update Failed', msg);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      await authApi.createAdminAccount({
        name: newName.trim(),
        email: newEmail.trim().toLowerCase(),
        password: newPassword,
      });
      setOtpStepEmail(newEmail.trim().toLowerCase());
      success('OTP Sent', 'Verification code sent to the new admin email.');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to initiate admin creation.';
      toastError('Creation Failed', msg);
    } finally {
      setCreating(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      await authApi.verifyAdminEmailOtp({ email: otpStepEmail, otp: otpCode.trim() });
      success('Admin Created', 'New admin account verified and activated.');
      setOtpStepEmail('');
      setOtpCode('');
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setShowCreate(false);
      await loadStaff();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Invalid OTP code.';
      toastError('Verification Failed', msg);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Staff &amp; Admin Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage store administrators and cashiers with backend role enforcement.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            onClick={() => void loadStaff()}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<UserPlus className="w-3.5 h-3.5" />}
            onClick={() => setShowCreate((prev) => !prev)}
          >
            Add Admin
          </Button>
        </div>
      </div>

      {showCreate && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4 max-w-xl">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            <span>Create New Admin Account (Email OTP Verified)</span>
          </div>

          {!otpStepEmail ? (
            <form onSubmit={handleCreateAdmin} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Full Name"
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Admin Email"
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Initial Password (min 8 characters)"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <div className="flex gap-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={creating}
                  leftIcon={creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : undefined}
                >
                  Send Verification OTP
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-3">
              <p className="text-xs text-slate-600">
                Enter the 6-digit OTP sent to <strong>{otpStepEmail}</strong>:
              </p>
              <input
                type="text"
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="6-digit OTP"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <Button type="submit" variant="primary" size="sm" disabled={creating}>
                Verify &amp; Activate Admin
              </Button>
            </form>
          )}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Staff Member</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    Loading staff accounts...
                  </td>
                </tr>
              ) : staff.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    No staff accounts found.
                  </td>
                </tr>
              ) : (
                staff.map((m) => {
                  const isSelf = currentUser?.id === m.id;
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">
                          {m.name} {isSelf ? <span className="text-[10px] text-indigo-600">(You)</span> : null}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Added {new Date(m.createdAt).toLocaleDateString('en-IN')}
                        </p>
                      </td>
                      <td className="py-3 px-4 space-y-0.5">
                        <p className="flex items-center gap-1">
                          <Mail className="w-3 h-3 text-slate-400" /> {m.email}
                        </p>
                        {m.phone && (
                          <p className="flex items-center gap-1 text-slate-500 font-mono text-[11px]">
                            <Phone className="w-3 h-3 text-slate-400" /> {m.phone}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={`Role for ${m.name}`}
                          value={m.role}
                          disabled={isSelf || updatingId === m.id}
                          onChange={(e) =>
                            void handleRoleChange(m, e.target.value as 'ADMIN' | 'CASHIER')
                          }
                          className="px-2 py-1 text-xs rounded border border-slate-300 bg-white disabled:opacity-50"
                        >
                          <option value="ADMIN">ADMIN</option>
                          <option value="CASHIER">CASHIER</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={m.isActive ? 'success' : 'danger'} size="sm">
                          {m.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isSelf || updatingId === m.id}
                          onClick={() => void handleToggleActive(m)}
                        >
                          {m.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
