import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import jsQR from 'jsqr';
import {
  LayoutDashboard,
  Clock,
  QrCode,
  Key,
  Menu,
  ArrowLeft,
  Camera,
  CameraOff,
  Upload,
  MapPin,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  X,
} from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import api from '../../api/axios';

const extractQrToken = (rawText) => {
  const trimmed = (rawText || '').trim();
  if (!trimmed) return '';
  try {
    const parsedUrl = new URL(trimmed);
    return parsedUrl.searchParams.get('token') || parsedUrl.searchParams.get('qrToken') || trimmed;
  } catch {
    const match = trimmed.match(/[?&](?:token|qrToken)=([^&]+)/i);
    return match ? decodeURIComponent(match[1]) : trimmed;
  }
};

export default function MarkAttendanceQr() {
  const [searchParams] = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);

  const scannerRef = useRef(null);
  const autoSubmittedRef = useRef(false);
  const processingScanRef = useRef(false);

  const [scanning, setScanning] = useState(false);
  const [manualToken, setManualToken] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');

  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [locationAddress, setLocationAddress] = useState('');
  const [locationReady, setLocationReady] = useState(false);
  const [locationStatus, setLocationStatus] = useState('detecting');
  const [locationText, setLocationText] = useState('Detecting your GPS location...');

  const [submitting, setSubmitting] = useState(false);
  const [serverSuccess, setServerSuccess] = useState('');
  const [serverError, setServerError] = useState('');

  const detectLocation = useCallback(() => {
    setLocationStatus('detecting');
    setLocationText('Detecting your GPS location...');

    if (!navigator.geolocation) {
      setLocationStatus('warning');
      setLocationText('Geolocation not supported by your browser.');
      setLocationAddress('Location unavailable');
      setLocationReady(true);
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
        setLocationReady(true);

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
        setLocationText(`Location unavailable (${err.message}). Proceeding without GPS.`);
        setLocationAddress('Location unavailable');
        setLocationReady(true);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  useEffect(() => {
    detectLocation();
  }, [detectLocation]);

  const stopCamera = useCallback(async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {
        // Ignore scanner stop race conditions
      }
      scannerRef.current = null;
    }
    setScanning(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const submitQrAttendance = useCallback(
    async (rawQrText) => {
      const token = extractQrToken(rawQrText);
      if (!token) {
        setServerError('Invalid QR code: no attendance token found.');
        return;
      }

      setSubmitting(true);
      setServerError('');
      setServerSuccess('');

      try {
        const res = await api.post('/api/student/mark-attendance-qr', {
          qrToken: token,
          token,
          latitude,
          longitude,
          locationAddress: locationAddress || 'QR Scan',
        });
        setServerSuccess(res.data?.message || 'Attendance marked successfully via QR code!');
        setManualToken('');
      } catch (err) {
        setServerError(err.response?.data?.error || 'Failed to mark attendance. The QR code may be invalid or expired.');
      } finally {
        setSubmitting(false);
        processingScanRef.current = false;
      }
    },
    [latitude, longitude, locationAddress]
  );

  useEffect(() => {
    const urlToken = searchParams.get('token') || searchParams.get('qrToken');
    if (urlToken && locationReady && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true;
      setManualToken(urlToken);
      submitQrAttendance(urlToken);
    }
  }, [searchParams, locationReady, submitQrAttendance]);

  const startCamera = async () => {
    setServerError('');
    setServerSuccess('');
    processingScanRef.current = false;

    try {
      await stopCamera();
      const html5QrCode = new Html5Qrcode('qr-reader-container');
      scannerRef.current = html5QrCode;
      setScanning(true);

      await html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        async (decodedText) => {
          if (processingScanRef.current) return;
          processingScanRef.current = true;
          await stopCamera();
          await submitQrAttendance(decodedText);
        },
        () => {}
      );
    } catch (err) {
      setScanning(false);
      setServerError(
        typeof err === 'string'
          ? err
          : err?.message || 'Unable to access camera. Check browser permissions or upload a QR image below.'
      );
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadedFileName(file.name);
    setServerError('');
    setServerSuccess('');

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, img.width, img.height);
        const imageData = ctx.getImageData(0, 0, img.width, img.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });

        if (code?.data) {
          submitQrAttendance(code.data);
        } else {
          setServerError('No readable QR code found in the selected image. Try a clearer screenshot.');
        }
      };
      img.onerror = () => setServerError('Failed to read the uploaded image file.');
      img.src = event.target?.result;
    };
    reader.readAsDataURL(file);
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualToken.trim()) {
      setServerError('Please paste a QR link or token.');
      return;
    }
    submitQrAttendance(manualToken);
  };

  const navItems = [
    { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
    { label: 'View Attendance', to: '/student/view-attendance', icon: Clock },
    { label: 'Scan QR', to: '/student/mark-attendance-qr', icon: QrCode },
  ];
  const accountItems = [{ label: 'Change Password', to: '/change-password', icon: Key }];

  const locationBadgeStyle = {
    detecting: 'bg-slate-100 text-slate-600 border-slate-200',
    ready: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
  }[locationStatus];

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
            <span className="font-bold text-slate-900">Scan QR</span>
          </div>
          <Link to="/student/dashboard" className="text-xs font-semibold text-indigo-600">
            Dashboard
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-4xl w-full mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Scan QR Attendance</h1>
              <p className="text-sm text-slate-500 mt-1">
                Scan your teacher&apos;s live QR code using your camera or upload a QR screenshot.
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

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-6 py-5 text-white flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0">
                <QrCode className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold leading-tight">QR Code Scanner</h2>
                <p className="text-xs text-indigo-100 mt-0.5">QR codes expire 2 minutes after generation</p>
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

              {/* Location Status */}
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

              {/* Camera Scanner Box */}
              <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-5 flex flex-col items-center">
                <div
                  id="qr-reader-container"
                  className={`w-full max-w-sm overflow-hidden rounded-xl bg-slate-900 ${scanning ? 'min-h-[260px]' : 'hidden'}`}
                />

                {!scanning && (
                  <div className="py-8 text-center space-y-3">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <Camera className="w-7 h-7" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">Camera Scanner Ready</p>
                      <p className="text-xs text-slate-500 mt-0.5">Point your camera at the QR code projected by your teacher</p>
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  {!scanning ? (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={startCamera}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-md shadow-indigo-600/25 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 transition"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Start Camera Scan</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 transition"
                    >
                      <CameraOff className="w-4 h-4" />
                      <span>Stop Camera</span>
                    </button>
                  )}

                  <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer transition shadow-sm">
                    <Upload className="w-4 h-4" />
                    <span>Upload QR Image</span>
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                </div>

                {uploadedFileName && (
                  <p className="mt-2.5 text-xs text-slate-500">
                    Selected file: <span className="font-medium text-slate-700">{uploadedFileName}</span>
                  </p>
                )}
              </div>

              {/* Manual Token / Link Fallback */}
              <form onSubmit={handleManualSubmit} className="pt-4 border-t border-slate-100 space-y-3">
                <label htmlFor="manualToken" className="block text-sm font-semibold text-slate-700">
                  Or Paste QR Attendance Link / Token
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="manualToken"
                    type="text"
                    value={manualToken}
                    onChange={(e) => setManualToken(e.target.value)}
                    placeholder="Paste shared QR URL or token..."
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                  />
                  <button
                    type="submit"
                    disabled={submitting || !manualToken.trim()}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition whitespace-nowrap"
                  >
                    {submitting ? 'Submitting...' : 'Submit Token'}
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