import { useState, useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import {
  QrCode,
  ArrowLeft,
  RefreshCw,
  MapPin,
  Clock,
  Download,
  Share2,
  Info,
  AlertCircle,
} from 'lucide-react';
import api from '../../api/axios';

export default function SubjectQr() {
  const { id } = useParams();
  const qrWrapperRef = useRef(null);

  const [subject, setSubject] = useState(null);
  const [qrUrl, setQrUrl] = useState('');
  const [qrExpiresAt, setQrExpiresAt] = useState(null);

  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [locationStatus, setLocationStatus] = useState('detecting'); // detecting | ready | warning
  const [locationText, setLocationText] = useState('Detecting your location...');
  const [generateEnabled, setGenerateEnabled] = useState(false);

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchQrData = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/api/teacher/subjects/${id}/qr`);
      setSubject(res.data?.subject || null);
      setQrUrl(res.data?.qrUrl || '');
      setQrExpiresAt(res.data?.qrExpiresAt || null);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to load QR code details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQrData();
  }, [id]);

  // Auto-detect teacher's GPS location on mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLatitude(position.coords.latitude.toFixed(7));
          setLongitude(position.coords.longitude.toFixed(7));
          setLocationStatus('ready');
          setLocationText(
            `Location ready: ${position.coords.latitude.toFixed(5)}, ${position.coords.longitude.toFixed(5)}`
          );
          setGenerateEnabled(true);
        },
        (err) => {
          setLocationStatus('warning');
          setLocationText(`Location unavailable: ${err.message} — QR will be generated without location.`);
          setGenerateEnabled(true);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } else {
      setLocationStatus('warning');
      setLocationText('Geolocation not supported — QR generated without location.');
      setGenerateEnabled(true);
    }
  }, []);

  const handleGenerateQr = async () => {
    setGenerating(true);
    setErrorMsg('');
    try {
      const res = await api.post(`/api/teacher/subjects/${id}/generate-qr`, {
        teacherLatitude: latitude || null,
        teacherLongitude: longitude || null,
      });
      setQrUrl(res.data?.qrUrl || '');
      setQrExpiresAt(res.data?.qrExpiresAt || null);
      if (res.data?.subject) setSubject(res.data.subject);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to generate new QR code.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = () => {
    const canvasEl = qrWrapperRef.current?.querySelector('canvas');
    if (!canvasEl) {
      window.alert('QR image not ready yet. Please try again in a moment.');
      return;
    }
    const imageData = canvasEl.toDataURL('image/png');
    const link = document.createElement('a');
    const sanitizedCode = (subject?.subjectCode || 'CODE').replace(/[^a-z0-9_-]/gi, '_');
    link.href = imageData;
    link.download = `attendance-qr-${sanitizedCode}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleWhatsappShare = () => {
    if (!qrUrl) {
      window.alert('QR link not ready yet. Please try again.');
      return;
    }
    const name = subject?.subjectName || 'your subject';
    const code = subject?.subjectCode || 'CODE';
    const message = `Attendance QR for ${name} (${code}).\nOpen this link to mark your attendance: ${qrUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  };

  const statusPillStyle = {
    detecting: 'bg-slate-100 text-slate-600 border-slate-200',
    ready: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
  }[locationStatus];

  return (
    <div className="min-h-screen bg-slate-50 py-6 px-4 sm:py-10">
      <div className="max-w-4xl mx-auto">
        {/* Top Action Bar */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                <QrCode className="w-5 h-5" />
              </span>
              <span>QR Attendance</span>
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Generate and share this QR code with your students for quick attendance marking.
            </p>
            <div className={`mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium ${statusPillStyle}`}>
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>{locationText}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/teacher/dashboard"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </Link>

            <button
              type="button"
              disabled={!generateEnabled || generating}
              onClick={handleGenerateQr}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-md shadow-indigo-600/25 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              <RefreshCw className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
              <span>{generating ? 'Generating...' : 'Generate New QR'}</span>
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-6 flex items-start gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
            <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Main QR Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-6 py-7 sm:px-8 text-white">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-semibold uppercase tracking-wider text-indigo-50">
                  Subject Code: {subject?.subjectCode || (loading ? '...' : 'CODE')}
                </span>
                <h2 className="text-2xl font-bold mt-2.5 tracking-tight">
                  {subject?.subjectName || (loading ? 'Loading...' : 'Subject')}
                </h2>
                {subject?.description && (
                  <p className="text-sm text-indigo-100 mt-1">{subject.description}</p>
                )}
              </div>

              {qrExpiresAt && (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/20 backdrop-blur-sm text-sm font-medium text-white self-start md:self-auto">
                  <Clock className="w-4 h-4" />
                  <span>
                    Expires: <strong className="font-bold">{qrExpiresAt}</strong>
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              {/* Left: QR Canvas */}
              <div className="flex flex-col items-center">
                <div ref={qrWrapperRef} className="p-5 rounded-2xl bg-white border-2 border-indigo-100 shadow-inner">
                  {qrUrl ? (
                    <QRCodeCanvas
                      value={qrUrl}
                      size={220}
                      fgColor="#1e1b4b"
                      bgColor="#ffffff"
                      level="H"
                    />
                  ) : (
                    <div className="w-[220px] h-[220px] flex items-center justify-center text-xs text-slate-400">
                      {loading ? 'Loading QR...' : 'No active QR code yet.'}
                    </div>
                  )}
                </div>
                <p className="mt-3 text-xs text-slate-500 text-center">
                  Students can scan this code to mark attendance instantly.
                </p>
              </div>

              {/* Right: Share & Info */}
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-4">
                  <h3 className="text-base font-bold text-slate-900">Share QR Code</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-100 transition shadow-sm"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download QR</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleWhatsappShare}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition shadow-sm"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </button>
                  </div>

                  <div className="flex items-start gap-3 p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs leading-relaxed">
                    <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <span>
                      This QR code is valid for <strong>2 minutes</strong>. Regenerate a new code for the next session.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}