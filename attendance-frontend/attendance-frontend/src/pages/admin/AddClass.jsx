import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  UserPlus,
  School,
  Menu,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  X,
} from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import api from '../../api/axios';

export default function AddClass() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const [className, setClassName] = useState('');
  const [classCode, setClassCode] = useState('');
  const [description, setDescription] = useState('');
  const [classNameError, setClassNameError] = useState('');

  const [serverError, setServerError] = useState('');
  const [serverSuccess, setServerSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validateClassName = (val) => /^[a-zA-Z\s]+$/.test(val.trim());

  const handleClassNameChange = (e) => {
    const val = e.target.value;
    setClassName(val);
    if (val.trim() && !validateClassName(val)) {
      setClassNameError('Class Name must contain only letters and spaces, no numbers allowed.');
    } else {
      setClassNameError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setServerSuccess('');

    if (!validateClassName(className)) {
      setClassNameError('Class Name must contain only letters and spaces, no numbers allowed.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/api/admin/add-class', {
        className: className.trim(),
        classCode: classCode.trim(),
        description: description.trim(),
      });
      setServerSuccess(res.data?.message || 'Class added successfully!');
      setClassName('');
      setClassCode('');
      setDescription('');
    } catch (err) {
      setServerError(err.response?.data?.error || 'Failed to add class. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const navItems = [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Add Teacher', to: '/admin/add-teacher', icon: UserPlus },
    { label: 'Add Class', to: '/admin/add-class', icon: School },
  ];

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
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Add New Class</h1>
              <p className="text-sm text-slate-500 mt-1">
                Create a new academic class and assign a unique identifier.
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
                <School className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold leading-tight">Class Information</h2>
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
                    <label htmlFor="className" className="block text-sm font-semibold text-slate-700 mb-2">
                      Class Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="className"
                      type="text"
                      value={className}
                      onChange={handleClassNameChange}
                      placeholder="e.g., Final Year IT"
                      required
                      className={`w-full px-4 py-3 rounded-xl border text-sm transition focus:outline-none focus:ring-4 ${
                        classNameError
                          ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/15'
                          : 'border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/15'
                      }`}
                    />
                    {classNameError ? (
                      <p className="mt-2 text-xs font-medium text-rose-600 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{classNameError}</span>
                      </p>
                    ) : (
                      <p className="mt-1.5 text-xs text-slate-500">Letters and spaces only (no numbers).</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="classCode" className="block text-sm font-semibold text-slate-700 mb-2">
                      Class Code <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="classCode"
                      type="text"
                      value={classCode}
                      onChange={(e) => setClassCode(e.target.value)}
                      placeholder="e.g., BE-IT-2027"
                      required
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm transition focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                    />
                    <p className="mt-1.5 text-xs text-slate-500">Unique identifier for the class.</p>
                  </div>
                </div>

                <div>
                  <label htmlFor="description" className="block text-sm font-semibold text-slate-700 mb-2">
                    Description
                  </label>
                  <textarea
                    id="description"
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Optional notes about division, semester, or department..."
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm transition focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 resize-y"
                  />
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
                    disabled={submitting || Boolean(classNameError)}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-md shadow-indigo-600/25 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 disabled:cursor-not-allowed transition"
                  >
                    <School className="w-4 h-4" />
                    <span>{submitting ? 'Adding Class...' : 'Add Class'}</span>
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