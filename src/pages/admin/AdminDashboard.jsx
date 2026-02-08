import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/context/AuthContext';
import * as adminApi from '@/services/adminApi';
import { Building2, Users, FileText, CalendarCheck } from 'lucide-react';

export default function AdminDashboard() {
  const { token } = useAuth();
  const [orgs, setOrgs] = useState([]);
  const [demoBookings, setDemoBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [demoLoading, setDemoLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    adminApi
      .getOrganizations({ page: 1, limit: 50 })
      .then((data) => setOrgs(data?.organizations ?? []))
      .catch(() => setOrgs([]))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    if (!token) return;
    adminApi
      .getDemoBookings({ page: 1, limit: 20 })
      .then((data) => setDemoBookings(data?.demoBookings ?? []))
      .catch(() => setDemoBookings([]))
      .finally(() => setDemoLoading(false));
  }, [token]);

  const totalOrgs = orgs.length;
  const activeOrgs = orgs.filter((o) => o.status === 'active').length;
  const totalUsers = orgs.reduce((sum, o) => sum + (o.userCount || 0), 0);
  const recentOrgs = orgs.slice(0, 5);
  const recentDemos = demoBookings.slice(0, 10);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Admin Dashboard</h1>
        <p className="text-muted-foreground mt-1">Overview of organizations and platform usage.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
              <Building2 className="text-primary size-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Organizations</p>
              <p className="text-2xl font-bold">{loading ? '—' : totalOrgs}</p>
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-green-500/10 flex items-center justify-center">
              <Building2 className="text-green-600 size-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Active Orgs</p>
              <p className="text-2xl font-bold">{loading ? '—' : activeOrgs}</p>
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-accent/20 flex items-center justify-center">
              <Users className="text-accent size-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Users</p>
              <p className="text-2xl font-bold">{loading ? '—' : totalUsers}</p>
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <CalendarCheck className="text-amber-600 size-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Demo requests</p>
              <p className="text-2xl font-bold">{demoLoading ? '—' : demoBookings.length}</p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <CalendarCheck size={20} />
            Demo booking requests
          </h2>
        </div>
        {demoLoading ? (
          <p className="text-muted-foreground text-sm">Loading…</p>
        ) : recentDemos.length === 0 ? (
          <p className="text-muted-foreground text-sm">No demo requests yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 font-medium">Name</th>
                  <th className="text-left py-2 font-medium">Business email</th>
                  <th className="text-left py-2 font-medium">Company</th>
                  <th className="text-left py-2 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {recentDemos.map((d) => (
                  <tr key={d._id} className="border-b border-border/50">
                    <td className="py-2">{d.name}</td>
                    <td className="py-2">{d.businessEmail}</td>
                    <td className="py-2 text-muted-foreground">{d.companyName || '—'}</td>
                    <td className="py-2 text-muted-foreground">
                      {d.createdAt ? new Date(d.createdAt).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <FileText size={20} />
            Recent Organizations
          </h2>
          <Link
            to="/admin/organizations"
            className="inline-flex items-center justify-center rounded-md text-sm font-medium border border-input bg-background px-4 py-2 hover:bg-accent hover:text-accent-foreground"
          >
            View all
          </Link>
        </div>
        {loading ? (
          <p className="text-muted-foreground text-sm">Loading…</p>
        ) : recentOrgs.length === 0 ? (
          <p className="text-muted-foreground text-sm">No organizations yet.</p>
        ) : (
          <ul className="space-y-2">
            {recentOrgs.map((org) => (
              <li key={org._id}>
                <Link
                  to={`/admin/organizations/${org._id}`}
                  className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-muted transition-colors"
                >
                  <span className="font-medium">{org.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {org.userCount ?? 0} users · {org.status}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
