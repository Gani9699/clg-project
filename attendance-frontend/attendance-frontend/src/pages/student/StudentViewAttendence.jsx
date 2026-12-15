import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Clock,
  QrCode,
  CalendarCheck,
  Key,
  Menu,
  ArrowLeft,
  Search,
  Info,
  AlertCircle,
} from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import api from '../../api/axios';

export default function StudentViewAttendance() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    const fetchRecords = async () => {
      try {
        setLoading(true);
        const res = await api.get('/api/student/view-attendance');
        const list = res.data?.attendanceList || [];
        const subjectMap = res.data?.subjectMap || {};
        const teacherMap = res.data?.teacherMap || {};

        const normalized = list.map((record, idx) => {
          const subject = record.subjectId ? subjectMap[record.subjectId] : null;
          const teacher = subject?.teacherId ? teacherMap[subject.teacherId] : null;
          const dt = record.attendanceDate || '';

          return {
            index: idx + 1,
            subjectName: record.subjectName || subject?.subjectName || 'N/A',
            teacherName: record.teacherName || teacher?.fullName || 'N/A',
            date: dt.length >= 10 ? dt.substring(0, 10) : 'N/A',
            time: dt.length >= 16 ? dt.substring(11, 16) : 'N/A',
            status: record.status || 'N/A',
            location: record.locationAddress || 'N/A',
          };
        });

        setRecords(normalized);
      } catch (err) {
        setErrorMsg(err.response?.data?.error || 'Failed to load attendance history.');
      } finally {
        setLoading(false);
      }
    };
    fetchRecords();
  }, []);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      const matchText = !q || `${r.subjectName} ${r.teacherName} ${r.date} ${r.location}`.toLowerCase().includes(q);
      const matchStatus = !statusFilter || (r.status || '').toUpperCase() === statusFilter;
      return matchText && matchStatus;
    });
  }, [records, search, statusFilter]);

  const statusBadgeClass = (status) => {
    const s = (status || '').toUpperCase();
    if (s === 'PRESENT') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (s === 'ABSENT') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (s === 'LATE') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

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
            <span className="font-bold text-slate-900">View Attendance</span>
          </div>
          <Link to="/student/mark-attendance-qr" className="text-xs font-semibold text-indigo-600">
            Scan QR
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {errorMsg && (
            <div className="mb-5 flex items-start gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-6 py-6 sm:px-8 text-white">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0">
                    <CalendarCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight">My Attendance</h1>
                    <p className="text-xs sm:text-sm text-indigo-100 mt-0.5">
                      Review your attendance history and confirm marked sessions.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <Link
                    to="/student/dashboard"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </Link>
                  <Link
                    to="/student/mark-attendance-qr"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 text-sm font-semibold shadow-sm transition"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>Scan QR</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Filter Bar */}
            {records.length > 0 && (
              <div className="p-4 sm:px-6 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by subject, teacher, date, or location..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                  />
                </div>
                <div className="flex items-center gap-2.5">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">All Status</option>
                    <option value="PRESENT">Present</option>
                    <option value="ABSENT">Absent</option>
                    <option value="LATE">Late</option>
                  </select>
                  {(search || statusFilter) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setStatusFilter('');
                      }}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-600 hover:bg-slate-100 transition"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">#</th>
                    <th className="px-5 py-3.5">Subject</th>
                    <th className="px-5 py-3.5">Teacher</th>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Time</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Location</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                        Loading attendance records...
                      </td>
                    </tr>
                  ) : records.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-14 text-center text-slate-500">
                        <div className="flex flex-col items-center gap-2">
                          <Info className="w-10 h-10 text-slate-300" />
                          <p className="font-medium text-slate-600">
                            No attendance records available yet. Mark attendance to see it here.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-10 text-center text-slate-500">
                        No records match your current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((rec) => (
                      <tr key={rec.index} className="hover:bg-slate-50/80 transition">
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-500">{rec.index}</td>
                        <td className="px-5 py-3.5 font-semibold text-slate-900">{rec.subjectName}</td>
                        <td className="px-5 py-3.5 text-slate-700">{rec.teacherName}</td>
                        <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">{rec.date}</td>
                        <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">{rec.time}</td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusBadgeClass(rec.status)}`}>
                            {rec.status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-slate-600">{rec.location}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}