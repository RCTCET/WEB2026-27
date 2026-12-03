import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SEO from '../../Components/SEO';
import AdminShell from '../../Components/Admin/AdminShell';
import {
  getAuth,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from 'firebase/auth';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { KeyRound } from 'lucide-react';

const ChangePassword = () => {
  const { admin } = useAdminAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState(admin?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    if (newPassword.length < 6) {
      setMessage({
        type: 'error',
        text: 'New password must be at least 6 characters long.',
      });
      return;
    }

    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const auth = getAuth();
      const user = auth.currentUser;

      if (!user) throw new Error('No authenticated user found.');
      if (user.email !== email) {
        throw new Error('Email does not match the currently logged in user.');
      }

      const credential = EmailAuthProvider.credential(email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);

      setMessage({
        type: 'success',
        text: 'Password changed successfully. Returning to Events...',
      });

      setTimeout(() => {
        navigate('/admin/dashboard');
      }, 1500);
    } catch (error) {
      console.error(error);
      let errorMsg = 'Failed to change password. Please try again.';
      if (
        error.code === 'auth/wrong-password' ||
        error.code === 'auth/invalid-credential'
      ) {
        errorMsg = 'Incorrect current password.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMsg = 'Too many attempts. Please try again later.';
      } else if (error.message) {
        errorMsg = error.message;
      }
      setMessage({ type: 'error', text: errorMsg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminShell
      title="Security & Password"
      subtitle="Update your Firebase admin credentials."
    >
      <SEO title="Change Password" description="Change your admin password" />

      <div className="max-w-md bg-card border border-foreground/10 dark:border-white/10 p-6 sm:p-8 rounded-xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-primary/10 text-primary rounded-lg">
            <KeyRound size={20} />
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground">Change Password</h2>
            <p className="text-xs text-muted">Minimum 6 characters required</p>
          </div>
        </div>

        {message.text && (
          <div
            className={`p-3.5 rounded-lg mb-5 text-sm font-medium border ${
              message.type === 'success'
                ? 'bg-success/10 text-success border-success/25'
                : 'bg-danger/10 text-danger border-danger/25'
            }`}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5 text-muted">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-background border border-foreground/15 dark:border-white/15 rounded-lg text-sm focus:outline-none focus:border-primary text-foreground disabled:opacity-70 min-h-[42px]"
              required
              disabled={!!admin?.email}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5 text-muted">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-background border border-foreground/15 dark:border-white/15 rounded-lg text-sm focus:outline-none focus:border-primary text-foreground min-h-[42px]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5 text-muted">
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-background border border-foreground/15 dark:border-white/15 rounded-lg text-sm focus:outline-none focus:border-primary text-foreground min-h-[42px]"
              required
              minLength="6"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5 text-muted">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-background border border-foreground/15 dark:border-white/15 rounded-lg text-sm focus:outline-none focus:border-primary text-foreground min-h-[42px]"
              required
              minLength="6"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 mt-2 bg-primary hover:bg-primary-hover text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 min-h-[42px]"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin block" />
            ) : (
              'Update Password'
            )}
          </button>
        </form>
      </div>
    </AdminShell>
  );
};

export default ChangePassword;
