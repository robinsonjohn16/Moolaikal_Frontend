/**
 * Tenant (organization user) API service.
 * All calls use the current token from storage; backend scopes by organization from token.
 * State (loading, data, error) is kept in components/hooks – not here.
 */

import { request } from '@/lib/api';

// —— Auth (no token for login) ——
export async function loginTenant({ email, password, subdomainNumber }) {
  const { data } = await request('POST', 'auth/tenant/login', {
    email,
    password,
    subdomainNumber: subdomainNumber == null ? undefined : Number(subdomainNumber),
  }, { skipAuth: true });
  return data;
}

export async function getMe() {
  const { data } = await request('GET', 'auth/me');
  return data;
}

/** Single dashboard API: stats, pendingActions, recentActivities */
export async function getDashboard() {
  const { data } = await request('GET', 'dashboard');
  return data;
}

export async function logout(token) {
  await request('POST', 'auth/logout', null, { token });
}

// —— Organization (public check by subdomain number) ——
export async function checkOrganization(subdomainNumber) {
  const num = subdomainNumber == null ? '' : String(subdomainNumber);
  const { data } = await request('GET', `organizations/check/${num}`, null, { skipAuth: true });
  return data;
}

// —— Public demo booking (landing page) ——
export async function createDemoBooking(body) {
  const { data } = await request('POST', 'demo-bookings', body, { skipAuth: true });
  return data;
}

// —— Tenant-scoped: backend uses req.organizationId from token ——
export async function getOrganization(id) {
  const { data } = await request('GET', `organizations/${id}`);
  return data;
}

export async function getOrganizationStats(id) {
  const { data } = await request('GET', `organizations/${id}/stats`);
  return data;
}

export async function getUsers(params = {}) {
  const q = new URLSearchParams();
  if (params.page != null) q.set('page', params.page);
  if (params.limit != null) q.set('limit', params.limit);
  if (params.role) q.set('role', params.role);
  if (params.search) q.set('search', params.search);
  if (params.isActive !== undefined) q.set('isActive', params.isActive);
  const { data } = await request('GET', `users?${q.toString()}`);
  return data;
}

export async function getHierarchyTree() {
  const { data } = await request('GET', 'users/hierarchy');
  return data;
}

export async function createUser(body) {
  const { data } = await request('POST', 'users', body);
  return data;
}

export async function getUser(id) {
  const { data } = await request('GET', `users/${id}`);
  return data;
}

export async function updateUser(id, body) {
  const { data } = await request('PUT', `users/${id}`, body);
  return data;
}

export async function deleteUser(id) {
  const { data } = await request('DELETE', `users/${id}`);
  return data;
}

export async function getTeamMembers(userId) {
  const { data } = await request('GET', `users/${userId}/team`);
  return data;
}

export async function getAuditLogs(params = {}) {
  const q = new URLSearchParams();
  if (params.page != null) q.set('page', params.page);
  if (params.limit != null) q.set('limit', params.limit);
  if (params.action) q.set('action', params.action);
  if (params.module) q.set('module', params.module);
  if (params.userId) q.set('userId', params.userId);
  if (params.startDate) q.set('startDate', params.startDate);
  if (params.endDate) q.set('endDate', params.endDate);
  const { data } = await request('GET', `audit?${q.toString()}`);
  return data;
}

export async function getAuditStats(params = {}) {
  const q = new URLSearchParams();
  if (params.days != null) q.set('days', params.days);
  const { data } = await request('GET', `audit/stats?${q.toString()}`);
  return data;
}

// —— Form categories (tenant-scoped by token) ——
export async function getFormCategories(params = {}) {
  const q = new URLSearchParams();
  if (params.status) q.set('status', params.status);
  const { data } = await request('GET', `form-categories?${q.toString()}`);
  return data;
}

export async function getFormCategory(id) {
  const { data } = await request('GET', `form-categories/${id}`);
  return data;
}

export async function createFormCategory(body) {
  const { data } = await request('POST', 'form-categories', body);
  return data;
}

export async function updateFormCategory(id, body) {
  const { data } = await request('PUT', `form-categories/${id}`, body);
  return data;
}

// —— Employee profile ——
export async function getProfile(userId = 'me') {
  const path = userId === 'me' ? 'employee-profiles/me' : `employee-profiles/${userId}`;
  const { data } = await request('GET', path);
  return data;
}

export async function updateProfileValues(values, userId = 'me') {
  const path = userId === 'me' ? 'employee-profiles/me/values' : `employee-profiles/${userId}/values`;
  const { data } = await request('PUT', path, { values });
  return data;
}

export async function lockProfileCategory(categoryName, userId = 'me') {
  const path = userId === 'me' ? 'employee-profiles/me/lock' : `employee-profiles/${userId}/lock`;
  const { data } = await request('POST', path, { categoryName });
  return data;
}

export async function unlockProfileCategory(categoryName, userId = 'me') {
  const path = userId === 'me' ? 'employee-profiles/me/unlock' : `employee-profiles/${userId}/unlock`;
  const { data } = await request('POST', path, { categoryName });
  return data;
}

// —— Field requests (HR/Manager create; list own or all for admin) ——
export async function getFieldRequests(params = {}) {
  const q = new URLSearchParams();
  if (params.status) q.set('status', params.status);
  const { data } = await request('GET', `field-requests?${q.toString()}`);
  return data;
}

export async function createFieldRequest(body) {
  const { data } = await request('POST', 'field-requests', body);
  return data;
}

export async function approveFieldRequest(id) {
  const { data } = await request('POST', `field-requests/${id}/approve`);
  return data;
}

export async function rejectFieldRequest(id, adminComment = '') {
  const { data } = await request('POST', `field-requests/${id}/reject`, { adminComment });
  return data;
}

// —— Unlock requests (employee edit requests for locked categories) ——
export async function getUnlockRequests(params = {}) {
  const q = new URLSearchParams();
  if (params.status) q.set('status', params.status);
  const { data } = await request('GET', `unlock-requests?${q.toString()}`);
  return data;
}

export async function createUnlockRequest(body) {
  const { data } = await request('POST', 'unlock-requests', body);
  return data;
}

export async function approveUnlockRequest(id) {
  const { data } = await request('POST', `unlock-requests/${id}/approve`);
  return data;
}

export async function rejectUnlockRequest(id, adminComment = '') {
  const { data } = await request('POST', `unlock-requests/${id}/reject`, { adminComment });
  return data;
}

// Get all employee profiles (HR/Manager only)
export async function getAllProfiles() {
  const { data } = await request('GET', 'employee-profiles');
  return data;
}

// —— Departments ——
export async function getDepartments(params = {}) {
  const q = new URLSearchParams();
  if (params.isActive !== undefined) q.set('isActive', params.isActive);
  if (params.organizationId) q.set('organizationId', params.organizationId);
  const { data } = await request('GET', `departments?${q.toString()}`);
  return data;
}

export async function getDepartment(id) {
  const { data } = await request('GET', `departments/${id}`);
  return data;
}

export async function createDepartment(body) {
  const { data } = await request('POST', 'departments', body);
  return data;
}

export async function updateDepartment(id, body) {
  const { data } = await request('PUT', `departments/${id}`, body);
  return data;
}

export async function deleteDepartment(id) {
  const { data } = await request('DELETE', `departments/${id}`);
  return data;
}

// —— Work Schedules ——
export async function getWorkSchedules(params = {}) {
  const q = new URLSearchParams();
  if (params.organizationId) q.set('organizationId', params.organizationId);
  if (params.appliesTo) q.set('appliesTo', params.appliesTo);
  if (params.targetId) q.set('targetId', params.targetId);
  if (params.page != null) q.set('page', params.page);
  if (params.limit != null) q.set('limit', params.limit);
  const { data } = await request('GET', `work-schedules?${q.toString()}`);
  return data;
}

export async function getWorkSchedule(id) {
  const { data } = await request('GET', `work-schedules/${id}`);
  return data;
}

/** Effective work schedule for current user on a date (tenant only). Resolves user > department > org. */
export async function getEffectiveWorkSchedule(date) {
  const q = date ? `?date=${date}` : '';
  const { data } = await request('GET', `work-schedules/effective${q}`);
  return data;
}

/** Effective schedule segments in range. NEVER assume one schedule per month; evaluate per day. */
export async function getEffectiveSchedulesInRange(startDate, endDate) {
  const q = new URLSearchParams({ startDate, endDate }).toString();
  const { data } = await request('GET', `work-schedules/range?${q}`);
  return data;
}

export async function createWorkSchedule(body) {
  const { data } = await request('POST', 'work-schedules', body);
  return data;
}

export async function updateWorkSchedule(id, body) {
  const { data } = await request('PUT', `work-schedules/${id}`, body);
  return data;
}

export async function deleteWorkSchedule(id) {
  const { data } = await request('DELETE', `work-schedules/${id}`);
  return data;
}

// —— Work Day Overrides ——
export async function getWorkDayOverrides(params = {}) {
  const q = new URLSearchParams();
  if (params.organizationId) q.set('organizationId', params.organizationId);
  if (params.date) q.set('date', params.date);
  if (params.startDate) q.set('startDate', params.startDate);
  if (params.endDate) q.set('endDate', params.endDate);
  if (params.appliesTo) q.set('appliesTo', params.appliesTo);
  if (params.targetId) q.set('targetId', params.targetId);
  if (params.page != null) q.set('page', params.page);
  if (params.limit != null) q.set('limit', params.limit);
  const { data } = await request('GET', `work-day-overrides?${q.toString()}`);
  return data;
}

export async function getWorkDayOverride(id) {
  const { data } = await request('GET', `work-day-overrides/${id}`);
  return data;
}

export async function createWorkDayOverride(body) {
  const { data } = await request('POST', 'work-day-overrides', body);
  return data;
}

export async function updateWorkDayOverride(id, body) {
  const { data } = await request('PUT', `work-day-overrides/${id}`, body);
  return data;
}

export async function deleteWorkDayOverride(id) {
  const { data } = await request('DELETE', `work-day-overrides/${id}`);
  return data;
}

// —— Holidays ——
export async function getHolidays(params = {}) {
  const q = new URLSearchParams();
  if (params.organizationId) q.set('organizationId', params.organizationId);
  if (params.year != null) q.set('year', params.year);
  if (params.appliesTo) q.set('appliesTo', params.appliesTo);
  if (params.targetId) q.set('targetId', params.targetId);
  if (params.page != null) q.set('page', params.page);
  if (params.limit != null) q.set('limit', params.limit);
  const { data } = await request('GET', `holidays?${q.toString()}`);
  return data;
}

export async function getHoliday(id) {
  const { data } = await request('GET', `holidays/${id}`);
  return data;
}

export async function createHoliday(body) {
  const { data } = await request('POST', 'holidays', body);
  return data;
}

export async function updateHoliday(id, body) {
  const { data } = await request('PUT', `holidays/${id}`, body);
  return data;
}

export async function deleteHoliday(id) {
  const { data } = await request('DELETE', `holidays/${id}`);
  return data;
}

// —— Leave Types (Admin/HR only create/update) ——
export async function getLeaveTypes(params = {}) {
  const q = new URLSearchParams();
  if (params.organizationId) q.set('organizationId', params.organizationId);
  if (params.isActive !== undefined) q.set('isActive', params.isActive);
  const { data } = await request('GET', `leave-types?${q.toString()}`);
  return data;
}

export async function getLeaveType(id) {
  const { data } = await request('GET', `leave-types/${id}`);
  return data;
}

export async function createLeaveType(body) {
  const { data } = await request('POST', 'leave-types', body);
  return data;
}

export async function updateLeaveType(id, body) {
  const { data } = await request('PUT', `leave-types/${id}`, body);
  return data;
}

// —— Leave Balances (Admin/HR allocate; list by userId/year) ——
export async function getLeaveBalances(params = {}) {
  const q = new URLSearchParams();
  if (params.userId) q.set('userId', params.userId);
  if (params.year != null) q.set('year', params.year);
  const { data } = await request('GET', `leave-balances?${q.toString()}`);
  return data;
}

export async function allocateLeave(body) {
  const { data } = await request('POST', 'leave-balances', body);
  return data;
}

// —— Leave Requests (Employee apply; Manager/HR approve/reject) ——
export async function getLeaveRequests(params = {}) {
  const q = new URLSearchParams();
  if (params.userId) q.set('userId', params.userId);
  if (params.status) q.set('status', params.status);
  if (params.year != null) q.set('year', params.year);
  const { data } = await request('GET', `leave-requests?${q.toString()}`);
  return data;
}

export async function getLeaveRequest(id) {
  const { data } = await request('GET', `leave-requests/${id}`);
  return data;
}

export async function applyLeave(body) {
  const { data } = await request('POST', 'leave-requests', body);
  return data;
}

export async function cancelLeaveRequest(id) {
  const { data } = await request('DELETE', `leave-requests/${id}`);
  return data;
}

export async function approveLeaveRequest(id, body = {}) {
  const { data } = await request('PATCH', `leave-requests/${id}/approve`, body);
  return data;
}

export async function rejectLeaveRequest(id, body = {}) {
  const { data } = await request('PATCH', `leave-requests/${id}/reject`, body);
  return data;
}

// —— Punch (append-only event store) ——
export async function punchIn(body = {}) {
  const { data } = await request('POST', 'punch/in', body);
  return data;
}

export async function punchOut(body = {}) {
  const { data } = await request('POST', 'punch/out', body);
  return data;
}

export async function getPunchStatus() {
  const { data } = await request('GET', 'punch/status');
  return data;
}

export async function getPunchPolicy() {
  const { data } = await request('GET', 'punch/policy');
  return data;
}

// —— Attendance (computed truth) ——
export async function getAttendance(params = {}) {
  const q = new URLSearchParams();
  if (params.userId) q.set('userId', params.userId);
  if (params.month != null) q.set('month', params.month);
  if (params.year != null) q.set('year', params.year);
  if (params.startDate) q.set('startDate', params.startDate);
  if (params.endDate) q.set('endDate', params.endDate);
  const { data } = await request('GET', `attendance?${q.toString()}`);
  return data;
}

/** Unified month view: days with status, working days, overrides, leave */
export async function getAttendanceMonthView(params = {}) {
  const q = new URLSearchParams();
  if (params.userId) q.set('userId', params.userId);
  if (params.month != null) q.set('month', params.month);
  if (params.year != null) q.set('year', params.year);
  const { data } = await request('GET', `attendance/month-view?${q.toString()}`);
  return data;
}

export async function getAttendanceByDate(date, params = {}) {
  const q = new URLSearchParams({ date });
  if (params.userId) q.set('userId', params.userId);
  const { data } = await request('GET', `attendance/date?${q.toString()}`);
  return data;
}

export async function getPunchesForDate(date, params = {}) {
  const q = new URLSearchParams({ date });
  if (params.userId) q.set('userId', params.userId);
  const { data } = await request('GET', `attendance/punches?${q.toString()}`);
  return data;
}

export async function getAttendanceStats(params = {}) {
  const q = new URLSearchParams();
  if (params.month != null) q.set('month', params.month);
  if (params.year != null) q.set('year', params.year);
  const { data } = await request('GET', `attendance/stats?${q.toString()}`);
  return data;
}

export async function preprocessAttendance(body) {
  const { data } = await request('POST', 'attendance/preprocess', body);
  return data;
}

// —— Attendance Regularization ——
export async function createRegularization(body) {
  const { data } = await request('POST', 'attendance/regularize', body);
  return data;
}

export async function getRegularizations(params = {}) {
  const q = new URLSearchParams();
  if (params.userId) q.set('userId', params.userId);
  if (params.date) q.set('date', params.date);
  if (params.status) q.set('status', params.status);
  if (params.month != null) q.set('month', params.month);
  if (params.year != null) q.set('year', params.year);
  const { data } = await request('GET', `attendance/regularize?${q.toString()}`);
  return data;
}

export async function approveRegularization(id, body = {}) {
  const { data } = await request('PATCH', `attendance/regularize/${id}/approve`, body);
  return data;
}

export async function rejectRegularization(id, body = {}) {
  const { data } = await request('PATCH', `attendance/regularize/${id}/reject`, body);
  return data;
}

// —— Attendance Locks ——
export async function checkAttendanceLock(params) {
  const q = new URLSearchParams();
  if (params.organizationId) q.set('organizationId', params.organizationId);
  if (params.year != null) q.set('year', params.year);
  if (params.month != null) q.set('month', params.month);
  const { data } = await request('GET', `attendance-locks/check?${q.toString()}`);
  return data;
}

export async function listAttendanceLocks(params = {}) {
  const q = new URLSearchParams();
  if (params.organizationId) q.set('organizationId', params.organizationId);
  if (params.year != null) q.set('year', params.year);
  const { data } = await request('GET', `attendance-locks?${q.toString()}`);
  return data;
}

export async function lockMonth(body) {
  const { data } = await request('POST', 'attendance-locks', body);
  return data;
}

export async function unlockMonth(paramsOrId) {
  if (typeof paramsOrId === 'string') {
    const { data } = await request('DELETE', `attendance-locks/${paramsOrId}`);
    return data;
  }
  const q = new URLSearchParams(paramsOrId).toString();
  const { data } = await request('DELETE', `attendance-locks?${q}`);
  return data;
}

// —— Payslips ——
export async function createPayslip(body) {
  const { data } = await request('POST', 'payslips', body);
  return data;
}

export async function bulkCreatePayslips(body) {
  const { data } = await request('POST', 'payslips/bulk-create', body);
  return data;
}

export async function getPayslips(params = {}) {
  const q = new URLSearchParams();
  if (params.userId) q.set('userId', params.userId);
  if (params.month != null) q.set('month', params.month);
  if (params.year != null) q.set('year', params.year);
  if (params.status) q.set('status', params.status);
  if (params.page != null) q.set('page', params.page);
  if (params.limit != null) q.set('limit', params.limit);
  const { data } = await request('GET', `payslips?${q.toString()}`);
  return data;
}

export async function getPayslip(id) {
  const { data } = await request('GET', `payslips/${id}`);
  return data;
}

export async function updatePayslip(id, body) {
  const { data } = await request('PATCH', `payslips/${id}`, body);
  return data;
}

export async function generatePayslip(id) {
  const { data } = await request('POST', `payslips/${id}/generate`);
  return data;
}

export async function addPayslipComment(id, comment) {
  const { data } = await request('PATCH', `payslips/${id}/comment`, { comment });
  return data;
}

// —— Basic salary (separate table, used by payroll) ——
export async function getBasicSalaries(params = {}) {
  const q = new URLSearchParams();
  if (params.userId) q.set('userId', params.userId);
  const { data } = await request('GET', `basic-salary?${q.toString()}`);
  return data;
}

export async function createBasicSalary(body) {
  const { data } = await request('POST', 'basic-salary', body);
  return data;
}

export async function updateBasicSalary(id, body) {
  const { data } = await request('PATCH', `basic-salary/${id}`, body);
  return data;
}

export async function deleteBasicSalary(id) {
  const { data } = await request('DELETE', `basic-salary/${id}`);
  return data;
}
