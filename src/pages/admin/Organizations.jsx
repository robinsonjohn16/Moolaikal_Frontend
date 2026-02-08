import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { useAuth } from '@/context/AuthContext';
import * as adminApi from '@/services/adminApi';
import { Plus, Building2, Search } from 'lucide-react';

export default function Organizations() {
  const { token } = useAuth();
  const [organizations, setOrganizations] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createSubdomain, setCreateSubdomain] = useState('');
  const [createAdminEmail, setCreateAdminEmail] = useState('');
  const [createAdminPassword, setCreateAdminPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    adminApi
      .getOrganizations({
        page: pagination.page,
        limit: pagination.limit,
        search: search.trim() || undefined,
      })
      .then((data) => {
        if (cancelled) return;
        setOrganizations(data?.organizations ?? []);
        setPagination((prev) => ({
          ...prev,
          ...data?.pagination,
          total: data?.pagination?.total ?? 0,
          pages: data?.pagination?.pages ?? 0,
        }));
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.message || 'Failed to load organizations.');
          setOrganizations([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [token, pagination.page, pagination.limit, search]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!createName.trim() || !createSubdomain.trim()) {
      setError('Name and subdomain are required.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        name: createName.trim(),
        subdomain: createSubdomain.trim().toLowerCase().replace(/\s+/g, '-'),
      };
      if (createAdminEmail.trim() && createAdminPassword) {
        payload.adminEmail = createAdminEmail.trim();
        payload.adminPassword = createAdminPassword;
      }
      const result = await adminApi.createOrganization(payload);
      const organization = result?.organization;
      if (organization) {
        setOrganizations((prev) => [organization, ...prev]);
        navigate(`/admin/organizations/${organization._id}`);
      }
      setShowCreate(false);
      setCreateName('');
      setCreateSubdomain('');
      setCreateAdminEmail('');
      setCreateAdminPassword('');
    } catch (err) {
      setError(err?.message || 'Failed to create organization.');
    } finally {
      setSubmitting(false);
    }
  };

  const list = organizations;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-foreground">Organizations</h1>
          <p className="text-muted-foreground mt-2">Create and manage tenant organizations</p>
        </div>
        <Button onClick={() => setShowCreate(true)} className="flex items-center gap-2 shrink-0">
          <Plus size={20} /> Create Organization
        </Button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>
      )}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Organization</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <Label htmlFor="org-name">Organization Name</Label>
              <Input
                id="org-name"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="Acme Corp"
                className="mt-2"
                required
              />
            </div>
            <div>
              <Label htmlFor="org-subdomain">Subdomain</Label>
              <div className="flex items-center gap-2 mt-2">
                <Input
                  id="org-subdomain"
                  value={createSubdomain}
                  onChange={(e) => setCreateSubdomain(e.target.value)}
                  placeholder="acme"
                  required
                />
                <span className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded">.moolaikal.com</span>
              </div>
            </div>
            <div className="pt-2 border-t mt-4">
              <h3 className="text-sm font-medium mb-3">Initial Administrator</h3>
              <div className="space-y-3">
                <div>
                  <Label htmlFor="org-admin-email">Admin Email (Optional)</Label>
                  <Input
                    id="org-admin-email"
                    type="email"
                    value={createAdminEmail}
                    onChange={(e) => setCreateAdminEmail(e.target.value)}
                    placeholder="admin@acme.com"
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="org-admin-password">Admin Password (Optional)</Label>
                  <Input
                    id="org-admin-password"
                    type="password"
                    value={createAdminPassword}
                    onChange={(e) => setCreateAdminPassword(e.target.value)}
                    placeholder="••••••••"
                    className="mt-2"
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Organization'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="relative max-w-sm">
        <Search size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search organizations..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-secondary/50">
                <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Name</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Subdomain</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Users</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Status</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                    Loading...
                  </td>
                </tr>
              ) : list.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                    No organizations found.
                  </td>
                </tr>
              ) : (
                list.map((org) => (
                  <tr key={org._id} className="border-b border-border hover:bg-secondary/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center font-bold text-primary text-sm">
                          {org.name?.charAt(0) || 'O'}
                        </div>
                        <span className="font-medium text-foreground">{org.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{org.subdomain}</td>
                    <td className="px-6 py-4 text-sm text-foreground">{org.userCount ?? 0}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${org.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                          }`}
                      >
                        {org.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <Link
                        to={`/admin/organizations/${org._id}`}
                        className="inline-flex items-center justify-center rounded-md text-sm font-medium border border-input bg-background px-4 py-2 hover:bg-accent"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
