import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import { ProtectedRoute } from './routes/ProtectedRoute.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';
import VerifyOtp from './pages/auth/VerifyOtp.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Profile from './pages/Profile.jsx';
import Settings from './pages/Settings.jsx';
import SubmitRequest from './pages/requests/SubmitRequest.jsx';
import RequestList from './pages/requests/RequestList.jsx';
import RequestDetail from './pages/requests/RequestDetail.jsx';
import PermitWizard from './pages/permits/PermitWizard.jsx';
import PermitList from './pages/permits/PermitList.jsx';
import PermitDetail from './pages/permits/PermitDetail.jsx';
import AnnouncementList from './pages/announcements/AnnouncementList.jsx';
import AnnouncementManage from './pages/announcements/AnnouncementManage.jsx';
import EventList from './pages/events/EventList.jsx';
import EventManage from './pages/events/EventManage.jsx';
import StaffManage from './pages/admin/StaffManage.jsx';
import DepartmentManage from './pages/admin/DepartmentManage.jsx';
import UserManage from './pages/admin/UserManage.jsx';
import AuditLogView from './pages/admin/AuditLogView.jsx';
import Placeholder from './pages/Placeholder.jsx';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <ErrorBoundary>
            <Routes>
              <Route path="/welcome" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/verify-otp" element={<VerifyOtp />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<AppShell />}>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/requests" element={<RequestList />} />
                  <Route path="/requests/new" element={<SubmitRequest />} />
                  <Route path="/requests/:id" element={<RequestDetail />} />
                  <Route path="/permits" element={<PermitList />} />
                  <Route path="/permits/new" element={<PermitWizard />} />
                  <Route path="/permits/:id" element={<PermitDetail />} />
                  <Route path="/announcements" element={<AnnouncementList />} />
                  <Route path="/events" element={<EventList />} />
                </Route>
              </Route>

              <Route element={<ProtectedRoute roles={['staff', 'dept_admin', 'super_admin']} />}>
                <Route element={<AppShell />}>
                  <Route path="/staff/queue" element={<RequestList />} />
                  <Route path="/staff/permits" element={<PermitList />} />
                </Route>
              </Route>

              <Route element={<ProtectedRoute roles={['dept_admin', 'super_admin']} />}>
                <Route element={<AppShell />}>
                  <Route path="/admin/tickets" element={<RequestList />} />
                  <Route path="/admin/permits" element={<PermitList />} />
                  <Route path="/admin/announcements" element={<AnnouncementManage />} />
                  <Route path="/admin/events" element={<EventManage />} />
                  <Route path="/admin/staff" element={<StaffManage />} />
                </Route>
              </Route>

              <Route element={<ProtectedRoute roles={['super_admin']} />}>
                <Route element={<AppShell />}>
                  <Route path="/admin/departments" element={<DepartmentManage />} />
                  <Route path="/admin/users" element={<UserManage />} />
                  <Route path="/admin/audit" element={<AuditLogView />} />
                </Route>
              </Route>

              <Route path="*" element={<Placeholder title="Not Found" icon="error" message="That page does not exist." />} />
            </Routes>
          </ErrorBoundary>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
