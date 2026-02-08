import { getAppDomain } from './domain.js';

/**
 * Get tenant subdomain number from current hostname.
 * Uses VITE_APP_DOMAIN when set: only numeric subdomains of that domain are tenant (e.g. 7000.clone.moolaikal.com).
 * Otherwise: 7000.localhost -> 7000, 7000.example.com -> 7000, main domain -> null.
 * @returns {number | null} subdomain number or null if not on a tenant subdomain
 */
export function getSubdomainNumberFromHost() {
  if (typeof window === 'undefined') return null;
  const hostname = window.location.hostname || '';
  const domain = getAppDomain();
  const part = hostname.split('.')[0];
  if (!part || part === 'www' || part === 'api') return null;
  const num = parseInt(part, 10);
  if (isNaN(num) || num < 1) return null;
  if (domain && hostname !== part + '.' + domain) return null;
  return num;
}

/**
 * Check if current origin looks like a tenant subdomain (numeric first segment).
 * @returns {boolean}
 */
export function isTenantSubdomain() {
  return getSubdomainNumberFromHost() != null;
}
