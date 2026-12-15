import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  Menu,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  Info,
  X,
  ChevronDown,
} from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import api from '../../api/axios';

export default function TeacherAddSubject() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const [classes, setClasses] = useState([]);
  const [allSubjects, setAllSubjects] = useState([]);

  const [classId, setClassId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [description, setDescription] = useState('');
  const [subjectNameError, setSubjectNameError] = useState('');

  const [serverError, setServerError] = useState('');
  const [serverSuccess, setServerSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get('/api/teacher/add-subject')
      .then((res) => {
        setClasses(res.data?.classes || []);
        setAllSubjects(res.data?.allSubjects || []);
      })
      .catch(() => setServerError('Failed to load classes and subjects.'));
  }, []);

  const filteredSubjects = useMemo(() => {
    if (!classId) return [];
    return allSubjects.filter((s) => String(s.classId) === String(classId));
  }, [allSubjects, classId]);

  const validateSubjectName = (val) => /^[a-zA-Z\s]+$/.test(val.trim());

  const handleClassChange = (e) => {
    setClassId(e.target.value);
    setSelectedSubjectId('');
    setSubjectName('');
    setSubjectCode('');
    setDescription('');
    setSubjectNameError('');
  };

  const handleExistingSubjectChange = (e) => {
    const subId = e.target.value;
    setSelectedSubjectId(subId);
    if (subId) {
      const found = filteredSubjects.find((s) => String(s.id) === String(subId));
      if (found) {
        setSubjectName(found.subjectName || '');
        setSubjectCode(found.subjectCode || '');
        setDescription(found.description || '');
        setSubjectNameError(
          found.subjectName && !validateSubjectName(found.subjectName)
            ? 'Subject Name must contain only letters and spaces, no numbers allowed.'
            : ''
        );
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setServerSuccess('');

    if (!validateSubjectName(subjectName)) {
      setSubjectNameError('Subject Name must contain only letters and spaces, no numbers allowed.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/api/teacher/add-subject', {
        classId,
        selectedSubjectId: selectedSubjectId || null,
        subjectName: subjectName.trim(),
        subjectCode: subjectCode.trim(),
        description: description.trim(),
      });
      setServerSuccess(res.data?.message || 'Subject added successfully!');
      setClassId('');
      setSelectedSubjectId('');
      setSubjectName('');
      setSubjectCode('');
      setDescription('');
    } catch (err) {
      setServerError(err.response?.data?.error || 'Failed to add subject. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const navItems = [
    { label: 'Dashboard', to: '/teacher/dashboard', icon: LayoutDashboard },
    { label: 'Add Subject', to: '/teacher/add-subject', icon: BookOpen },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50">
      <Sidebar title="Teacher Panel" navItems={navItems} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setMobileOpen(true)} className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100">
              <Menu className="w-6 h-6" />
            </button>
            <span className="font-bold text-slate-900">Teacher Panel</span>
          </div>
          <Link to="/teacher/dashboard" className="text-xs font-semibold text-indigo-600">
            Dashboard
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-4xl w-full mx-auto">
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Add New Subject</h1>
              <p className="text-sm text-slate-500 mt-1">
                Select a class and pick an existing template or create a new subject.
              </p>
            </div>
            <Link
              to="/teacher/dashboard"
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
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold leading-tight">Subject Information</h2>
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
                    <label htmlFor="classId" className="block text-sm font-semibold text-slate-700 mb-2">
                      Select Class <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        id="classId"
                        value={classId}
                        onChange={handleClassChange}
                        required
                        className="w-full appearance-none px-4 py-3 pr-10 rounded-xl border border-slate-200 bg-slate-50/50 text-sm transition focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                      >
                        <option value="">-- Select a Class --</option>
                        {classes.map((cls) => (
                          <option key={cls.id} value={cls.id}>
                            {cls.className} ({cls.classCode})
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="selectedSubjectId" className="block text-sm font-semibold text-slate-700 mb-2">
                      Select Subject
                    </label>
                    <div className="relative">
                      <select
                        id="selectedSubjectId"
                        value={selectedSubjectId}
                        onChange={handleExistingSubjectChange}
                        disabled={!classId || filteredSubjects.length === 0}
                        className="w-full appearance-none px-4 py-3 pr-10 rounded-xl border border-slate-200 bg-slate-50/50 text-sm transition focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {!classId ? (
                          <option value="">-- Select a class first --</option>
                        ) : filteredSubjects.length === 0 ? (
                          <option value="">-- No subjects for this class yet --</option>
                        ) : (
                          <>
                            <option value="">-- Select a subject (optional) --</option>
                            {filteredSubjects.map((sub) => (
                              <option key={sub.id} value={sub.id}>
                                {sub.subjectName} ({sub.subjectCode})
                              </option>
                            ))}
                          </>
                        )}
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500">Subjects will load based on the selected class.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="subjectName" className="block text-sm font-semibold text-slate-700 mb-2">
                      Subject Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="subjectName"
                      type="text"
                      value={subjectName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSubjectName(val);
                        setSubjectNameError(
                          val.trim() && !validateSubjectName(val)
                            ? 'Subject Name must contain only letters and spaces, no numbers allowed.'
                            : ''
                        );
                      }}
                      placeholder="e.g., Data Structures"
                      required
                      className={`w-full px-4 py-3 rounded-xl border text-sm transition focus:outline-none focus:ring-4 ${
                        subjectNameError
                          ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/15'
                          : 'border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/15'
                      }`}
                    />
                    {subjectNameError ? (
                      <p className="mt-2 text-xs font-medium text-rose-600 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{subjectNameError}</span>
                      </p>
                    ) : (
                      <p className="mt-1.5 text-xs text-slate-500">Letters and spaces only (no numbers).</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="subjectCode" className="block text-sm font-semibold text-slate-700 mb-2">
                      Subject Code <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="subjectCode"
                      type="text"
                      value={subjectCode}
                      onChange={(e) => setSubjectCode(e.target.value)}
                      placeholder="e.g., CS202"
                      required
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm transition focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                    />
                    <p className="mt-1.5 text-xs text-slate-500">Share this code with students to mark attendance.</p>
                  </div>
                </div>

                <div>
                  <label htmlFor="description" className="block text-sm font-semibold text-slate-700 mb-2">
                    Description
                  </label>
                  <textarea
                    id="description"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Optional description or syllabus notes..."
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm transition focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 resize-y"
                  />
                </div>

                <div className="flex items-start gap-3 p-4 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs sm:text-sm">
                  <Info className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
                  <div>
                    <strong>Note:</strong> This subject will be assigned to you automatically. Students will use the subject code to mark their attendance.
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
                  <Link
                    to="/teacher/dashboard"
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    Cancel
                  </Link>
                  <button
                    type="submit"
                    disabled={submitting || Boolean(subjectNameError)}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-md shadow-indigo-600/25 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 disabled:cursor-not-allowed transition"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>{submitting ? 'Adding Subject...' : 'Add Subject'}</span>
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