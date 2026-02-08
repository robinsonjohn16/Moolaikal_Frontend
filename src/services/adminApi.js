/**
 * Admin (Super Admin) API service.
 * All calls use the current token from storage unless skipAuth is set.
 * State (loading, data, error) is kept in components/hooks – not here.
 */

import { request } from '@/lib/api';

// —— Auth (no token) ——
export async function loginSuperAdmin({ email, password }) {
  const { data } = await request('POST', 'auth/super-admin/login', { email, password }, { skipAuth: true });
  return data;
}

export async function logout(token) {
  await request('POST', 'auth/logout', null, { token });
}

// —— Organizations (Super Admin) ——
export async function getOrganizations(params = {}) {
  const q = new URLSearchParams();
  if (params.page != null) q.set('page', params.page);
  if (params.limit != null) q.set('limit', params.limit);
  if (params.status) q.set('status', params.status);
  if (params.search) q.set('search', params.search);
  const { data } = await request('GET', `organizations?${q.toString()}`);
  return data;
}

export async function createOrganization(body) {
  const { data } = await request('POST', 'organizations', body);
  return data;
}

export async function getOrganization(id) {
  const { data } = await request('GET', `organizations/${id}`);
  return data;
}

export async function getOrganizationStats(id) {
  const { data } = await request('GET', `organizations/${id}/stats`);
  return data;
}

export async function updateOrganization(id, body) {
  const { data } = await request('PUT', `organizations/${id}`, body);
  return data;
}

// —— Demo bookings (Super Admin) ——
export async function getDemoBookings(params = {}) {
  const q = new URLSearchParams();
  if (params.page != null) q.set('page', params.page);
  if (params.limit != null) q.set('limit', params.limit);
  const { data } = await request('GET', `demo-bookings?${q.toString()}`);
  return data;
}

// —— Users (Super Admin passes organizationId in query) ——
export async function getUsers(params = {}) {
  const q = new URLSearchParams();
  if (params.organizationId) q.set('organizationId', params.organizationId);
  if (params.page != null) q.set('page', params.page);
  if (params.limit != null) q.set('limit', params.limit);
  if (params.role) q.set('role', params.role);
  if (params.search) q.set('search', params.search);
  if (params.isActive !== undefined) q.set('isActive', params.isActive);
  const { data } = await request('GET', `users?${q.toString()}`);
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

// —— Departments (Super Admin passes organizationId) ——
export async function getDepartments(params = {}) {
  const q = new URLSearchParams();
  if (params.organizationId) q.set('organizationId', params.organizationId);
  if (params.isActive !== undefined) q.set('isActive', params.isActive);
  const { data } = await request('GET', `departments?${q.toString()}`);
  return data;
}

// —— Audit (Super Admin can filter by organizationId) ——
export async function getAuditLogs(params = {}) {
  const q = new URLSearchParams();
  if (params.organizationId) q.set('organizationId', params.organizationId);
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
  if (params.organizationId) q.set('organizationId', params.organizationId);
  if (params.days != null) q.set('days', params.days);
  const { data } = await request('GET', `audit/stats?${q.toString()}`);
  return data;
}

// —— Form categories (per organization) ——
export async function getFormCategories(params = {}) {
  const q = new URLSearchParams();
  if (params.organizationId) q.set('organizationId', params.organizationId);
  if (params.status) q.set('status', params.status);
  const { data } = await request('GET', `form-categories?${q.toString()}`);
  return data;
}

export async function createFormCategory(body) {
  const { data } = await request('POST', 'form-categories', body);
  return data;
}

export async function getFormCategory(id) {
  const { data } = await request('GET', `form-categories/${id}`);
  return data;
}

export async function updateFormCategory(id, body) {
  const { data } = await request('PUT', `form-categories/${id}`, body);
  return data;
}

export async function deleteFormCategory(id) {
  const { data } = await request('DELETE', `form-categories/${id}`);
  return data;
}

// —— Field requests (per organization) ——
export async function getFieldRequests(params = {}) {
  const q = new URLSearchParams();
  if (params.organizationId) q.set('organizationId', params.organizationId);
  if (params.status) q.set('status', params.status);
  const { data } = await request('GET', `field-requests?${q.toString()}`);
  return data;
}

export async function approveFieldRequest(id) {
  const { data } = await request('POST', `field-requests/${id}/approve`);
  return data;
}

export async function rejectFieldRequest(id, body = {}) {
  const { data } = await request('POST', `field-requests/${id}/reject`, body);
  return data;
}
