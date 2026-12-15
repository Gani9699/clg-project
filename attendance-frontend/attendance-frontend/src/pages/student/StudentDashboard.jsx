import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Clock,
  QrCode,
  Key,
  Menu,
  BookOpen,
  Calendar,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import Chart from 'chart.js/auto';
import Sidebar from '../../components/Sidebar';
import api from '../../api/axios';

function StudentAnalytics({ records, subjects, subjectMap, presentCount, absentCount, lateCount }) {
  const statusRef = useRef(null);
  const subjectRef = useRef(null);

  const perSubject = useMemo(() => {
    const map = {};
    subjects.forEach((s) => {
      map[s.subjectName] = 0;
    });
    records.forEach((r) => {
      const name = r.subjectName || subjectMap[r.subjectId]?.subjectName || 'Unknown';
      if ((r.status || '').toUpperCase() === 'PRESENT') {
        map[name] = (map[name] || 0) + 1;
      }
    });
    const labels = Object.keys(map);
    return {
      labels: labels.length > 0 ? labels : ['No Subjects'],
      counts: labels.length > 0 ? Object.values(map) : [0],
    };
  }, [records, subjects, subjectMap]);

  useEffect(() => {
    const charts = [];
    if (statusRef.current) {
      charts.push(
        new Chart(statusRef.current, {
          type: 'doughnut',
          data: {
            labels: ['Present', 'Absent', 'Late'],
            datasets: [
              {
                data: [presentCount, absentCount, lateCount],
                backgroundColor: ['#10b981', '#f43f5e', '#f59e0b'],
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
    if (subjectRef.current) {
      charts.push(
        new Chart(subjectRef.current, {
          type: 'bar',
          data: {
            labels: perSubject.labels,
            datasets: [
              {
                label: 'Classes Attended',
                data: perSubject.counts,
                backgroundColor: '#6366f1',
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
  }, [presentCount, absentCount, lateCount, perSubject]);

  const total = records.length;
  const percentage = total > 0 ? Math.round((presentCount / total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800 mb-4">Attendance Status Breakdown</h3>
          <div className="h-64">
            <canvas ref={statusRef} />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800 mb-4">Classes Attended by Subject</h3>
          <div className="h-64">
            <canvas ref={subjectRef} />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-800 mb-4">Attendance Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Sessions', value: total, bg: 'from-indigo-500 to-violet-600' },
            { label: 'Present', value: presentCount, bg: 'from-emerald-500 to-teal-500' },
            { label: 'Absent / Late', value: absentCount + lateCount, bg: 'from-amber-500 to-orange-500' },
            { label: 'Attendance Rate', value: `${percentage}%`, bg: 'from-sky-500 to-cyan-500' },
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

export default function StudentDashboard() {
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [student, setStudent] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [attendanceList, setAttendanceList] = useState([]);
  const [subjectMap, setSubjectMap] = useState({});
  const [teacherMap, setTeacherMap] = useState({});

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await api.get('/api/student/dashboard');
      const studentData = res.data?.student || null;
      if (studentData && studentData.approved === false) {
        navigate('/student/pending', { replace: true });
        return;
      }
      setStudent(studentData);
      setSubjects(res.data?.subjects || []);
      setAttendanceList(res.data?.attendanceList || []);
      setSubjectMap(res.data?.subjectMap || {});
      setTeacherMap(res.data?.teacherMap || {});
    } catch (err) {
      if (err.response?.status === 403) {
        navigate('/student/pending', { replace: true });
        return;
      }
      setErrorMsg(err.response?.data?.error || 'Failed to load student dashboard.');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const presentCount = useMemo(
    () => attendanceList.filter((r) => (r.status || '').toUpperCase() === 'PRESENT').length,
    [attendanceList]
  );
  const absentCount = useMemo(
    () => attendanceList.filter((r) => (r.status || '').toUpperCase() === 'ABSENT').length,
    [attendanceList]
  );
  const lateCount = useMemo(
    () => attendanceList.filter((r) => (r.status || '').toUpperCase() === 'LATE').length,
    [attendanceList]
  );

  const todayFormatted = useMemo(() => {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }, []);

  const navItems = [
    { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
    { label: 'View Attendance', to: '/student/view-attendance', icon: Clock },
    { label: 'Scan QR', to: '/student/mark-attendance-qr', icon: QrCode },
  ];
  const accountItems = [{ label: 'Change Password', to: '/change-password', icon: Key }];

  return (
    <div className="min-h-screen flex bg-slate-50">
      <Sidebar title="Student Panel" navItems={navItems} accountItems={accountItems} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setMobileOpen(true)} className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100">
              <Menu className="w-6 h-6" />
            </button>
            <span className="font-bold text-slate-900">Student Panel</span>
          </div>
          <Link to="/student/mark-attendance-qr" className="text-xs font-semibold text-indigo-600">
            Scan QR
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Student Dashboard</h1>
              <p className="text-sm text-slate-500 mt-1">
                Welcome back, <span className="font-semibold text-slate-700">{student?.fullName || 'Student'}</span>
              </p>
            </div>
            <div>
              <Link
                to="/student/mark-attendance-qr"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-sm hover:from-indigo-700 hover:to-violet-700 transition"
              >
                <QrCode className="w-4 h-4" />
                <span>Scan QR Attendance</span>
              </Link>
            </div>
          </div>

          {errorMsg && (
            <div className="mb-5 flex items-start gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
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
              {/* 3 Stat Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-6 text-white shadow-md shadow-indigo-600/20 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-indigo-100">AVAILABLE SUBJECTS</div>
                    <div className="text-3xl font-bold mt-1">{loading ? '—' : subjects.length}</div>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center">
                    <BookOpen className="w-6 h-6" />
                  </div>
                </div>

                <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-6 text-white shadow-md shadow-emerald-600/20 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-emerald-100">TOTAL ATTENDANCE</div>
                    <div className="text-3xl font-bold mt-1">{loading ? '—' : attendanceList.length}</div>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center">
                    <Clock className="w-6 h-6" />
                  </div>
                </div>

                <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 p-6 text-white shadow-md shadow-sky-600/20 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-sky-100">TODAY&apos;S DATE</div>
                    <div className="text-3xl font-bold mt-1">{todayFormatted}</div>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center">
                    <Calendar className="w-6 h-6" />
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
                <h2 className="text-sm font-semibold text-slate-800 mb-4">Quick Actions</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <Link
                    to="/student/mark-attendance-qr"
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-emerald-200 bg-emerald-50/60 text-emerald-700 text-sm font-semibold hover:bg-emerald-100/70 transition"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>Scan QR</span>
                  </Link>
                  <Link
                    to="/student/view-attendance"
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-indigo-200 bg-indigo-50/60 text-indigo-700 text-sm font-semibold hover:bg-indigo-100/70 transition"
                  >
                    <Clock className="w-4 h-4" />
                    <span>View Attendance</span>
                  </Link>
                  <button
                    type="button"
                    onClick={fetchDashboard}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/70 text-slate-700 text-sm font-semibold hover:bg-slate-100 transition"
                  >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              {/* Available Subjects */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900">Available Subjects</h2>
                  <span className="text-xs font-semibold text-slate-500">{subjects.length} subjects</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-6 py-3.5">SUBJECT NAME</th>
                        <th className="px-6 py-3.5">SUBJECT CODE</th>
                        <th className="px-6 py-3.5">TEACHER</th>
                        <th className="px-6 py-3.5">DESCRIPTION</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {subjects.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-10 text-center text-slate-500">
                            No subjects available yet.
                          </td>
                        </tr>
                      ) : (
                        subjects.map((sub) => {
                          const teacherName = sub.teacherName || teacherMap[sub.teacherId]?.fullName || 'N/A';
                          return (
                            <tr key={sub.id} className="hover:bg-slate-50/80 transition">
                              <td className="px-6 py-3.5 font-semibold text-slate-900">{sub.subjectName}</td>
                              <td className="px-6 py-3.5">
                                <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-mono text-xs font-semibold">
                                  {sub.subjectCode}
                                </span>
                              </td>
                              <td className="px-6 py-3.5 text-slate-700">{teacherName}</td>
                              <td className="px-6 py-3.5 text-slate-600">{sub.description || 'N/A'}</td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ANALYTICS TAB */}
          {activeTab === 'analytics' && (
            <StudentAnalytics
              records={attendanceList}
              subjects={subjects}
              subjectMap={subjectMap}
              presentCount={presentCount}
              absentCount={absentCount}
              lateCount={lateCount}
            />
          )}
        </main>
      </div>
    </div>
  );
}