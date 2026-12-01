import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Phone,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { AppLogo } from '../components/SharedUI.tsx';
import type { AppSettings, CustomerAccountPublic, Language } from '../types.ts';
import * as api from '../utils/api.ts';

type AuthMode = 'login' | 'register' | 'forgot';

export function LoginScreen({
  settings,
  language,
  onEnterApp,
  onOpenAdminLogin,
}: {
  settings: AppSettings;
  language: Language;
  onEnterApp: (customer: CustomerAccountPublic) => void;
  onOpenAdminLogin: () => void;
}) {
  const [mode, setMode] = useState<AuthMode>('login');

  // Login state
  const [loginMobile, setLoginMobile] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Register state
  const [regName, setRegName] = useState('');
  const [regMobile, setRegMobile] = useState('');
  const [regPin, setRegPin] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);

  // Forgot Password state (No OTP: Mobile + Recovery PIN)
  const [recMobile, setRecMobile] = useState('');
  const [recPin, setRecPin] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [verifiedName, setVerifiedName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
    setSuccessMsg('');
    if (next === 'forgot') {
      setResetToken('');
      setVerifiedName('');
      setNewPassword('');
      setConfirmNewPassword('');
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    const digits = loginMobile.replace(/\D/g, '');
    if (digits.length < 10) {
      setError(
        language === 'bn'
          ? 'অনুগ্রহ করে সঠিক ১০ সংখ্যার মোবাইল নম্বর দিন'
          : 'Please enter a valid 10-digit mobile number'
      );
      return;
    }
    if (loginPassword.length < 8) {
      setError(
        language === 'bn'
          ? 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে'
          : 'Password must be at least 8 characters'
      );
      return;
    }
    setSubmitting(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await api.customerLogin(loginMobile, loginPassword);
      onEnterApp(res.customer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    if (!regName.trim()) {
      setError(
        language === 'bn' ? 'অনুগ্রহ করে আপনার পুরো নাম লিখুন' : 'Full Name is required'
      );
      return;
    }
    const digits = regMobile.replace(/\D/g, '');
    if (digits.length < 10) {
      setError(
        language === 'bn'
          ? 'অনুগ্রহ করে সঠিক ১০ সংখ্যার মোবাইল নম্বর দিন'
          : 'Please enter a valid 10-digit mobile number'
      );
      return;
    }
    if (!/^\d{4,6}$/.test(regPin.trim())) {
      setError(
        language === 'bn'
          ? 'রিকভারি পিন ৪ থেকে ৬ সংখ্যার হতে হবে'
          : 'Recovery PIN must be 4 to 6 digits'
      );
      return;
    }
    if (regPassword.length < 8) {
      setError(
        language === 'bn'
          ? 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে'
          : 'Password must be at least 8 characters'
      );
      return;
    }
    if (regPassword !== regConfirm) {
      setError(
        language === 'bn' ? 'পাসওয়ার্ড দুটি মেলেনি' : 'Passwords do not match'
      );
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await api.customerRegister({
        fullName: regName.trim(),
        mobile: regMobile,
        password: regPassword,
        confirmPassword: regConfirm,
        recoveryPin: regPin.trim(),
      });
      onEnterApp(res.customer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyRecovery = async (e: FormEvent) => {
    e.preventDefault();
    const digits = recMobile.replace(/\D/g, '');
    if (digits.length < 10 || !/^\d{4,6}$/.test(recPin.trim())) {
      setError('Enter registered mobile number and 4-6 digit Recovery PIN');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await api.verifyRecoveryPin(recMobile, recPin.trim());
      setResetToken(res.resetToken);
      setVerifiedName(res.fullName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('Passwords do not match');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await api.resetPasswordWithRecoveryToken({
        resetToken,
        newPassword,
        confirmPassword: confirmNewPassword,
      });
      setLoginMobile(recMobile);
      setLoginPassword('');
      setRecPin('');
      setResetToken('');
      setVerifiedName('');
      setNewPassword('');
      setConfirmNewPassword('');
      setMode('login');
      setSuccessMsg(
        language === 'bn'
          ? 'পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে। এখন লগইন করুন।'
          : 'Password reset successful. Please login with your new password.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-700 via-blue-700 to-blue-900 flex flex-col items-center justify-center p-4 sm:p-5">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-blue-100 p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <AppLogo size="xl" className="mb-3.5 border-blue-200" />
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {settings.appName || 'Digital Sathi'}
          </h1>
          <p className="text-sm font-semibold text-blue-700 mt-1">
            {settings.taglineEn} · {settings.taglineBn}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {mode === 'login'
              ? 'Customer Login · গ্রাহক লগইন'
              : mode === 'register'
                ? 'Create Account · নতুন অ্যাকাউন্ট তৈরি করুন'
                : 'Recover Password · পাসওয়ার্ড পুনরুদ্ধার'}
          </p>
        </div>

        {/* Subtle tricolor civic divider */}
        <div className="my-5 h-1 w-24 mx-auto rounded-full overflow-hidden flex">
          <div className="flex-1 bg-orange-500" />
          <div className="flex-1 bg-blue-600" />
          <div className="flex-1 bg-emerald-600" />
        </div>

        {successMsg && (
          <div
            role="status"
            className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700"
          >
            {error}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="login-mobile"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Mobile Number / মোবাইল নম্বর
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-mobile"
                  type="tel"
                  inputMode="numeric"
                  value={loginMobile}
                  onChange={(e) => {
                    setLoginMobile(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter 10-digit Mobile Number"
                  autoComplete="tel"
                  className="w-full min-h-[48px] pl-10 pr-4 py-3 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Password (min 8 chars) / পাসওয়ার্ড
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showLoginPass ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter Password"
                  autoComplete="current-password"
                  className="w-full min-h-[48px] pl-4 pr-12 py-3 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPass((v) => !v)}
                  aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800"
                >
                  {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <button
                type="button"
                onClick={() => switchMode('forgot')}
                className="text-xs font-semibold text-blue-700 hover:underline py-1 cursor-pointer"
              >
                Forgot Password?
              </button>
              <button
                type="button"
                onClick={onOpenAdminLogin}
                className="text-xs font-medium text-slate-400 hover:text-blue-700 py-1.5 px-2 rounded-lg transition-colors cursor-pointer"
              >
                Admin Panel
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              <span>{submitting ? 'Signing in...' : 'Login / লগইন করুন'}</span>
            </button>

            <button
              type="button"
              onClick={() => switchMode('register')}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-blue-800 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Create Account / নতুন অ্যাকাউন্ট</span>
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div>
              <label
                htmlFor="reg-name"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Full Name / পুরো নাম
              </label>
              <input
                id="reg-name"
                type="text"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="Enter Your Full Name"
                maxLength={120}
                autoComplete="name"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="reg-mobile"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Mobile Number (1 account per number) / মোবাইল নম্বর
              </label>
              <input
                id="reg-mobile"
                type="tel"
                inputMode="numeric"
                value={regMobile}
                onChange={(e) => setRegMobile(e.target.value)}
                placeholder="10-digit Mobile Number"
                autoComplete="tel"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="reg-pin"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Recovery PIN (4–6 digits, no OTP needed) / রিকভারি পিন
              </label>
              <input
                id="reg-pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={regPin}
                onChange={(e) => setRegPin(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 1234 (remember for password reset)"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="reg-pass"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Password (minimum 8 characters) / পাসওয়ার্ড
              </label>
              <div className="relative">
                <input
                  id="reg-pass"
                  type={showRegPass ? 'text' : 'password'}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowRegPass((v) => !v)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-500"
                >
                  {showRegPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-confirm"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Confirm Password / পাসওয়ার্ড নিশ্চিত করুন
              </label>
              <input
                id="reg-confirm"
                type={showRegPass ? 'text' : 'password'}
                value={regConfirm}
                onChange={(e) => setRegConfirm(e.target.value)}
                placeholder="Re-enter Password"
                autoComplete="new-password"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>
                {submitting ? 'Creating Account...' : 'Create Account / অ্যাকাউন্ট তৈরি করুন'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full min-h-[42px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs cursor-pointer"
            >
              Already have an account? Back to Login / লগইনে ফিরুন
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <div className="space-y-4">
            {!resetToken ? (
              <form onSubmit={handleVerifyRecovery} className="space-y-4">
                <div>
                  <label
                    htmlFor="rec-mobile"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Registered Mobile Number / নিবন্ধিত মোবাইল নম্বর
                  </label>
                  <input
                    id="rec-mobile"
                    type="tel"
                    inputMode="numeric"
                    value={recMobile}
                    onChange={(e) => setRecMobile(e.target.value)}
                    placeholder="Enter Registered Mobile Number"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="rec-pin"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Recovery PIN (4–6 digits) / রিকভারি পিন
                  </label>
                  <input
                    id="rec-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={recPin}
                    onChange={(e) => setRecPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter Recovery PIN"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{submitting ? 'Verifying...' : 'Verify & Continue / যাচাই করুন'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2.5 text-xs text-blue-900">
                  Verified account: <strong>{verifiedName}</strong>
                </div>
                <div>
                  <label
                    htmlFor="reset-new-pass"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    New Password (min 8 characters) / নতুন পাসওয়ার্ড
                  </label>
                  <div className="relative">
                    <input
                      id="reset-new-pass"
                      type={showNewPass ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter New Password"
                      className="w-full min-h-[46px] pl-3.5 pr-11 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass((v) => !v)}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-500"
                    >
                      {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="reset-confirm-pass"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Confirm New Password / পাসওয়ার্ড নিশ্চিত করুন
                  </label>
                  <input
                    id="reset-confirm-pass"
                    type={showNewPass ? 'text' : 'password'}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Confirm New Password"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold text-sm cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Reset Password / পাসওয়ার্ড রিসেট করুন'}
                </button>
              </form>
            )}

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-[11px] text-slate-600 leading-relaxed">
              Forgot your Recovery PIN? Contact Digital Sathi Admin with your registered mobile number for an Admin-assisted temporary password reset.
              <br />
              রিকভারি পিন ভুলে গেলে আপনার মোবাইল নম্বর সহ অ্যাডমিনের সাহায্য নিন।
            </div>

            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full min-h-[42px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs cursor-pointer"
            >
              Back to Login / লগইনে ফিরুন
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminLoginScreen({
  onBack,
  onSuccess,
}: {
  onBack: () => void;
  onSuccess: (adminId: string) => void;
}) {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!userId.trim() || !password) {
      setError('Invalid Admin ID or Password');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await api.adminLogin(userId.trim(), password);
      onSuccess(res.adminId);
    } catch {
      setError('Invalid Admin ID or Password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <header className="bg-blue-800 text-white px-4 h-14 flex items-center gap-3 shadow-sm">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Login"
          className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl hover:bg-blue-700 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="leading-tight">
          <h1 className="text-base font-semibold">Admin Login</h1>
          <p className="text-[11px] text-blue-200">অ্যাডমিন লগইন</p>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Digital Sathi Admin
              </h2>
              <p className="text-xs text-slate-500">
                সুরক্ষিত অ্যাডমিন প্যানেল প্রবেশ
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-user-id"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                User ID
              </label>
              <input
                id="admin-user-id"
                type="text"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="Enter Admin User ID"
                autoComplete="username"
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter Admin Password"
                  autoComplete="current-password"
                  className="w-full min-h-[46px] pl-4 pr-12 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{submitting ? 'Verifying...' : 'Login'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function MaintenanceScreen({
  settings,
  onOpenAdminLogin,
}: {
  settings: AppSettings;
  onOpenAdminLogin: () => void;
}) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 shadow-sm space-y-4">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center">
          <Wrench className="w-8 h-8" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">
          {settings.appName} · Maintenance
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          {settings.maintenanceMessageEn}
        </p>
        <p className="text-sm text-slate-600 leading-relaxed">
          {settings.maintenanceMessageBn}
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={onOpenAdminLogin}
            className="text-xs font-medium text-slate-400 hover:text-blue-700 py-2 px-3 rounded-lg"
          >
            Admin Access
          </button>
        </div>
      </div>
    </div>
  );
}
