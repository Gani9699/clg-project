import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  UserPlus,
  BookOpen,
  School,
  Menu,
  ArrowLeft,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
  X,
} from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import api from '../../api/axios';

export default function AddTeacher() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState({
    username: '',
    fullName: '',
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
      password: !validatePassword(password)
        ? 'Password must contain uppercase, lowercase, number, and special character.'
        : '',
    };

    if (nextErrors.username || nextErrors.fullName || nextErrors.password) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/api/admin/add-teacher', {
        username: username.trim(),
        email: email.trim(),
        fullName: fullName.trim(),
        password,
      });
      setServerSuccess(res.data?.message || 'Teacher added successfully!');
      setUsername('');
      setEmail('');
      setFullName('');
      setPassword('');
    } catch (err) {
      setServerError(err.response?.data?.error || 'Failed to add teacher. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const navItems = [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Add Teacher', to: '/admin/add-teacher', icon: UserPlus },
    { label: 'Add Subject', to: '/admin/add-subject', icon: BookOpen },
    { label: 'Add Class', to: '/admin/add-class', icon: School },
  ];

  const hasErrors = Boolean(errors.username || errors.fullName || errors.password);

  return (
    <div className="min-h-screen flex bg-slate-50">
      <Sidebar title="Admin Panel" navItems={navItems} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-6 h-6" />
            </button>
            <span className="font-bold text-slate-900">Admin Panel</span>
          </div>
          <Link to="/admin/dashboard" className="text-xs font-semibold text-indigo-600">
            Dashboard
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-4xl w-full mx-auto">
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Add New Teacher</h1>
              <p className="text-sm text-slate-500 mt-1">
                Create a faculty account with login credentials.
              </p>
            </div>
            <Link
              to="/admin/dashboard"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm self-start sm:self-auto"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </Link>
          </div>

          {/* Form Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-6 py-5 text-white flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0">
                <UserPlus className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold leading-tight">Teacher Information</h2>
                <p className="text-xs text-indigo-100 mt-0.5">All required fields are marked with an asterisk (*)</p>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              {serverError && (
                <div className="mb-6 flex items-start gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
                  <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                  <div className="flex-1 font-medium">{serverError}</div>
                  <button type="button" onClick={() => setServerError('')} className="text-rose-400 hover:text-rose-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {serverSuccess && (
                <div className="mb-6 flex items-start gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                  <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <div className="flex-1 font-medium">{serverSuccess}</div>
                  <button type="button" onClick={() => setServerSuccess('')} className="text-emerald-400 hover:text-emerald-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="username" className="block text-sm font-semibold text-slate-700 mb-2">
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
                      placeholder="e.g., profsharma"
                      required
                      className={`w-full px-4 py-3 rounded-xl border text-sm transition focus:outline-none focus:ring-4 ${
                        errors.username
                          ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/15'
                          : 'border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/15'
                      }`}
                    />
                    {errors.username && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.username}</p>}
                  </div>

                  <div>
                    <label htmlFor="email" className="block text-sm font-semibold text-slate-700 mb-2">
                      Email <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="teacher@college.edu"
                      required
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm transition focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="fullName" className="block text-sm font-semibold text-slate-700 mb-2">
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
                    className={`w-full px-4 py-3 rounded-xl border text-sm transition focus:outline-none focus:ring-4 ${
                      errors.fullName
                        ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/15'
                        : 'border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/15'
                    }`}
                  />
                  {errors.fullName && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.fullName}</p>}
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-semibold text-slate-700 mb-2">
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
                      className={`w-full px-4 py-3 pr-11 rounded-xl border text-sm transition focus:outline-none focus:ring-4 ${
                        errors.password
                          ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/15'
                          : 'border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/15'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute inset-y-0 right-0 px-3.5 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[
                      { ok: pwdChecks.upper, label: 'Uppercase' },
                      { ok: pwdChecks.lower, label: 'Lowercase' },
                      { ok: pwdChecks.number, label: 'Number' },
                      { ok: pwdChecks.special, label: 'Special char' },
                    ].map((rule) => (
                      <span
                        key={rule.label}
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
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

                <div className="pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
                  <Link
                    to="/admin/dashboard"
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    Cancel
                  </Link>
                  <button
                    type="submit"
                    disabled={submitting || hasErrors}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-md shadow-indigo-600/25 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 disabled:cursor-not-allowed transition"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{submitting ? 'Adding Teacher...' : 'Add Teacher'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}