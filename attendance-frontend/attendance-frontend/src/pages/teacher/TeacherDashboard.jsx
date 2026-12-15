import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  Key,
  Menu,
  Clock,
  UserCheck,
  Eye,
  QrCode,
  Check,
  CheckCircle,
  AlertCircle,
  X,
} from 'lucide-react';
import Chart from 'chart.js/auto';
import Sidebar from '../../components/Sidebar';
import api from '../../api/axios';

function TeacherAnalytics({ subjectCount, approvedCount, pendingCount }) {
  const statusRef = useRef(null);
  const overviewRef = useRef(null);

  useEffect(() => {
    const charts = [];
    if (statusRef.current) {
      charts.push(
        new Chart(statusRef.current, {
          type: 'doughnut',
          data: {
            labels: ['Approved Students', 'Pending Students'],
            datasets: [
              {
                data: [approvedCount, pendingCount],
                backgroundColor: ['#10b981', '#f59e0b'],
                borderWidth: 0,
                hoverOffset: 8,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom' } },
            cutout: '62%',
          },
        })
      );
    }
    if (overviewRef.current) {
      charts.push(
        new Chart(overviewRef.current, {
          type: 'bar',
          data: {
            labels: ['Subjects', 'Approved Students', 'Pending Students'],
            datasets: [
              {
                label: 'Count',
                data: [subjectCount, approvedCount, pendingCount],
                backgroundColor: ['#6366f1', '#10b981', '#f59e0b'],
                borderRadius: 8,
                borderSkipped: false,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: 'rgba(15,23,42,0.06)' } },
              x: { grid: { display: false } },
            },
          },
        })
      );
    }
    return () => charts.forEach((c) => c.destroy());
  }, [subjectCount, approvedCount, pendingCount]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800 mb-4">Student Approval Status</h3>
          <div className="h-64">
            <canvas ref={statusRef} />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800 mb-4">Teaching Overview</h3>
          <div className="h-64">
            <canvas ref={overviewRef} />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-800 mb-4">Quick Summary</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'My Subjects', value: subjectCount, bg: 'from-indigo-500 to-violet-600' },
            { label: 'Approved Students', value: approvedCount, bg: 'from-emerald-500 to-teal-500' },
            { label: 'Pending Approvals', value: pendingCount, bg: 'from-amber-500 to-orange-500' },
          ].map((stat) => (
            <div key={stat.label} className={`rounded-xl bg-gradient-to-br ${stat.bg} p-5 text-white text-center shadow-sm`}>
              <div className="text-3xl font-bold">{stat.value}</div>
              <div className="text-xs font-medium text-white/90 mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function TeacherDashboard() {
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [teacherName, setTeacherName] = useState('Teacher');
  const [subjects, setSubjects] = useState([]);
  const [pendingStudents, setPendingStudents] = useState([]);
  const [approvedCount, setApprovedCount] = useState(0);

  const [approvingId, setApprovingId] = useState(null);
  const [generatingQrId, setGeneratingQrId] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/teacher/dashboard');
      setTeacherName(res.data?.teacher?.fullName || 'Teacher');
      setSubjects(res.data?.subjects || []);
      setPendingStudents(res.data?.pendingStudents || []);
      setApprovedCount(res.data?.approvedStudents?.length ?? res.data?.approvedCount ?? 0);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to load teacher dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleGenerateQr = async (subjectId) => {
    setGeneratingQrId(subjectId);
    setErrorMsg('');
    try {
      await api.post(`/api/teacher/subjects/${subjectId}/generate-qr`);
      navigate(`/teacher/subjects/${subjectId}/qr`);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to generate QR code.');
    } finally {
      setGeneratingQrId(null);
    }
  };

  const handleApproveStudent = async (studentId) => {
    setApprovingId(studentId);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.post(`/api/teacher/approve-student/${studentId}`);
      setSuccessMsg(res.data?.message || 'Student approved successfully.');
      fetchDashboard();
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to approve student.');
    } finally {
      setApprovingId(null);
    }
  };

  const navItems = [
    { label: 'Dashboard', to: '/teacher/dashboard', icon: LayoutDashboard },
    { label: 'Add Subject', to: '/teacher/add-subject', icon: BookOpen },
  ];
  const accountItems = [{ label: 'Change Password', to: '/change-password', icon: Key }];

  return (
    <div className="min-h-screen flex bg-slate-50">
      <Sidebar title="Teacher Panel" navItems={navItems} accountItems={accountItems} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setMobileOpen(true)} className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100">
              <Menu className="w-6 h-6" />
            </button>
            <span className="font-bold text-slate-900">Teacher Panel</span>
          </div>
          <Link to="/teacher/add-subject" className="text-xs font-semibold text-indigo-600">
            + Add Subject
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Teacher Dashboard</h1>
              <p className="text-sm text-slate-500 mt-1">
                Welcome back, <span className="font-semibold text-slate-700">{teacherName}</span>
              </p>
            </div>
            <Link
              to="/teacher/add-subject"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-sm hover:from-indigo-700 hover:to-violet-700 transition self-start sm:self-auto"
            >
              <BookOpen className="w-4 h-4" />
              <span>Add Subject</span>
            </Link>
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

          {/* Tabs */}
          <div className="flex gap-1.5 border-b border-slate-200 pb-2 mb-6">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'analytics', label: 'Analytics' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                  activeTab === tab.id ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Stat Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-6 text-white shadow-md shadow-indigo-600/20 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-indigo-100">My Subjects</div>
                    <div className="text-3xl font-bold mt-1">{loading ? '—' : subjects.length}</div>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center">
                    <BookOpen className="w-6 h-6" />
                  </div>
                </div>

                <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-6 text-white shadow-md shadow-amber-500/20 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-amber-100">Pending Students</div>
                    <div className="text-3xl font-bold mt-1">{loading ? '—' : pendingStudents.length}</div>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center">
                    <Clock className="w-6 h-6" />
                  </div>
                </div>

                <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-6 text-white shadow-md shadow-emerald-600/20 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-emerald-100">Approved Students</div>
                    <div className="text-3xl font-bold mt-1">{loading ? '—' : approvedCount}</div>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center">
                    <UserCheck className="w-6 h-6" />
                  </div>
                </div>
              </div>

              {/* My Subjects */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900">My Subjects</h2>
                  <span className="text-xs font-semibold text-slate-500">{subjects.length} subjects</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-6 py-3.5">Subject Name</th>
                        <th className="px-6 py-3.5">Subject Code</th>
                        <th className="px-6 py-3.5">Description</th>
                        <th className="px-6 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {subjects.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-10 text-center text-slate-500">
                            No subjects found. Please add a subject first.
                          </td>
                        </tr>
                      ) : (
                        subjects.map((subject) => (
                          <tr key={subject.id} className="hover:bg-slate-50/80 transition">
                            <td className="px-6 py-3.5 font-semibold text-slate-900">{subject.subjectName}</td>
                            <td className="px-6 py-3.5">
                              <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-mono text-xs font-semibold">
                                {subject.subjectCode}
                              </span>
                            </td>
                            <td className="px-6 py-3.5 text-slate-600 max-w-xs truncate">{subject.description || 'N/A'}</td>
                            <td className="px-6 py-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <Link
                                  to={`/teacher/view-attendance/${subject.id}`}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>View Attendance</span>
                                </Link>
                                <button
                                  type="button"
                                  disabled={generatingQrId === subject.id}
                                  onClick={() => handleGenerateQr(subject.id)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 disabled:opacity-50 transition"
                                >
                                  <QrCode className="w-3.5 h-3.5" />
                                  <span>{generatingQrId === subject.id ? 'Generating...' : 'Generate QR'}</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Pending Student Approvals */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900">Pending Student Approvals</h2>
                  {pendingStudents.length > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold">
                      {pendingStudents.length} waiting
                    </span>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-6 py-3.5">Name</th>
                        <th className="px-6 py-3.5">Username</th>
                        <th className="px-6 py-3.5">Email</th>
                        <th className="px-6 py-3.5">Registration Date</th>
                        <th className="px-6 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {pendingStudents.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                            No pending student approvals.
                          </td>
                        </tr>
                      ) : (
                        pendingStudents.map((student) => (
                          <tr key={student.id} className="hover:bg-slate-50/80 transition">
                            <td className="px-6 py-3.5 font-semibold text-slate-900">{student.fullName || 'N/A'}</td>
                            <td className="px-6 py-3.5 text-slate-600">{student.username || 'N/A'}</td>
                            <td className="px-6 py-3.5 text-slate-600">{student.email || 'N/A'}</td>
                            <td className="px-6 py-3.5 text-slate-500 whitespace-nowrap">{student.createdAt || 'N/A'}</td>
                            <td className="px-6 py-3.5 text-right whitespace-nowrap">
                              <button
                                type="button"
                                disabled={approvingId === student.id}
                                onClick={() => handleApproveStudent(student.id)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 shadow-sm transition"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>{approvingId === student.id ? 'Approving...' : 'Approve'}</span>
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ANALYTICS TAB */}
          {activeTab === 'analytics' && (
            <TeacherAnalytics
              subjectCount={subjects.length}
              approvedCount={approvedCount}
              pendingCount={pendingStudents.length}
            />
          )}
        </main>
      </div>
    </div>
  );
}