/**
 * App domain from environment (e.g. clone.moolaikal.com).
 * Set in .env as VITE_APP_DOMAIN (Vite exposes only VITE_* to client).
 */
export function getAppDomain() {
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_APP_DOMAIN) {
    return String(import.meta.env.VITE_APP_DOMAIN).trim();
  }
  return null;
}

/**
 * Whether the current origin is the main app domain (no tenant subdomain).
 */
export function isMainDomain() {
  if (typeof window === 'undefined') return true;
  const hostname = window.location.hostname || '';
  const domain = getAppDomain();
  if (domain) {
    return hostname === domain || hostname === 'www.' + domain;
  }
  const part = hostname.split('.')[0];
  return !part || part === 'www' || part === 'api' || isNaN(parseInt(part, 10));
}

/**
 * Build the full login URL for a tenant (subdomain).
 */
export function getTenantLoginUrl(subdomainNumber) {
  if (typeof window === 'undefined') return '';
  const protocol = window.location.protocol || 'https:';
  const domain = getAppDomain();
  const host = domain ? domain : window.location.host;
  return protocol + '//' + subdomainNumber + '.' + host + '/login';
}
