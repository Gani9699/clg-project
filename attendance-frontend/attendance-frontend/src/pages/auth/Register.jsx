import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, Eye, EyeOff, Info, CheckCircle, AlertCircle } from 'lucide-react';
import api from '../../api/axios';

export default function Register() {
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState({
    username: '',
    fullName: '',
    parentEmail: '',
    password: '',
  });
  const [serverError, setServerError] = useState('');
  const [serverSuccess, setServerSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validateUsername = (val) => /^[a-zA-Z]+$/.test(val.trim());

  const validateFullName = (val) => {
    const trimmed = val.trim();
    const words = trimmed.split(/\s+/);
    return (
      trimmed.length >= 3 &&
      trimmed.length <= 50 &&
      /^[a-zA-Z\s]+$/.test(trimmed) &&
      words.length >= 2 &&
      words.every((w) => w.length > 0)
    );
  };

  const validateParentEmail = (val) => {
    if (!val || val.trim() === '') return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
  };

  const pwdChecks = {
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
  };

  const validatePassword = (val) =>
    /[A-Z]/.test(val) &&
    /[a-z]/.test(val) &&
    /[0-9]/.test(val) &&
    /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(val);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setServerSuccess('');

    const nextErrors = {
      username: !validateUsername(username)
        ? 'Username must contain only letters, no numbers allowed.'
        : '',
      fullName: !validateFullName(fullName)
        ? 'Full name must be letters only, at least 2 words, max 50 characters (e.g. John Smith).'
        : '',
      parentEmail: !validateParentEmail(parentEmail)
        ? parentEmail.trim() === ''
          ? "Parent's email is required."
          : 'Please enter a valid email address.'
        : '',
      password: !validatePassword(password)
        ? 'Password must contain uppercase, lowercase, number, and special character.'
        : '',
    };

    if (nextErrors.username || nextErrors.fullName || nextErrors.parentEmail || nextErrors.password) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/api/auth/register', {
        username: username.trim(),
        email: email.trim(),
        fullName: fullName.trim(),
        parentEmail: parentEmail.trim(),
        password,
      });

      const msg = res.data?.message || 'Registration successful! Your account is pending teacher approval.';
      setServerSuccess(msg);
      setTimeout(() => {
        navigate('/login', { state: { success: msg } });
      }, 1200);
    } catch (err) {
      setServerError(err.response?.data?.error || 'Registration failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  const hasErrors = Boolean(errors.username || errors.fullName || errors.parentEmail || errors.password);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-4 py-8">
      <div className="max-w-xl w-full bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/10">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-6 py-7 text-center text-white">
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
            <UserPlus className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Student Registration</h1>
          <p className="text-sm text-indigo-100 mt-1">Create your student account</p>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8">
          {serverError && (
            <div className="mb-5 flex items-start gap-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          {serverSuccess && (
            <div className="mb-5 flex items-start gap-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
              <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <span>{serverSuccess}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="username" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Username <span className="text-rose-500">*</span>
                </label>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => {
                    const val = e.target.value;
                    setUsername(val);
                    setErrors((p) => ({
                      ...p,
                      username:
                        val.trim() && !validateUsername(val)
                          ? 'Username must contain only letters, no numbers allowed.'
                          : '',
                    }));
                  }}
                  placeholder="e.g., sumitpawar"
                  required
                  className={`w-full px-4 py-2.5 rounded-xl border text-sm transition focus:outline-none focus:ring-4 ${
                    errors.username
                      ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/15'
                      : 'border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/15'
                  }`}
                />
                {errors.username && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.username}</p>}
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Email <span className="text-rose-500">*</span>
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@college.edu"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm transition focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                />
              </div>
            </div>

            {/* Full Name */}
            <div>
              <label htmlFor="fullName" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="fullName"
                type="text"
                maxLength={50}
                value={fullName}
                onChange={(e) => {
                  const val = e.target.value;
                  setFullName(val);
                  setErrors((p) => ({
                    ...p,
                    fullName:
                      val && !validateFullName(val)
                        ? 'Full name must be letters only, at least 2 words, max 50 characters (e.g. John Smith).'
                        : '',
                  }));
                }}
                placeholder="First Last"
                required
                className={`w-full px-4 py-2.5 rounded-xl border text-sm transition focus:outline-none focus:ring-4 ${
                  errors.fullName
                    ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {errors.fullName && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.fullName}</p>}
            </div>

            {/* Parent's Email */}
            <div>
              <label htmlFor="parentEmail" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Parent's Email <span className="text-rose-500">*</span>
              </label>
              <input
                id="parentEmail"
                type="email"
                value={parentEmail}
                onChange={(e) => {
                  const val = e.target.value;
                  setParentEmail(val);
                  setErrors((p) => ({
                    ...p,
                    parentEmail: !validateParentEmail(val)
                      ? val.trim() === ''
                        ? "Parent's email is required."
                        : 'Please enter a valid email address.'
                      : '',
                  }));
                }}
                placeholder="parent@example.com"
                required
                className={`w-full px-4 py-2.5 rounded-xl border text-sm transition focus:outline-none focus:ring-4 ${
                  errors.parentEmail
                    ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {errors.parentEmail ? (
                <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.parentEmail}</p>
              ) : (
                <p className="mt-1.5 text-xs text-slate-500">
                  Monthly attendance reports will also be sent to this email.
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPassword(val);
                    setErrors((p) => ({
                      ...p,
                      password:
                        val && !validatePassword(val)
                          ? 'Password must contain uppercase, lowercase, number, and special character.'
                          : '',
                    }));
                  }}
                  placeholder="Create a strong password"
                  required
                  className={`w-full px-4 py-2.5 pr-11 rounded-xl border text-sm transition focus:outline-none focus:ring-4 ${
                    errors.password
                      ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/15'
                      : 'border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/15'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 px-3.5 flex items-center text-slate-400 hover:text-slate-600 transition"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Live Password Strength Pills */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[
                  { ok: pwdChecks.upper, label: 'Uppercase' },
                  { ok: pwdChecks.lower, label: 'Lowercase' },
                  { ok: pwdChecks.number, label: 'Number' },
                  { ok: pwdChecks.special, label: 'Special char' },
                ].map((rule) => (
                  <span
                    key={rule.label}
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium transition ${
                      rule.ok
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}
                  >
                    <span>{rule.ok ? '✓' : '•'}</span>
                    <span>{rule.label}</span>
                  </span>
                ))}
              </div>

              {errors.password && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.password}</p>}
            </div>

            <button
              type="submit"
              disabled={submitting || hasErrors}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-bold shadow-md shadow-indigo-600/25 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 disabled:cursor-not-allowed transition"
            >
              <UserPlus className="w-4 h-4" />
              <span>{submitting ? 'Creating Account...' : 'Register'}</span>
            </button>
          </form>

          <div className="mt-5 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Sign In
            </Link>
          </div>

          <div className="mt-5 flex items-start gap-3 p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs leading-relaxed">
            <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
            <span>
              <strong>Note:</strong> After registration, your account will be pending approval from a teacher.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}