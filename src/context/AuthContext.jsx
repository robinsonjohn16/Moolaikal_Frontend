import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { setUnauthorizedHandler } from '@/lib/api';
import * as adminApi from '@/services/adminApi';
import * as tenantApi from '@/services/tenantApi';

const AUTH_KEY = 'v4_auth';

const AuthContext = createContext(null);

function getStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function setStoredAuth(data) {
  if (data) localStorage.setItem(AUTH_KEY, JSON.stringify(data));
  else localStorage.removeItem(AUTH_KEY);
}

function normalizeAdminAuth(apiData) {
  const { token, user: u } = apiData || {};
  if (!token || !u) return null;
  return {
    token,
    userType: 'admin',
    user: {
      id: u._id,
      _id: u._id,
      email: u.email,
      name: u.name,
      role: u.role ?? 'super_admin',
    },
    organization: null,
  };
}

function normalizeTenantAuth(apiData) {
  const { token, user: u } = apiData || {};
  if (!token || !u) return null;
  return {
    token,
    userType: 'tenant',
    user: {
      id: u._id,
      _id: u._id,
      email: u.email,
      name: u.name,
      role: u.role,
      designation: u.designation,
      organizationId: u.organizationId,
      departmentId: u.departmentId,
      organizationName: u.organizationName,
      subdomain: u.subdomain,
      subdomainNumber: u.subdomainNumber,
      organizationManageUser: !!u.organizationManageUser,
      auditEnabled: !!u.auditEnabled,
      canViewAudit: !!u.canViewAudit,
    },
    organization: u.organizationId ? {
      id: u.organizationId,
      _id: u.organizationId,
      name: u.organizationName ?? 'Organization',
      subdomain: u.subdomain,
      subdomainNumber: u.subdomainNumber,
    } : null,
  };
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => getStoredAuth());

  useEffect(() => {
    if (auth) setStoredAuth(auth);
    else setStoredAuth(null);
  }, [auth]);

  useEffect(() => {
    setUnauthorizedHandler(() => setAuth(null));
  }, []);

  const loginAdmin = useCallback(async (email, password) => {
    const data = await adminApi.loginSuperAdmin({ email, password });
    const normalized = normalizeAdminAuth(data);
    if (normalized) setAuth(normalized);
    return normalized;
  }, []);

  const loginTenant = useCallback(async (email, password, subdomainNumber) => {
    const num = subdomainNumber != null && subdomainNumber !== '' ? Number(subdomainNumber) : null;
    if (num == null || isNaN(num) || num < 1) {
      throw new Error('Organization ID (number) is required');
    }
    const data = await tenantApi.loginTenant({ email, password, subdomainNumber: num });
    const normalized = normalizeTenantAuth(data);
    if (normalized) setAuth(normalized);
    return normalized;
  }, []);

  const logout = useCallback(async () => {
    const prevToken = auth?.token;
    const prevType = auth?.userType;
    setAuth(null);
    if (prevToken) {
      try {
        if (prevType === 'admin') await adminApi.logout(prevToken);
        else if (prevType === 'tenant') await tenantApi.logout(prevToken);
      } catch {
        // ignore; auth already cleared
      }
    }
  }, [auth?.token, auth?.userType]);

  const value = {
    user: auth?.user ?? null,
    userType: auth?.userType ?? null,
    organization: auth?.organization ?? null,
    token: auth?.token ?? null,
    isAdmin: auth?.userType === 'admin',
    isTenant: auth?.userType === 'tenant',
    loginAdmin,
    loginTenant,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
