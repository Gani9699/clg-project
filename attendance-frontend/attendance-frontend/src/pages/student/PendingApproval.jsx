import { useNavigate } from 'react-router-dom';
import { Clock, Hourglass, Info, LogOut } from 'lucide-react';
import api from '../../api/axios';

export default function PendingApproval() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await api.post('/logout');
    } catch {
      // Redirect to login even if session already expired
    }
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/10">
        {/* Top Banner */}
        <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 px-6 py-8 text-center text-white">
          <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-inner">
            <Clock className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Account Pending</h1>
          <p className="text-sm text-amber-50 font-medium mt-1">Waiting for Approval</p>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-500">
            <Hourglass className="w-8 h-8 animate-pulse" />
          </div>

          <h2 className="text-lg font-bold text-slate-900">Your account is pending approval</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Your student account has been created successfully, but it is currently pending approval from a teacher.
            Please wait for a teacher to approve your account before you can access the full features.
          </p>

          {/* Info Box */}
          <div className="mt-6 text-left flex items-start gap-3 p-4 rounded-2xl bg-sky-50 border border-sky-200 text-sky-900 text-xs sm:text-sm">
            <Info className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-sky-950">What happens next?</div>
              <p className="mt-0.5 text-sky-800 leading-relaxed">
                A teacher will review your registration and approve your account. You will be able to mark attendance once approved.
              </p>
            </div>
          </div>

          {/* Logout Button */}
          <div className="mt-7">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-md shadow-indigo-600/25 hover:from-indigo-700 hover:to-violet-700 transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}