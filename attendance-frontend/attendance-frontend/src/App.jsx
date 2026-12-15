import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import VerifyOtp from './pages/auth/VerifyOtp';
import ForgotPassword from './pages/auth/ForgotPassword';
import ChangePassword from './pages/auth/ChangePassword';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AddClass from './pages/admin/AddClass';
import AddSubject from './pages/admin/AddSubject';
import AddTeacher from './pages/admin/AddTeacher';
import MasterAccess from './pages/admin/MasterAccess';

// Teacher Pages
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import TeacherAddSubject from './pages/teacher/TeacherAddSubject';
import SubjectQr from './pages/teacher/SubjectQr';
import TeacherViewAttendance from './pages/teacher/TeacherViewAttendance';

// Student Pages
import StudentDashboard from './pages/student/StudentDashboard';
import MarkAttendance from './pages/student/MarkAttendence.jsx';
import MarkAttendanceQr from './pages/student/MarkAttendenceQr.jsx';
import StudentViewAttendance from './pages/student/StudentViewAttendence.jsx';
import PendingApproval from './pages/student/PendingApproval.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Auth */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/change-password" element={<ChangePassword />} />

        {/* Admin */}
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/add-class" element={<AddClass />} />
        <Route path="/admin/add-subject" element={<AddSubject />} />
        <Route path="/admin/add-teacher" element={<AddTeacher />} />
        <Route path="/admin/master-access" element={<MasterAccess />} />

        {/* Teacher */}
        <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
        <Route path="/teacher/add-subject" element={<TeacherAddSubject />} />
        <Route path="/teacher/subjects/:id/qr" element={<SubjectQr />} />
        <Route path="/teacher/view-attendance/:id" element={<TeacherViewAttendance />} />

        {/* Student */}
        <Route path="/student/dashboard" element={<StudentDashboard />} />
        <Route path="/student/mark-attendance" element={<MarkAttendance />} />
        <Route path="/student/mark-attendance-qr" element={<MarkAttendanceQr />} />
        <Route path="/student/view-attendance" element={<StudentViewAttendance />} />
        <Route path="/student/pending" element={<PendingApproval />} />
      </Routes>
    </BrowserRouter>
  );
}