import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, Check, RefreshCw, ArrowLeft, CheckCircle, AlertCircle, X } from 'lucide-react';
import api from '../../api/axios';

export default function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();
  const otpInputRef = useRef(null);

  const email = location.state?.email || '';
  const username = location.state?.username || '';

  const [otp, setOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [serverSuccess, setServerSuccess] = useState(location.state?.success || '');
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    otpInputRef.current?.focus();
  }, []);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) return;

    setServerError('');
    setServerSuccess('');
    setSubmitting(true);

    try {
      const res = await api.post('/api/auth/verify-otp', { email, username, otp });
      const approved = res.data?.approved !== false;
      navigate(approved ? '/student/dashboard' : '/student/pending');
    } catch (err) {
      setServerError(err.response?.data?.error || 'Invalid or expired OTP. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!username) {
      setServerError('Username not found. Please go back to login.');
      return;
    }

    setServerError('');
    setServerSuccess('');
    setResending(true);

    try {
      const res = await api.post('/api/auth/resend-otp', { email, username });
      setServerSuccess(res.data?.message || 'A new OTP has been sent to your email.');
    } catch (err) {
      setServerError(err.response?.data?.error || 'Failed to resend OTP.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/10">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-6 py-8 text-center text-white">
          <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Verify OTP</h1>
          <p className="text-sm text-indigo-100 mt-1">Enter the OTP sent to your email</p>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 space-y-5">
          {serverSuccess && (
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
              <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <div className="flex-1">{serverSuccess}</div>
              <button type="button" onClick={() => setServerSuccess('')} className="text-emerald-500 hover:text-emerald-700">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {serverError && (
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <div className="flex-1">{serverError}</div>
              <button type="button" onClick={() => setServerError('')} className="text-rose-500 hover:text-rose-700">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Email Info Card */}
          <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200/80">
            <div className="flex items-center gap-2 text-sm text-slate-800">
              <Mail className="w-4 h-4 text-indigo-600 shrink-0" />
              <span className="font-semibold">Email:</span>
              <span className="truncate font-medium text-indigo-900">{email || 'user@example.com'}</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600">
              Check your inbox for the 6-digit verification code.
            </p>
          </div>

          <form onSubmit={handleVerify} className="space-y-5">
            <div>
              <label htmlFor="otp" className="block text-sm font-semibold text-slate-700 mb-2">
                Enter 6-Digit OTP
              </label>
              <input
                ref={otpInputRef}
                id="otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                autoComplete="one-time-code"
                required
                className="w-full px-4 py-4 rounded-2xl border-2 border-slate-200 bg-slate-50/60 text-center text-2xl sm:text-3xl font-bold font-mono tracking-[0.5em] text-slate-900 placeholder:text-slate-300 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 transition"
              />
            </div>

            <div className="space-y-2.5">
              <button
                type="submit"
                disabled={submitting || otp.length !== 6}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-bold shadow-md shadow-indigo-600/25 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <Check className="w-4 h-4" />
                <span>{submitting ? 'Verifying...' : 'Verify OTP'}</span>
              </button>

              <button
                type="button"
                onClick={handleResend}
                disabled={resending}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60 transition"
              >
                <RefreshCw className={`w-4 h-4 ${resending ? 'animate-spin' : ''}`} />
                <span>{resending ? 'Resending...' : 'Resend OTP'}</span>
              </button>

              <Link
                to="/login"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-rose-200 bg-rose-50/50 text-rose-700 text-sm font-semibold hover:bg-rose-100/70 transition"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Login</span>
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}