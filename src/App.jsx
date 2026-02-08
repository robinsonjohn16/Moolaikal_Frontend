import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { RootSwitch } from './components/RootSwitch';
import { AdminLayout } from './components/AdminLayout';
import { AdminProtectedRoute, PublicRoute } from './components/ProtectedRoute';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import Organizations from './pages/admin/Organizations';
import OrganizationDetail from './pages/admin/OrganizationDetail';
import AdminAuditLog from './pages/admin/AdminAuditLog';
import TenantLogin from './pages/tenant/TenantLogin';
import Dashboard from './pages/Dashboard';
import Approvals from './pages/Approvals';
import UserManagement from './pages/people/UserManagement';
import OrgChart from './pages/people/OrgChart';
import ProfileHub from './pages/profiles/ProfileHub';
import ProfileForm from './pages/profiles/ProfileForm';
import RequestEdit from './pages/profiles/RequestEdit';
import EmployeeProfiles from './pages/profiles/EmployeeProfiles';
import FieldRequests from './pages/profiles/FieldRequests';
import Punch from './pages/attendance/Punch';
import MyAttendance from './pages/attendance/MyAttendance';
import AttendanceDashboard from './pages/attendance/AttendanceDashboard';
import AttendanceReview from './pages/attendance/AttendanceReview';
import LeaveApply from './pages/leave/LeaveApply';
import LeaveBalance from './pages/leave/LeaveBalance';
import PayrollGenerate from './pages/payroll/PayrollGenerate';
import MyPayslips from './pages/payroll/MyPayslips';
import SalaryStructure from './pages/payroll/SalaryStructure';
import PayrollRun from './pages/payroll/PayrollRun';
import LeaveTypes from './pages/leave/LeaveTypes';
import Payslips from './pages/payroll/Payslips';
import Shifts from './pages/operations/Shifts';
import ShiftsForm from './pages/operations/ShiftsForm';
import AuditLog from './pages/audit/AuditLog';
import FormBuilder from './pages/FormBuilder';
import Placeholder from './pages/Placeholder';
import NotFound from './pages/NotFound';

function App() {
  return (
    <Router>
      <Routes>
        {/* Public: login pages */}
        <Route path="/login" element={<PublicRoute><TenantLogin /></PublicRoute>} />
        <Route path="/admin/login" element={<PublicRoute><AdminLogin /></PublicRoute>} />

        <Route path="/404" element={<NotFound />} />

        {/* Admin portal (protected) */}
        <Route path="/admin" element={<AdminProtectedRoute><AdminLayout /></AdminProtectedRoute>}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="organizations" element={<Organizations />} />
          <Route path="organizations/:id" element={<OrganizationDetail />} />
          <Route path="audit" element={<AdminAuditLog />} />
        </Route>

        {/* "/" = landing (no redirect when logged in); "/dashboard" etc = tenant app */}
        <Route path="/" element={<RootSwitch />}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="people/users" element={<UserManagement />} />
          <Route path="people/org-chart" element={<OrgChart />} />
          <Route path="profiles/hub" element={<ProfileHub />} />
          <Route path="profiles/form" element={<ProfileForm />} />
          <Route path="profiles/unlock-requests" element={<Navigate to="/approvals" replace />} />
          <Route path="profiles/employee-profiles" element={<EmployeeProfiles />} />
          <Route path="profiles/request-edit" element={<RequestEdit />} />
          <Route path="profiles/field-requests" element={<FieldRequests />} />
          <Route path="attendance/punch" element={<Punch />} />
          <Route path="attendance/my-attendance" element={<MyAttendance />} />
          <Route path="attendance/dashboard" element={<AttendanceDashboard />} />
          <Route path="attendance/review" element={<AttendanceReview />} />
          <Route path="leave/apply" element={<LeaveApply />} />
          <Route path="leave/balance" element={<LeaveBalance />} />
          <Route path="leave/types" element={<LeaveTypes />} />
          <Route path="approvals" element={<Approvals />} />
          <Route path="payroll/payslips" element={<Payslips />} />
          <Route path="payroll/my-payslips" element={<MyPayslips />} />
          <Route path="payroll/generate" element={<PayrollGenerate />} />
          <Route path="payroll/salary-structure" element={<SalaryStructure />} />
          <Route path="payroll/run" element={<PayrollRun />} />
          <Route path="operations/shifts" element={<Shifts />} />
          <Route path="operations/shifts/new" element={<ShiftsForm />} />
          <Route path="operations/shifts/:id/edit" element={<ShiftsForm />} />
          <Route path="audit/log" element={<AuditLog />} />
          <Route path="audit/announcements" element={<Placeholder title="Announcements" />} />
          <Route path="form-builder" element={<FormBuilder />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}

export default App;
