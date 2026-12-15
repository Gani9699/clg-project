import { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  QrCode,
  ClipboardList,
  Search,
  Clock,
  Info,
  AlertCircle,
} from 'lucide-react';
import Chart from 'chart.js/auto';
import api from '../../api/axios';

function SubjectAttendanceAnalytics({ records, presentCount, absentCount, lateCount }) {
  const statusRef = useRef(null);
  const studentRef = useRef(null);

  const perStudent = useMemo(() => {
    const map = {};
    records.forEach((r) => {
      if (r.studentName && r.studentName !== 'N/A') {
        map[r.studentName] = (map[r.studentName] || 0) + 1;
      }
    });
    const names = Object.keys(map);
    return {
      labels: names.length > 0 ? names : ['No Data'],
      counts: names.length > 0 ? Object.values(map) : [0],
    };
  }, [records]);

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
    if (studentRef.current) {
      charts.push(
        new Chart(studentRef.current, {
          type: 'bar',
          data: {
            labels: perStudent.labels,
            datasets: [
              {
                label: 'Attendance Records',
                data: perStudent.counts,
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
  }, [presentCount, absentCount, lateCount, perStudent]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800 mb-4">Attendance Status Distribution</h3>
          <div className="h-64">
            <canvas ref={statusRef} />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800 mb-4">Records per Student</h3>
          <div className="h-64">
            <canvas ref={studentRef} />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-800 mb-4">Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Records', value: records.length, bg: 'from-indigo-500 to-violet-600' },
            { label: 'Present', value: presentCount, bg: 'from-emerald-500 to-teal-500' },
            { label: 'Absent', value: absentCount, bg: 'from-rose-500 to-orange-500' },
            { label: 'Late', value: lateCount, bg: 'from-amber-500 to-orange-500' },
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

export default function TeacherViewAttendance() {
  const { id } = useParams();

  const [subject, setSubject] = useState(null);
  const [activeToken, setActiveToken] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [activeTab, setActiveTab] = useState('records');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/api/teacher/view-attendance/${id}`);
        setSubject(res.data?.subject || null);
        setActiveToken(res.data?.activeToken || null);

        const studentMap = res.data?.studentMap || {};
        const rawList = res.data?.attendanceList || [];
        const formatted = rawList.map((rec, idx) => {
          const dt = rec.attendanceDate || '';
          const tIdx = dt.indexOf('T');
          const time = tIdx >= 0 && dt.length >= tIdx + 6 ? dt.substring(tIdx + 1, tIdx + 6) : 'N/A';
          return {
            index: idx + 1,
            studentName: rec.studentName || studentMap[rec.studentId]?.fullName || 'N/A',
            date: dt || 'N/A',
            time,
            status: rec.status || 'N/A',
            location: rec.locationAddress || 'N/A',
          };
        });
        setRecords(formatted);
      } catch (err) {
        setErrorMsg(err.response?.data?.error || 'Failed to load subject attendance records.');
      } finally {
        setLoading(false);
      }
    };
    fetchAttendance();
  }, [id]);

  const presentCount = useMemo(() => records.filter((r) => r.status === 'PRESENT').length, [records]);
  const absentCount = useMemo(() => records.filter((r) => r.status === 'ABSENT').length, [records]);
  const lateCount = useMemo(() => records.filter((r) => r.status === 'LATE').length, [records]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      const matchText = !q || `${r.studentName} ${r.date} ${r.location}`.toLowerCase().includes(q);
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

  return (
    <div className="min-h-screen bg-slate-50 py-6 px-4 sm:py-10">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/teacher/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
          <Link
            to={`/teacher/subjects/${id}/qr`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-md shadow-indigo-600/25 hover:from-indigo-700 hover:to-violet-700 transition"
          >
            <QrCode className="w-4 h-4" />
            <span>Generate QR Code</span>
          </Link>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
            <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Subject Header Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 p-6 sm:p-8 text-white shadow-lg">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-semibold uppercase tracking-wider text-indigo-50">
                Subject Code: {subject?.subjectCode || (loading ? '...' : 'CODE')}
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold mt-2.5 tracking-tight">
                {subject?.subjectName || (loading ? 'Loading...' : 'Subject Name')}
              </h1>
              {subject?.description && <p className="text-sm text-indigo-100 mt-1">{subject.description}</p>}
            </div>

            {activeToken?.expiresAt && (
              <div className="inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 text-xs sm:text-sm self-start md:self-auto">
                <Clock className="w-5 h-5 shrink-0" />
                <div>
                  <div className="text-indigo-100">Active QR token valid until</div>
                  <div className="font-bold text-white">{activeToken.expiresAt}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 border-b border-slate-200 pb-2">
          {[
            { id: 'records', label: 'Attendance Records', count: records.length },
            { id: 'analytics', label: 'Analytics', count: null },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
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

        {/* RECORDS TAB */}
        {activeTab === 'records' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ClipboardList className="w-5 h-5 text-indigo-600" />
                <h2 className="text-base font-semibold text-slate-900">Attendance Records</h2>
              </div>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold self-start sm:self-auto">
                {records.length} Records
              </span>
            </div>

            {records.length > 0 && (
              <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by student name, date, or location..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                  />
                </div>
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
                    className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    Reset
                  </button>
                )}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">#</th>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Time</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Location</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                        Loading records...
                      </td>
                    </tr>
                  ) : records.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-14 text-center text-slate-500">
                        <div className="flex flex-col items-center gap-2">
                          <Info className="w-10 h-10 text-slate-300" />
                          <p className="font-medium text-slate-600">No attendance records found yet.</p>
                        </div>
                      </td>
                    </tr>
                  ) : filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                        No records match your current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((rec) => (
                      <tr key={rec.index} className="hover:bg-slate-50/80 transition">
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-500">{rec.index}</td>
                        <td className="px-5 py-3.5 font-semibold text-slate-900">{rec.studentName}</td>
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
        )}

        {/* ANALYTICS TAB */}
        {activeTab === 'analytics' && (
          <SubjectAttendanceAnalytics
            records={records}
            presentCount={presentCount}
            absentCount={absentCount}
            lateCount={lateCount}
          />
        )}
      </div>
    </div>
  );
}