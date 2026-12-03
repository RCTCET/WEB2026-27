import { useState, useEffect } from 'react';
import { useNavigate, Navigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Mail, Eye, EyeOff, ShieldCheck, KeyRound, Sparkles } from 'lucide-react';
import { useAdminAuth, getDefaultAdminRoute } from '../../context/AdminAuthContext';
import {
  getAuth,
  signInWithEmailAndPassword,
  updatePassword,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import SEO from '../../Components/SEO';

const BACKEND_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const getSafeReturnTo = (raw) => {
  if (typeof raw !== 'string' || !raw) return null;
  return /^\/(?!\/|\\)[^\s]*$/.test(raw) ? raw : null;
};

const AdminLogin = () => {
  const { login, admin } = useAdminAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const safeReturnTo = getSafeReturnTo(searchParams.get('returnTo'));

  const initialTab = searchParams.get('tab') === 'activate' ? 'activate' : 'login';

  // Mode: 'login' | 'activate' | 'change-password'
  const [mode, setMode] = useState(initialTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // OTP Activation state
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  // Shared new/confirm password state (for both activate & change-password)
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => setResendCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  if (admin && mode !== 'change-password') {
    return <Navigate to={safeReturnTo || getDefaultAdminRoute(admin)} replace />;
  }

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccess('');
    setPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setOtp('');
    setOtpSent(false);
    setShowPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const result = await login(email.trim().toLowerCase(), password);
      navigate(safeReturnTo || getDefaultAdminRoute(result?.profile), { replace: true });
    } catch (err) {
      if (
        err.code === 'auth/invalid-credential' ||
        err.code === 'auth/user-not-found' ||
        err.code === 'auth/wrong-password'
      ) {
        setError('Invalid email or password.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Too many failed login attempts. Please try again later.');
      } else {
        setError(err.message || 'An error occurred during login.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setSuccess('');
    const normalized = email.trim().toLowerCase();
    if (!normalized) {
      setError('Enter your registered email address first to reset your password.');
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(getAuth(), normalized);
      setSuccess('If an activated account exists for that email, a password reset link has been sent.');
    } catch (err) {
      setError(err.message || 'Failed to send password reset email.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setSuccess('');
    const normalized = email.trim().toLowerCase();
    if (!normalized) {
      setError('Please enter your registered member email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/auth/member/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalized }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not process OTP request. Please try again.');
      }
      setOtpSent(true);
      setResendCooldown(60);
      setSuccess(
        data.message ||
          'If this email belongs to an approved active RCTCET member, an activation OTP has been sent.'
      );
    } catch (err) {
      setError(err.message || 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Please enter the 6-digit OTP from your email.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }

    const normalized = email.trim().toLowerCase();
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/auth/member/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: normalized,
          otp: otp.trim(),
          password: newPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Account activation failed.');
      }

      // Sign straight into the newly activated member account
      try {
        const result = await login(normalized, newPassword);
        navigate(safeReturnTo || getDefaultAdminRoute(result?.profile), { replace: true });
      } catch {
        setSuccess('Account activated! Please sign in with your email and new password.');
        switchMode('login');
        setEmail(normalized);
      }
    } catch (err) {
      setError(err.message || 'Failed to activate account.');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword !== confirmPassword) {
      setError("New passwords don't match.");
      return;
    }

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const auth = getAuth();
      const userCredential = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
      await updatePassword(userCredential.user, newPassword);
      await signOut(auth);

      setSuccess('Password updated successfully! Please login with your new password.');
      switchMode('login');
    } catch (err) {
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
        setError('Current email or password is incorrect.');
      } else {
        setError(err.message || 'Failed to update password.');
      }
    } finally {
      setLoading(false);
    }
  };

  const headerConfig = {
    login: {
      title: 'RCTCET Portal',
      subtitle: 'Sign in with your Member or Officer account',
      icon: ShieldCheck,
    },
    activate: {
      title: 'Activate Member Account',
      subtitle: 'Verify your official club email with a one-time code',
      icon: Sparkles,
    },
    'change-password': {
      title: 'Change Password',
      subtitle: 'Update your account credentials',
      icon: KeyRound,
    },
  }[mode];
  const HeaderIcon = headerConfig.icon;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-10">
      <SEO title={headerConfig.title} description="Member & Admin portal for Rotaract Club of TCET" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md"
      >
        {/* Header */}
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 mb-4">
            <HeaderIcon className="text-primary" size={32} />
          </div>
          <h1 className="text-3xl font-black text-foreground tracking-tight">
            {headerConfig.title}
          </h1>
          <p className="text-foreground/55 mt-1.5 text-sm">
            {headerConfig.subtitle}
          </p>
        </div>

        {/* Mode Switcher */}
        <div
          role="tablist"
          aria-label="Portal authentication mode"
          className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-white/10 dark:bg-black/30 border border-white/20 dark:border-white/10 mb-5"
        >
          {[
            { id: 'login', label: 'Sign In' },
            { id: 'activate', label: 'Activate' },
            { id: 'change-password', label: 'Password' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={mode === tab.id}
              onClick={() => switchMode(tab.id)}
              className={`py-2 px-2 rounded-xl text-xs font-bold transition-all ${
                mode === tab.id
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-foreground/60 hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Card */}
        <div className="bg-white/10 dark:bg-black/30 backdrop-blur-2xl border border-white/20 dark:border-white/10 rounded-3xl p-7 sm:p-8 shadow-2xl overflow-hidden relative">
          <AnimatePresence mode="wait">
            <motion.form
              key={`${mode}-${otpSent ? 'step2' : 'step1'}`}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.22 }}
              onSubmit={
                mode === 'activate'
                  ? otpSent
                    ? handleActivate
                    : handleRequestOtp
                  : mode === 'change-password'
                    ? handleChangePassword
                    : handleLogin
              }
              className="flex flex-col gap-4"
            >
              {/* Email */}
              <div>
                <label className="block text-sm font-semibold text-foreground/80 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground/40" size={16} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={mode === 'activate' && otpSent}
                    required
                    placeholder="member@tcetmumbai.in"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-white/20 dark:border-white/10 bg-white/40 dark:bg-black/40 text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all disabled:opacity-70"
                  />
                </div>
              </div>

              {/* Password for Login / Change Password */}
              {mode !== 'activate' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-sm font-semibold text-foreground/80">
                      {mode === 'change-password' ? 'Current Password' : 'Password'}
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        disabled={loading}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground/40" size={16} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="••••••••"
                      className="w-full pl-10 pr-12 py-3 rounded-xl border border-white/20 dark:border-white/10 bg-white/40 dark:bg-black/40 text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground/70 transition-colors"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2 of Activate: OTP Input */}
              {mode === 'activate' && otpSent && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-sm font-semibold text-foreground/80">
                      6-Digit Email OTP
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setOtp('');
                        setError('');
                      }}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Change email
                    </button>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required
                    placeholder="123456"
                    className="w-full px-4 py-3 rounded-xl border border-white/20 dark:border-white/10 bg-white/40 dark:bg-black/40 text-foreground tracking-[0.35em] text-center font-mono text-lg placeholder:tracking-normal placeholder:text-foreground/30 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all"
                  />
                </div>
              )}

              {/* New + Confirm Password for Activate Step 2 OR Change Password */}
              {(mode === 'change-password' || (mode === 'activate' && otpSent)) && (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-foreground/80 mb-1.5">
                      {mode === 'activate' ? 'Create Password (min 8 chars)' : 'New Password'}
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground/40" size={16} />
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        placeholder="••••••••"
                        className="w-full pl-10 pr-12 py-3 rounded-xl border border-white/20 dark:border-white/10 bg-white/40 dark:bg-black/40 text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground/70 transition-colors"
                      >
                        {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground/80 mb-1.5">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground/40" size={16} />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        placeholder="••••••••"
                        className="w-full pl-10 pr-12 py-3 rounded-xl border border-white/20 dark:border-white/10 bg-white/40 dark:bg-black/40 text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground/70 transition-colors"
                      >
                        {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* Messages */}
              {error && (
                <p className="text-danger text-sm font-medium text-center bg-danger/10 border border-danger/20 rounded-xl py-2.5 px-4">
                  {error}
                </p>
              )}
              {success && (
                <p className="text-success text-sm font-medium text-center bg-success/10 border border-success/20 rounded-xl py-2.5 px-4">
                  {success}
                </p>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary/90 disabled:opacity-60 disabled:cursor-not-allowed text-white font-black py-3.5 rounded-xl transition-all shadow-lg shadow-primary/20 hover:shadow-primary/40 uppercase tracking-widest text-sm mt-1"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Processing...
                  </span>
                ) : mode === 'activate' ? (
                  otpSent ? 'Verify & Activate Account' : 'Send Activation OTP'
                ) : mode === 'change-password' ? (
                  'Update Password'
                ) : (
                  'Sign In'
                )}
              </button>

              {mode === 'activate' && otpSent && (
                <button
                  type="button"
                  onClick={() => handleRequestOtp()}
                  disabled={loading || resendCooldown > 0}
                  className="text-xs font-semibold text-foreground/60 hover:text-primary disabled:opacity-50 transition-colors"
                >
                  {resendCooldown > 0
                    ? `Resend OTP available in ${resendCooldown}s`
                    : 'Resend Activation OTP'}
                </button>
              )}

              {mode === 'login' && (
                <p className="text-xs text-center text-foreground/55 pt-1">
                  First-time club member?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('activate')}
                    className="font-bold text-primary hover:underline"
                  >
                    Activate your account with OTP
                  </button>
                </p>
              )}
            </motion.form>
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};

export default AdminLogin;
