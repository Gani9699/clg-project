import { useState, useEffect, useRef, useMemo } from 'react';
import {
  LayoutDashboard,
  UserPlus,
  School,
  Key,
  Menu,
  X,
  Search,
  Eye,
  Edit,
  Trash2,
  Calendar,
  BarChart3,
  CheckCircle,
  AlertCircle,
  Send,
} from 'lucide-react';
import Chart from 'chart.js/auto';
import Sidebar from '../../components/Sidebar';
import api from '../../api/axios';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const validateFullName = (val) => {
  const trimmed = (val || '').trim();
  const words = trimmed.split(/\s+/);
  return (
    trimmed.length >= 3 &&
    trimmed.length <= 50 &&
    /^[a-zA-Z\s]+$/.test(trimmed) &&
    words.length >= 2 &&
    words.every((w) => w.length > 0)
  );
};

function Modal({ open, onClose, title, variant = 'indigo', children }) {
  if (!open) return null;
  const headerBg =
    variant === 'danger'
      ? 'bg-gradient-to-r from-rose-600 to-red-600'
      : 'bg-gradient-to-r from-indigo-600 to-violet-600';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className={`${headerBg} px-6 py-4 text-white flex items-center justify-between`}>
          <h3 className="font-semibold text-base">{title}</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/15">
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function AnalyticsPanel({ teacherCount, approvedCount, pendingCount, classCount, subjectCount }) {
  const distRef = useRef(null);
  const overviewRef = useRef(null);
  const statusRef = useRef(null);

  useEffect(() => {
    const charts = [];
    if (distRef.current) {
      charts.push(
        new Chart(distRef.current, {
          type: 'doughnut',
          data: {
            labels: ['Teachers', 'Approved Students', 'Pending Students'],
            datasets: [{ data: [teacherCount, approvedCount, pendingCount], backgroundColor: ['#6366f1', '#10b981', '#f59e0b'], borderWidth: 0 }],
          },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, cutout: '62%' },
        })
      );
    }
    if (overviewRef.current) {
      charts.push(
        new Chart(overviewRef.current, {
          type: 'bar',
          data: {
            labels: ['Teachers', 'Students', 'Classes', 'Subjects'],
            datasets: [{ label: 'Count', data: [teacherCount, approvedCount + pendingCount, classCount, subjectCount], backgroundColor: ['#6366f1', '#8b5cf6', '#0ea5e9', '#10b981'], borderRadius: 8 }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } }, x: { grid: { display: false } } },
          },
        })
      );
    }
    if (statusRef.current) {
      charts.push(
        new Chart(statusRef.current, {
          type: 'pie',
          data: {
            labels: ['Approved', 'Pending'],
            datasets: [{ data: [approvedCount, pendingCount], backgroundColor: ['#10b981', '#f59e0b'], borderWidth: 0 }],
          },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
        })
      );
    }
    return () => charts.forEach((c) => c.destroy());
  }, [teacherCount, approvedCount, pendingCount, classCount, subjectCount]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-800 mb-4">User Distribution</h3>
        <div className="h-64"><canvas ref={distRef} /></div>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-800 mb-4">System Overview</h3>
        <div className="h-64"><canvas ref={overviewRef} /></div>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-800 mb-4">Student Approval Status</h3>
        <div className="h-64"><canvas ref={statusRef} /></div>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-between">
        <h3 className="text-sm font-semibold text-slate-800 mb-4">Quick Summary</h3>
        <div className="grid grid-cols-2 gap-4 flex-1">
          {[
            { label: 'Teachers', value: teacherCount, bg: 'from-indigo-500 to-violet-600' },
            { label: 'Total Students', value: approvedCount + pendingCount, bg: 'from-fuchsia-500 to-rose-500' },
            { label: 'Classes', value: classCount, bg: 'from-sky-500 to-cyan-500' },
            { label: 'Subjects', value: subjectCount, bg: 'from-emerald-500 to-teal-500' },
          ].map((stat) => (
            <div key={stat.label} className={`rounded-xl bg-gradient-to-br ${stat.bg} p-5 text-white flex flex-col justify-center items-center shadow-sm`}>
              <div className="text-3xl font-bold">{stat.value}</div>
              <div className="text-xs font-medium text-white/90 mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('teachers');
  const [loading, setLoading] = useState(true);

  const [teachers, setTeachers] = useState([]);
  const [approvedStudents, setApprovedStudents] = useState([]);
  const [pendingStudents, setPendingStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Filters
  const [teacherSearch, setTeacherSearch] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentStatus, setStudentStatus] = useState('');
  const [classSearch, setClassSearch] = useState('');
  const [subjectSearch, setSubjectSearch] = useState('');

  // Modals
  const [modalState, setModalState] = useState(null);
  const [editValues, setEditValues] = useState({});
  const [editNameError, setEditNameError] = useState('');
  const [reportModal, setReportModal] = useState(null);
  const [saving, setSaving] = useState(false);

  const now = new Date();
  const [reportMonth, setReportMonth] = useState(now.getMonth() + 1);
  const [reportYear, setReportYear] = useState(now.getFullYear());

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/admin/dashboard');
      setTeachers(res.data?.teachers || []);
      setApprovedStudents((res.data?.students || []).map((s) => ({ ...s, status: 'approved' })));
      setPendingStudents((res.data?.pendingStudents || []).map((s) => ({ ...s, status: 'pending' })));
      setClasses(res.data?.classes || []);
      setSubjects(res.data?.subjects || []);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to load admin dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const allStudents = useMemo(() => [...approvedStudents, ...pendingStudents], [approvedStudents, pendingStudents]);

  const filteredTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    return !q ? teachers : teachers.filter((t) => `${t.id} ${t.fullName} ${t.username} ${t.email}`.toLowerCase().includes(q));
  }, [teachers, teacherSearch]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return allStudents.filter((s) => {
      const matchText = !q || `${s.id} ${s.fullName} ${s.username} ${s.email}`.toLowerCase().includes(q);
      const matchStatus = !studentStatus || s.status === studentStatus;
      return matchText && matchStatus;
    });
  }, [allStudents, studentSearch, studentStatus]);

  const filteredClasses = useMemo(() => {
    const q = classSearch.trim().toLowerCase();
    return !q ? classes : classes.filter((c) => `${c.id} ${c.className} ${c.classCode} ${c.description || ''}`.toLowerCase().includes(q));
  }, [classes, classSearch]);

  const filteredSubjects = useMemo(() => {
    const q = subjectSearch.trim().toLowerCase();
    return !q ? subjects : subjects.filter((s) => `${s.id} ${s.subjectName} ${s.subjectCode} ${s.description || ''}`.toLowerCase().includes(q));
  }, [subjects, subjectSearch]);

  const openEdit = (entity, item) => {
    setEditValues({ ...item, description: item.description || '' });
    setEditNameError('');
    setModalState({ mode: 'edit', entity, item });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if ((modalState.entity === 'teacher' || modalState.entity === 'student') && !validateFullName(editValues.fullName)) {
      setEditNameError('Full name must be letters only, at least 2 words, max 50 characters (e.g. John Smith).');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.post(`/api/admin/update-${modalState.entity}`, editValues);
      setSuccessMsg(res.data?.message || `${modalState.entity} updated successfully.`);
      setModalState(null);
      fetchDashboard();
    } catch (err) {
      setErrorMsg(err.response?.data?.error || `Failed to update ${modalState.entity}.`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.post(`/api/admin/delete-${modalState.entity}`, { id: modalState.item.id });
      setSuccessMsg(res.data?.message || `${modalState.entity} deleted successfully.`);
      setModalState(null);
      fetchDashboard();
    } catch (err) {
      setErrorMsg(err.response?.data?.error || `Failed to delete ${modalState.entity}.`);
    } finally {
      setSaving(false);
    }
  };

  const handleSendReport = async (e, type) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const url = type === 'monthly' ? '/api/admin/send-monthly-report' : '/api/admin/send-overall-report';
      const payload = type === 'monthly' ? { month: Number(reportMonth), year: Number(reportYear) } : {};
      const res = await api.post(url, payload);
      setSuccessMsg(res.data?.message || 'Reports sent successfully!');
      setReportModal(null);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to send attendance reports.');
    } finally {
      setSaving(false);
    }
  };

  const navItems = [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Add Teacher', to: '/admin/add-teacher', icon: UserPlus },
    { label: 'Add Class', to: '/admin/add-class', icon: School },
  ];
  const accountItems = [{ label: 'Change Password', to: '/change-password', icon: Key }];

  const tabs = [
    { id: 'teachers', label: 'Teachers', count: teachers.length },
    { id: 'students', label: 'Students', count: allStudents.length },
    { id: 'classes', label: 'Classes', count: classes.length },
    { id: 'subjects', label: 'Subjects', count: subjects.length },
    { id: 'analytics', label: 'Analytics', count: null },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50">
      <Sidebar title="Admin Panel" navItems={navItems} accountItems={accountItems} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setMobileOpen(true)} className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100">
              <Menu className="w-6 h-6" />
            </button>
            <span className="font-bold text-slate-900">Admin Dashboard</span>
          </div>
          <button type="button" onClick={() => setReportModal('monthly')} className="text-xs font-semibold text-indigo-600">
            Reports
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Dashboard</h1>
              <p className="text-sm text-slate-500 mt-1">Manage teachers, students, classes, subjects, and attendance reports.</p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setReportModal('monthly')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-sm hover:from-indigo-700 hover:to-violet-700 transition"
              >
                <Calendar className="w-4 h-4" />
                <span>Monthly Report</span>
              </button>
              <button
                type="button"
                onClick={() => setReportModal('overall')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-indigo-200 bg-white text-indigo-700 text-sm font-semibold hover:bg-indigo-50 transition shadow-sm"
              >
                <BarChart3 className="w-4 h-4" />
                <span>Overall Report</span>
              </button>
            </div>
          </div>

          {/* Alerts */}
          {successMsg && (
            <div className="mb-5 flex items-start gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
              <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{successMsg}</div>
              <button type="button" onClick={() => setSuccessMsg('')} className="text-emerald-500 hover:text-emerald-700">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          {errorMsg && (
            <div className="mb-5 flex items-start gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{errorMsg}</div>
              <button type="button" onClick={() => setErrorMsg('')} className="text-rose-500 hover:text-rose-700">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Teachers', value: teachers.length },
              { label: 'Students', value: allStudents.length, sub: `${pendingStudents.length} pending` },
              { label: 'Classes', value: classes.length },
              { label: 'Subjects', value: subjects.length },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{kpi.label}</div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-2xl sm:text-3xl font-bold text-slate-900">{loading ? '—' : kpi.value}</span>
                  {kpi.sub && <span className="text-xs font-semibold px-2 py-0.5 rounded-full text-violet-600 bg-violet-50">{kpi.sub}</span>}
                </div>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="flex gap-1.5 overflow-x-auto pb-2 mb-5 border-b border-slate-200">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition ${
                  activeTab === tab.id ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== null && (
                  <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-700'}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Teachers Tab */}
          {activeTab === 'teachers' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={teacherSearch}
                    onChange={(e) => setTeacherSearch(e.target.value)}
                    placeholder="Search teachers by name, username, or email..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                {teacherSearch && (
                  <button type="button" onClick={() => setTeacherSearch('')} className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50">
                    Reset
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3.5">ID</th>
                      <th className="px-5 py-3.5">Name</th>
                      <th className="px-5 py-3.5">Username</th>
                      <th className="px-5 py-3.5">Email</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredTeachers.length === 0 ? (
                      <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-500">No teachers found.</td></tr>
                    ) : filteredTeachers.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-500">{t.id}</td>
                        <td className="px-5 py-3.5 font-semibold text-slate-900">{t.fullName}</td>
                        <td className="px-5 py-3.5 text-slate-600">{t.username}</td>
                        <td className="px-5 py-3.5 text-slate-600">{t.email}</td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1">
                          <button type="button" onClick={() => setModalState({ mode: 'view', entity: 'teacher', item: t })} className="p-2 rounded-lg text-sky-600 hover:bg-sky-50"><Eye className="w-4 h-4" /></button>
                          <button type="button" onClick={() => openEdit('teacher', t)} className="p-2 rounded-lg text-amber-600 hover:bg-amber-50"><Edit className="w-4 h-4" /></button>
                          <button type="button" onClick={() => setModalState({ mode: 'delete', entity: 'teacher', item: t })} className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Students Tab */}
          {activeTab === 'students' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search students by name, username, or email..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <select value={studentStatus} onChange={(e) => setStudentStatus(e.target.value)} className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm">
                  <option value="">All Status</option>
                  <option value="approved">Approved</option>
                  <option value="pending">Pending</option>
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3.5">ID</th>
                      <th className="px-5 py-3.5">Name</th>
                      <th className="px-5 py-3.5">Username</th>
                      <th className="px-5 py-3.5">Email</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredStudents.length === 0 ? (
                      <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-500">No students found.</td></tr>
                    ) : filteredStudents.map((s) => (
                      <tr key={`${s.status}-${s.id}`} className="hover:bg-slate-50/80 transition">
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-500">{s.id}</td>
                        <td className="px-5 py-3.5 font-semibold text-slate-900">{s.fullName}</td>
                        <td className="px-5 py-3.5 text-slate-600">{s.username}</td>
                        <td className="px-5 py-3.5 text-slate-600">{s.email}</td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${s.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                            {s.status === 'approved' ? 'Approved' : 'Pending'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1">
                          <button type="button" onClick={() => setModalState({ mode: 'view', entity: 'student', item: s })} className="p-2 rounded-lg text-sky-600 hover:bg-sky-50"><Eye className="w-4 h-4" /></button>
                          <button type="button" onClick={() => openEdit('student', s)} className="p-2 rounded-lg text-amber-600 hover:bg-amber-50"><Edit className="w-4 h-4" /></button>
                          <button type="button" onClick={() => setModalState({ mode: 'delete', entity: 'student', item: s })} className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Classes Tab */}
          {activeTab === 'classes' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100">
                <div className="relative max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={classSearch}
                    onChange={(e) => setClassSearch(e.target.value)}
                    placeholder="Search classes by name or code..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3.5">ID</th>
                      <th className="px-5 py-3.5">Class Name</th>
                      <th className="px-5 py-3.5">Class Code</th>
                      <th className="px-5 py-3.5">Description</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredClasses.length === 0 ? (
                      <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-500">No classes found.</td></tr>
                    ) : filteredClasses.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-500">{c.id}</td>
                        <td className="px-5 py-3.5 font-semibold text-slate-900">{c.className}</td>
                        <td className="px-5 py-3.5"><span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-mono text-xs font-semibold">{c.classCode}</span></td>
                        <td className="px-5 py-3.5 text-slate-600 max-w-xs truncate">{c.description || 'N/A'}</td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1">
                          <button type="button" onClick={() => setModalState({ mode: 'view', entity: 'class', item: c })} className="p-2 rounded-lg text-sky-600 hover:bg-sky-50"><Eye className="w-4 h-4" /></button>
                          <button type="button" onClick={() => openEdit('class', c)} className="p-2 rounded-lg text-amber-600 hover:bg-amber-50"><Edit className="w-4 h-4" /></button>
                          <button type="button" onClick={() => setModalState({ mode: 'delete', entity: 'class', item: c })} className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Subjects Tab */}
          {activeTab === 'subjects' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100">
                <div className="relative max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={subjectSearch}
                    onChange={(e) => setSubjectSearch(e.target.value)}
                    placeholder="Search subjects by name or code..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3.5">ID</th>
                      <th className="px-5 py-3.5">Subject Name</th>
                      <th className="px-5 py-3.5">Subject Code</th>
                      <th className="px-5 py-3.5">Description</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredSubjects.length === 0 ? (
                      <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-500">No subjects found.</td></tr>
                    ) : filteredSubjects.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-500">{s.id}</td>
                        <td className="px-5 py-3.5 font-semibold text-slate-900">{s.subjectName}</td>
                        <td className="px-5 py-3.5"><span className="px-2.5 py-0.5 rounded-md bg-violet-50 text-violet-700 font-mono text-xs font-semibold">{s.subjectCode}</span></td>
                        <td className="px-5 py-3.5 text-slate-600 max-w-xs truncate">{s.description || 'N/A'}</td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1">
                          <button type="button" onClick={() => setModalState({ mode: 'view', entity: 'subject', item: s })} className="p-2 rounded-lg text-sky-600 hover:bg-sky-50"><Eye className="w-4 h-4" /></button>
                          <button type="button" onClick={() => openEdit('subject', s)} className="p-2 rounded-lg text-amber-600 hover:bg-amber-50"><Edit className="w-4 h-4" /></button>
                          <button type="button" onClick={() => setModalState({ mode: 'delete', entity: 'subject', item: s })} className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Analytics Tab */}
          {activeTab === 'analytics' && (
            <AnalyticsPanel
              teacherCount={teachers.length}
              approvedCount={approvedStudents.length}
              pendingCount={pendingStudents.length}
              classCount={classes.length}
              subjectCount={subjects.length}
            />
          )}
        </main>
      </div>

      {/* VIEW MODAL */}
      <Modal open={modalState?.mode === 'view'} onClose={() => setModalState(null)} title={modalState ? `View ${modalState.entity}` : ''}>
        {modalState && (
          <div className="p-6 space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">ID</span><span className="font-mono">{modalState.item.id}</span></div>
            {modalState.entity === 'teacher' || modalState.entity === 'student' ? (
              <>
                <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Name</span><span className="font-semibold">{modalState.item.fullName}</span></div>
                <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Username</span><span>{modalState.item.username}</span></div>
                <div className="flex justify-between py-2"><span className="text-slate-500">Email</span><span>{modalState.item.email}</span></div>
              </>
            ) : (
              <>
                <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Name</span><span className="font-semibold">{modalState.item.className || modalState.item.subjectName}</span></div>
                <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Code</span><span className="font-mono">{modalState.item.classCode || modalState.item.subjectCode}</span></div>
                <div className="py-2"><span className="text-slate-500 block mb-1">Description</span><p>{modalState.item.description || 'N/A'}</p></div>
              </>
            )}
            <div className="pt-3 flex justify-end">
              <button type="button" onClick={() => setModalState(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold">Close</button>
            </div>
          </div>
        )}
      </Modal>

      {/* EDIT MODAL */}
      <Modal open={modalState?.mode === 'edit'} onClose={() => setModalState(null)} title={modalState ? `Edit ${modalState.entity}` : ''}>
        {modalState && (
          <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
            {modalState.entity === 'teacher' || modalState.entity === 'student' ? (
              <>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    maxLength={50}
                    required
                    value={editValues.fullName || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditValues((p) => ({ ...p, fullName: val }));
                      setEditNameError(val && !validateFullName(val) ? 'Full name must be letters only, at least 2 words, max 50 characters.' : '');
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                  {editNameError && <p className="mt-1 text-xs text-rose-600">{editNameError}</p>}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Username</label>
                  <input type="text" required value={editValues.username || ''} onChange={(e) => setEditValues((p) => ({ ...p, username: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Email</label>
                  <input type="email" required value={editValues.email || ''} onChange={(e) => setEditValues((p) => ({ ...p, email: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">{modalState.entity === 'class' ? 'Class Name' : 'Subject Name'}</label>
                  <input
                    type="text"
                    required
                    value={modalState.entity === 'class' ? editValues.className || '' : editValues.subjectName || ''}
                    onChange={(e) => setEditValues((p) => ({ ...p, [modalState.entity === 'class' ? 'className' : 'subjectName']: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">{modalState.entity === 'class' ? 'Class Code' : 'Subject Code'}</label>
                  <input
                    type="text"
                    required
                    value={modalState.entity === 'class' ? editValues.classCode || '' : editValues.subjectCode || ''}
                    onChange={(e) => setEditValues((p) => ({ ...p, [modalState.entity === 'class' ? 'classCode' : 'subjectCode']: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Description</label>
                  <textarea rows={3} value={editValues.description || ''} onChange={(e) => setEditValues((p) => ({ ...p, description: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
              </>
            )}
            <div className="pt-3 flex justify-end gap-2.5">
              <button type="button" onClick={() => setModalState(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">Cancel</button>
              <button type="submit" disabled={saving || Boolean(editNameError)} className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold disabled:opacity-50">
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* DELETE MODAL */}
      <Modal open={modalState?.mode === 'delete'} onClose={() => setModalState(null)} title={modalState ? `Delete ${modalState.entity}` : ''} variant="danger">
        {modalState && (
          <form onSubmit={handleDeleteSubmit} className="p-6 space-y-4">
            <p className="text-sm text-slate-700">
              Are you sure you want to delete <strong>{modalState.item.fullName || modalState.item.className || modalState.item.subjectName}</strong>?
            </p>
            <p className="text-xs text-rose-600 font-medium">This action cannot be undone.</p>
            <div className="pt-2 flex justify-end gap-2.5">
              <button type="button" onClick={() => setModalState(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">Cancel</button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold disabled:opacity-50">
                {saving ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* MONTHLY REPORT MODAL */}
      <Modal open={reportModal === 'monthly'} onClose={() => setReportModal(null)} title="Send Monthly Attendance Report">
        <form onSubmit={(e) => handleSendReport(e, 'monthly')} className="p-6 space-y-4">
          <p className="text-sm text-slate-600">An attendance summary email will be sent to all active students for the selected month.</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Month</label>
              <select value={reportMonth} onChange={(e) => setReportMonth(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm">
                {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Year</label>
              <input type="number" min={2020} max={2099} value={reportYear} onChange={(e) => setReportYear(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button type="button" onClick={() => setReportModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">
              <Send className="w-4 h-4" />
              <span>{saving ? 'Sending...' : 'Send Reports'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* OVERALL REPORT MODAL */}
      <Modal open={reportModal === 'overall'} onClose={() => setReportModal(null)} title="Send Overall Attendance Report">
        <form onSubmit={(e) => handleSendReport(e, 'overall')} className="p-6 space-y-4">
          <p className="text-sm text-slate-600">A complete attendance summary (all time, all subjects) will be sent to all active students and their parents.</p>
          <div className="pt-2 flex justify-end gap-2.5">
            <button type="button" onClick={() => setReportModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">
              <Send className="w-4 h-4" />
              <span>{saving ? 'Sending...' : 'Send Overall Reports'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}