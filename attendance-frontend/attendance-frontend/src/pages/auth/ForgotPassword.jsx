import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Key, User, Shield, Lock, Eye, EyeOff, Send, ArrowLeft, CheckCircle, AlertCircle } from 'lucide-react';
import api from '../../api/axios';

const validatePassword = (pwd) =>
  /[A-Z]/.test(pwd) &&
  /[a-z]/.test(pwd) &&
  /[0-9]/.test(pwd) &&
  /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pwd);

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1 = request OTP, 2 = reset password
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [resolvedEmail, setResolvedEmail] = useState('');

  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [step1Error, setStep1Error] = useState('');
  const [errors, setErrors] = useState({ otp: '', newPassword: '', confirmPassword: '' });
  const [serverError, setServerError] = useState('');
  const [serverSuccess, setServerSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const pwdChecks = {
    upper: /[A-Z]/.test(newPassword),
    lower: /[a-z]/.test(newPassword),
    number: /[0-9]/.test(newPassword),
    special: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(newPassword),
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setServerError('');
    setServerSuccess('');

    if (!usernameOrEmail.trim()) {
      setStep1Error('Please enter your username or email.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/api/auth/forgot-password', {
        usernameOrEmail: usernameOrEmail.trim(),
      });
      setResolvedEmail(res.data?.email || '');
      setServerSuccess(res.data?.message || 'OTP sent to your registered email.');
      setStep(2);
    } catch (err) {
      setServerError(err.response?.data?.error || 'Account not found or failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setServerError('');
    setServerSuccess('');

    const nextErrors = {
      otp: !/^\d{6}$/.test(otp.trim()) ? 'OTP must be exactly 6 digits.' : '',
      newPassword: !validatePassword(newPassword)
        ? 'Password must contain uppercase, lowercase, number, and special character.'
        : '',
      confirmPassword: confirmPassword !== newPassword ? 'Passwords do not match.' : '',
    };

    if (nextErrors.otp || nextErrors.newPassword || nextErrors.confirmPassword) {
      setErrors(nextErrors);
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/api/auth/reset-password', {
        email: resolvedEmail,
        otp: otp.trim(),
        newPassword,
        confirmPassword,
      });
      const msg = res.data?.message || 'Password reset successfully! Please sign in.';
      navigate('/login', { state: { success: msg } });
    } catch (err) {
      setServerError(err.response?.data?.error || 'Failed to reset password. Check your OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-4 py-8">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/10">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-6 py-7 text-center text-white">
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
            <Key className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Forgot Password</h1>
          <p className="text-sm text-indigo-100 mt-1">
            {step === 1 ? "We'll send an OTP to your registered email" : 'Enter the OTP and set a new password'}
          </p>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 space-y-5">
          {serverError && (
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          {serverSuccess && (
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
              <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <span>{serverSuccess}</span>
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleRequestOtp} className="space-y-4" noValidate>
              <div>
                <label htmlFor="usernameOrEmail" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Username or Email
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="usernameOrEmail"
                    type="text"
                    value={usernameOrEmail}
                    onChange={(e) => {
                      const val = e.target.value;
                      setUsernameOrEmail(val);
                      setStep1Error(val.trim() ? '' : 'Please enter your username or email.');
                    }}
                    placeholder="Enter your username or email"
                    className={`w-full pl-10 pr-4 py-3 rounded-xl border text-sm transition focus:outline-none focus:ring-4 ${
                      step1Error
                        ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/15'
                        : 'border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/15'
                    }`}
                  />
                </div>
                {step1Error && <p className="mt-1.5 text-xs font-medium text-rose-600">{step1Error}</p>}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-bold shadow-md shadow-indigo-600/25 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 transition"
              >
                <Send className="w-4 h-4" />
                <span>{loading ? 'Sending OTP...' : 'Send OTP'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4" noValidate>
              {/* OTP */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">OTP</label>
                <div className="relative">
                  <Shield className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setOtp(val);
                      setErrors((p) => ({
                        ...p,
                        otp: val && !/^\d{6}$/.test(val) ? 'OTP must be exactly 6 digits.' : '',
                      }));
                    }}
                    placeholder="Enter 6-digit OTP"
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm tracking-widest font-mono transition focus:outline-none focus:ring-4 ${
                      errors.otp
                        ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/15'
                        : 'border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/15'
                    }`}
                  />
                </div>
                {errors.otp && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.otp}</p>}
              </div>

              {/* New Password */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">New Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showNew ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewPassword(val);
                      setErrors((p) => ({
                        ...p,
                        newPassword:
                          val && !validatePassword(val)
                            ? 'Password must contain uppercase, lowercase, number, and special character.'
                            : '',
                        confirmPassword:
                          confirmPassword && confirmPassword !== val ? 'Passwords do not match.' : '',
                      }));
                    }}
                    placeholder="Enter new password"
                    className={`w-full pl-10 pr-11 py-2.5 rounded-xl border text-sm transition focus:outline-none focus:ring-4 ${
                      errors.newPassword
                        ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/15'
                        : 'border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/15'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    className="absolute inset-y-0 right-0 px-3.5 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[
                    { ok: pwdChecks.upper, label: 'Uppercase' },
                    { ok: pwdChecks.lower, label: 'Lowercase' },
                    { ok: pwdChecks.number, label: 'Number' },
                    { ok: pwdChecks.special, label: 'Special char' },
                  ].map((r) => (
                    <span
                      key={r.label}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        r.ok
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border border-slate-200'
                      }`}
                    >
                      <span>{r.ok ? '✓' : '•'}</span>
                      <span>{r.label}</span>
                    </span>
                  ))}
                </div>
                {errors.newPassword && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.newPassword}</p>}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Confirm Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => {
                      const val = e.target.value;
                      setConfirmPassword(val);
                      setErrors((p) => ({
                        ...p,
                        confirmPassword: val !== newPassword ? 'Passwords do not match.' : '',
                      }));
                    }}
                    placeholder="Confirm new password"
                    className={`w-full pl-10 pr-11 py-2.5 rounded-xl border text-sm transition focus:outline-none focus:ring-4 ${
                      errors.confirmPassword
                        ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/15'
                        : 'border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/15'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    className="absolute inset-y-0 right-0 px-3.5 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.confirmPassword}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-bold shadow-md shadow-indigo-600/25 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 transition"
              >
                <CheckCircle className="w-4 h-4" />
                <span>{loading ? 'Resetting...' : 'Reset Password'}</span>
              </button>
            </form>
          )}

          <div className="pt-2 text-center">
            <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Login</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}