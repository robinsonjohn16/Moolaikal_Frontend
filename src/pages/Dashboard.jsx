import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';
import * as tenantApi from '@/services/tenantApi';
import {
  Users,
  Clock,
  Calendar,
  CheckSquare,
  TrendingUp,
  AlertCircle,
  CalendarX2,
  FileText,
  ArrowRight,
  Activity,
  UserCheck,
  Timer,
  CreditCard,
} from 'lucide-react';

function StatCard({ label, value, change, icon: Icon, color = 'primary', loading }) {
  const colorClasses = {
    primary: 'bg-primary/10 text-primary',
    accent: 'bg-accent/10 text-accent',
    destructive: 'bg-destructive/10 text-destructive',
    secondary: 'bg-secondary text-secondary-foreground',
    green: 'bg-green-100 text-green-600',
    orange: 'bg-orange-100 text-orange-600',
  };

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold text-foreground">
            {loading ? '—' : value}
          </p>
          {change && (
            <p className="text-xs text-muted-foreground">{change}</p>
          )}
        </div>
        <div className={`p-2.5 rounded-lg ${colorClasses[color]}`}>
          <Icon size={22} />
        </div>
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [pendingActions, setPendingActions] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const data = await tenantApi.getDashboard();
      setStats(data?.stats ?? null);
      setPendingActions(data?.pendingActions ?? []);
      setRecentActivities(data?.recentActivities ?? []);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setStats(null);
      setPendingActions([]);
      setRecentActivities([]);
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    { label: 'Punch In/Out', icon: Timer, path: '/attendance/punch', color: 'bg-primary/10 text-primary' },
    { label: 'Apply Leave', icon: Calendar, path: '/leave/apply', color: 'bg-accent/10 text-accent' },
    { label: 'My Attendance', icon: Clock, path: '/attendance/my-attendance', color: 'bg-green-100 text-green-600' },
    { label: 'View Directory', icon: Users, path: '/people/users', color: 'bg-secondary text-secondary-foreground' },
  ];

  const hrActions = [
    { label: 'Manage Users', icon: UserCheck, path: '/people/users', color: 'bg-primary/10 text-primary' },
    { label: 'Review Attendance', icon: CheckSquare, path: '/attendance/review', color: 'bg-accent/10 text-accent' },
    { label: 'Form Builder', icon: FileText, path: '/form-builder', color: 'bg-orange-100 text-orange-600' },
    { label: 'View Approvals', icon: Activity, path: '/approvals', color: 'bg-destructive/10 text-destructive' },
  ];

  const isHrOrManager = user?.role === 'hr' || user?.role === 'manager' || user?.role === 'admin';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Welcome back, {user?.name?.split(' ')[0] || 'User'}!
        </h1>
        <p className="text-muted-foreground mt-1">
          Here's your HR management overview for today.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Employees"
          value={stats?.totalEmployees || 0}
          change="+5 this month"
          icon={Users}
          color="primary"
          loading={loading}
        />
        <StatCard
          label="Present Today"
          value={stats?.presentToday ?? 0}
          change={stats ? `${stats.attendancePercent ?? 0}% attendance` : undefined}
          icon={Clock}
          color="accent"
          loading={loading}
        />
        <StatCard
          label="On Leave"
          value={stats?.onLeave ?? 0}
          change="Today"
          icon={CalendarX2}
          color="green"
          loading={loading}
        />
        <StatCard
          label="Pending Approvals"
          value={stats?.pendingApprovals ?? 0}
          change={pendingActions.length ? pendingActions.map((a) => a.label).join(', ') : 'Needs attention'}
          icon={AlertCircle}
          color="orange"
          loading={loading}
        />
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <Card className="lg:col-span-2 p-5">
          <h2 className="text-lg font-bold text-foreground mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.path}
                  to={action.path}
                  className={`flex items-center gap-3 p-4 rounded-lg border border-border hover:border-primary/50 hover:bg-muted/50 transition-colors ${action.color}`}
                >
                  <Icon size={22} />
                  <span className="text-sm font-medium">{action.label}</span>
                </Link>
              );
            })}
          </div>
        </Card>

        {/* Alerts / Pending actions */}
        <Card className="p-5">
          <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
            <AlertCircle size={20} />
            Pending actions
          </h2>
          <div className="space-y-3">
            {pendingActions.length > 0 ? (
              pendingActions.map((action) => (
                <Link
                  key={action.type}
                  to="/approvals"
                  className="block p-3 rounded-lg bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 hover:bg-orange-100 dark:hover:bg-orange-900/40 transition-colors"
                >
                  <p className="text-sm font-medium text-orange-700 dark:text-orange-300">{action.label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {action.count} {action.count === 1 ? 'item' : 'items'} awaiting review
                  </p>
                </Link>
              ))
            ) : stats?.onLeave > 0 ? (
              <div className="p-3 rounded-lg bg-accent/10 border border-accent/20">
                <p className="text-sm font-medium text-accent">Team on leave today</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {stats.onLeave} employees on leave today
                </p>
              </div>
            ) : null}
            {!loading && pendingActions.length === 0 && (!stats?.onLeave || stats.onLeave === 0) && (
              <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
                <p className="text-sm font-medium text-green-700 dark:text-green-300">All clear</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  No pending items need your attention
                </p>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* HR/Manager Actions */}
      {isHrOrManager && (
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-foreground">HR Management</h2>
            <Badge variant="secondary">Admin Access</Badge>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {hrActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.path}
                  to={action.path}
                  className={`flex items-center gap-3 p-4 rounded-lg border border-border hover:border-primary/50 hover:bg-muted/50 transition-colors ${action.color}`}
                >
                  <Icon size={20} />
                  <span className="text-sm font-medium">{action.label}</span>
                </Link>
              );
            })}
          </div>
        </Card>
      )}

      {/* Recent Activities */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-foreground">Recent Activities</h2>
          <Link to="/audit/log">
            <Button variant="ghost" size="sm" className="gap-1 text-sm">
              View All
              <ArrowRight size={14} />
            </Button>
          </Link>
        </div>
        {recentActivities.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Activity size={32} className="mx-auto mb-2 opacity-50" />
            <p className="text-sm">No recent activities</p>
          </div>
        ) : (
          <div className="space-y-2">
            {recentActivities.map((activity, idx) => (
              <div
                key={activity._id || idx}
                className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Activity size={16} className="text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {activity.action || 'Activity'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {activity.module || 'System'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground">
                    {activity.createdAt
                      ? new Date(activity.createdAt).toLocaleDateString()
                      : 'Recently'}
                  </span>
                  <Badge variant="outline" className="text-xs">
                    {activity.action?.split('_')[0] || 'Event'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Profile & Payroll Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-5">
          <div className="flex items-start gap-4">
            <div className="p-2.5 bg-primary/10 rounded-lg">
              <FileText size={22} className="text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-foreground mb-1">My Profile</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Update your personal information and documents
              </p>
              <Link to="/profiles/hub">
                <Button variant="outline" size="sm" className="gap-1">
                  Go to Profile
                  <ArrowRight size={14} />
                </Button>
              </Link>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start gap-4">
            <div className="p-2.5 bg-accent/10 rounded-lg">
              <CreditCard size={22} className="text-accent" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-foreground mb-1">Payroll</h3>
              <p className="text-sm text-muted-foreground mb-3">
                View your payslips and salary information
              </p>
              <Link to="/payroll/payslips">
                <Button variant="outline" size="sm" className="gap-1">
                  View Payslips
                  <ArrowRight size={14} />
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
