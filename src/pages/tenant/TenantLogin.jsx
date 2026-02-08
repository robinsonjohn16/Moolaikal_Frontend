import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';
import { getSubdomainNumberFromHost } from '@/lib/subdomain';
import { checkOrganization } from '@/services/tenantApi';
import { Building2, Loader2 } from 'lucide-react';

export default function TenantLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [orgIdRedirect, setOrgIdRedirect] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [subdomainCheck, setSubdomainCheck] = useState({ status: 'idle', orgName: null });
  const { loginTenant } = useAuth();
  const navigate = useNavigate();

  const subdomainNumber = getSubdomainNumberFromHost();
  const isOnSubdomain = subdomainNumber != null;

  // When on subdomain: validate it and redirect to 404 if not available
  useEffect(() => {
    if (!isOnSubdomain) {
      setSubdomainCheck({ status: 'none', orgName: null });
      return;
    }
    let cancelled = false;
    setSubdomainCheck({ status: 'loading', orgName: null });
    checkOrganization(subdomainNumber)
      .then((data) => {
        if (cancelled) return;
        if (data?.subdomainNumber != null) {
          setSubdomainCheck({ status: 'valid', orgName: data.name ?? null });
        } else {
          navigate('/404', { replace: true });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (err?.status === 404 || err?.status === 403 || err?.response?.errorCode === 'ORG_NOT_FOUND' || err?.response?.errorCode === 'ORG_SUSPENDED') {
          navigate('/404', { replace: true });
        } else {
          setSubdomainCheck({ status: 'error', orgName: null });
        }
      });
    return () => { cancelled = true; };
  }, [isOnSubdomain, subdomainNumber, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isOnSubdomain) {
      if (!email.trim() || !password) {
        setError('Please enter email and password.');
        return;
      }
      if (subdomainCheck.status !== 'valid') return;
      setLoading(true);
      try {
        await loginTenant(email.trim(), password, subdomainNumber);
        navigate('/dashboard', { replace: true });
      } catch (err) {
        setError(err?.message || 'Login failed.');
      } finally {
        setLoading(false);
      }
    } else {
      const num = orgIdRedirect.trim();
      if (!num) {
        setError('Enter your organization ID to continue.');
        return;
      }
      if (isNaN(Number(num)) || Number(num) < 1) {
        setError('Organization ID must be a positive number (e.g. 7000).');
        return;
      }
      const { protocol, host } = window.location;
      window.location.href = `${protocol}//${num}.${host}/login`;
    }
  };

  if (isOnSubdomain && subdomainCheck.status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin" />
          <p className="text-sm">Checking organization…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4 py-8">
      <Card className="w-full max-w-[380px] p-5 shadow-sm">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shrink-0">
            <Building2 className="text-white size-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-foreground leading-tight">Moolaikal</h1>
            <p className="text-xs text-muted-foreground">
              {isOnSubdomain ? (subdomainCheck.orgName ? `Sign in to ${subdomainCheck.orgName}` : 'Sign in to your organization') : 'Sign in to your organization'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-2.5 rounded-lg bg-destructive/10 text-destructive text-sm">
              {error}
            </div>
          )}

          {!isOnSubdomain && (
            <div className="space-y-1.5">
              <Label htmlFor="tenant-org">Organization ID</Label>
              <Input
                id="tenant-org"
                type="text"
                inputMode="numeric"
                placeholder="e.g. 7000"
                value={orgIdRedirect}
                onChange={(e) => setOrgIdRedirect(e.target.value)}
                className="h-9"
                autoComplete="off"
              />
              <p className="text-xs text-muted-foreground">We'll take you to your organization's login.</p>
            </div>
          )}

          {isOnSubdomain && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="tenant-email">Email</Label>
                <Input
                  id="tenant-email"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-9"
                  autoComplete="email"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tenant-password">Password</Label>
                <Input
                  id="tenant-password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-9"
                  autoComplete="current-password"
                />
              </div>
            </>
          )}

          <Button type="submit" className="w-full h-9" size="sm" disabled={loading || (isOnSubdomain && subdomainCheck.status !== 'valid')}>
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Signing in…
              </>
            ) : isOnSubdomain ? (
              'Sign in'
            ) : (
              'Continue'
            )}
          </Button>
        </form>

        <p className="mt-4 pt-3 border-t border-border text-center text-xs text-muted-foreground">
          Admin?{' '}
          <Link to="/admin/login" className="text-primary hover:underline font-medium">
            Sign in to Admin Portal
          </Link>
        </p>
      </Card>
    </div>
  );
}
