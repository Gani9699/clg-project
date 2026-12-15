import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  CheckSquare,
  QrCode,
  CalendarCheck,
  Menu,
  ArrowLeft,
  MapPin,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Info,
  X,
} from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import api from '../../api/axios';

export default function MarkAttendance() {
  const [searchParams] = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);

  const [subjectCode, setSubjectCode] = useState(searchParams.get('code') || '');
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [locationAddress, setLocationAddress] = useState('');
  const [locationStatus, setLocationStatus] = useState('detecting'); // detecting | ready | warning
  const [locationText, setLocationText] = useState('Detecting your GPS location...');

  const [submitting, setSubmitting] = useState(false);
  const [serverSuccess, setServerSuccess] = useState('');
  const [serverError, setServerError] = useState('');

  const detectLocation = useCallback(() => {
    setLocationStatus('detecting');
    setLocationText('Detecting your GPS location...');

    if (!navigator.geolocation) {
      setLocationStatus('warning');
      setLocationText('Geolocation is not supported by your browser.');
      setLocationAddress('Location unavailable');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLatitude(lat);
        setLongitude(lng);

        const coordsLabel = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        setLocationStatus('ready');
        setLocationText(`Location verified (${coordsLabel})`);
        setLocationAddress(coordsLabel);

        // Optional reverse-geocode for human-readable address
        try {
          const geoRes = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
            { headers: { Accept: 'application/json' } }
          );
          if (geoRes.ok) {
            const geoData = await geoRes.json();
            if (geoData?.display_name) {
              const shortAddr = geoData.display_name.split(',').slice(0, 3).join(',');
              setLocationAddress(shortAddr);
              setLocationText(`Location verified: ${shortAddr}`);
            }
          }
        } catch {
          // Keep coordinate fallback
        }
      },
      (err) => {
        setLocationStatus('warning');
        setLocationText(`Location unavailable (${err.message}). Attendance will be submitted without GPS.`);
        setLocationAddress('Location unavailable');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  useEffect(() => {
    detectLocation();
  }, [detectLocation]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setServerSuccess('');

    if (!subjectCode.trim()) {
      setServerError('Please enter a valid subject code.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/api/student/mark-attendance', {
        subjectCode: subjectCode.trim(),
        latitude,
        longitude,
        locationAddress: locationAddress || 'Manual Code Entry',
      });
      setServerSuccess(res.data?.message || 'Attendance marked successfully!');
      setSubjectCode('');
    } catch (err) {
      setServerError(err.response?.data?.error || 'Failed to mark attendance. Verify the subject code.');
    } finally {
      setSubmitting(false);
    }
  };

  const navItems = [
    { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
    { label: 'Mark Attendance', to: '/student/mark-attendance', icon: CheckSquare },
    { label: 'Scan QR Code', to: '/student/mark-attendance-qr', icon: QrCode },
    { label: 'My Attendance', to: '/student/view-attendance', icon: CalendarCheck },
  ];

  const locationBadgeStyle = {
    detecting: 'bg-slate-100 text-slate-600 border-slate-200',
    ready: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
  }[locationStatus];

  return (
    <div className="min-h-screen flex bg-slate-50">
      <Sidebar title="Student Panel" navItems={navItems} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setMobileOpen(true)} className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100">
              <Menu className="w-6 h-6" />
            </button>
            <span className="font-bold text-slate-900">Student Panel</span>
          </div>
          <Link to="/student/dashboard" className="text-xs font-semibold text-indigo-600">
            Dashboard
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-3xl w-full mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Mark Attendance</h1>
              <p className="text-sm text-slate-500 mt-1">
                Enter the subject code provided by your teacher to record your attendance.
              </p>
            </div>
            <Link
              to="/student/dashboard"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm self-start sm:self-auto"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </Link>
          </div>

          {/* Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-6 py-5 text-white flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0">
                <CheckSquare className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold leading-tight">Subject Code Entry</h2>
                <p className="text-xs text-indigo-100 mt-0.5">GPS coordinates are attached automatically for verification</p>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {serverError && (
                <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
                  <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                  <div className="flex-1 font-medium">{serverError}</div>
                  <button type="button" onClick={() => setServerError('')} className="text-rose-400 hover:text-rose-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {serverSuccess && (
                <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                  <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <div className="flex-1 font-medium">{serverSuccess}</div>
                  <button type="button" onClick={() => setServerSuccess('')} className="text-emerald-400 hover:text-emerald-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Location Status Pill */}
              <div className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border text-xs sm:text-sm ${locationBadgeStyle}`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span className="truncate font-medium">{locationText}</span>
                </div>
                <button
                  type="button"
                  onClick={detectLocation}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white text-slate-700 text-xs font-semibold border border-slate-200/80 shrink-0 transition"
                >
                  <RefreshCw className={`w-3 h-3 ${locationStatus === 'detecting' ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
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
                    className="w-full px-4 py-3.5 rounded-xl border border-slate-200 bg-slate-50/50 text-base font-mono uppercase tracking-wider transition focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                  />
                  <p className="mt-1.5 text-xs text-slate-500">
                    Enter the exact subject code shared by your instructor.
                  </p>
                </div>

                <div className="flex items-start gap-3 p-4 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs sm:text-sm">
                  <Info className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
                  <div>
                    Prefer scanning a QR code?{' '}
                    <Link to="/student/mark-attendance-qr" className="font-semibold underline hover:text-sky-700">
                      Open QR Scanner
                    </Link>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
                  <Link
                    to="/student/dashboard"
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    Cancel
                  </Link>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-md shadow-indigo-600/25 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 transition"
                  >
                    <CheckSquare className="w-4 h-4" />
                    <span>{submitting ? 'Marking...' : 'Mark Attendance'}</span>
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