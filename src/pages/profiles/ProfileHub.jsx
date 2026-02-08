import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  CheckCircle2,
  Lock,
  Edit3,
  Zap,
  FileText,
  Loader2,
  User,
  Mail,
  Briefcase,
  ArrowRight,
  AlertTriangle,
  LayoutGrid,
  ShieldCheck,
  Clock
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import * as tenantApi from '@/services/tenantApi';

export default function ProfileHub() {
  const { user } = useAuth();
  const isHrOrManager = ['hr', 'manager', 'admin'].includes(user?.role);
  const [categories, setCategories] = useState([]);
  const [profile, setProfile] = useState(null);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    Promise.all([
      tenantApi.getFormCategories({ status: 'active' }),
      tenantApi.getProfile('me'),
      tenantApi.getUnlockRequests({ status: 'pending' }),
    ])
      .then(([catRes, profileRes, unlockRes]) => {
        if (cancelled) return;
        setCategories(catRes?.categories ?? []);
        setProfile(profileRes?.profile ?? null);
        setPendingRequests(unlockRes?.requests ?? []);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'Failed to load profile.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const lockedSet = new Set(profile?.lockedCategories ?? []);
  const pendingUnlockSet = new Set(pendingRequests.map(r => r.categoryName));
  const completed = categories.filter((c) => lockedSet.has(c.categoryName)).length;
  const total = categories.length;
  const overallProgress = total ? Math.round((completed / total) * 100) : 0;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Loader2 size={32} className="animate-spin text-primary" />
        <p className="text-muted-foreground font-medium">Loading profile...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Profile Hub</h1>
          <p className="text-muted-foreground mt-1">Manage your personal information and profile settings</p>
        </div>
        <div className="flex items-center gap-2">
          {!loading && overallProgress === 100 && (
            <Badge variant="default" className="bg-green-600 hover:bg-green-700 px-3 py-1 text-sm gap-1">
              <CheckCircle2 size={14} /> Profile Complete
            </Badge>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-destructive/10 text-destructive border border-destructive/20 flex items-center gap-2">
          <AlertTriangle size={18} />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}

      {/* User Info & Progress Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* User Details */}
        <Card className="md:col-span-2 p-6 flex flex-col sm:flex-row items-center sm:items-start gap-6 shadow-sm border-border/50">
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center text-primary text-3xl font-bold shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="flex-1 text-center sm:text-left space-y-2">
            <div>
              <h2 className="text-2xl font-bold text-foreground">{user?.name}</h2>
              <p className="text-sm text-muted-foreground">{user?.designation || 'Employee'}</p>
            </div>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-6 gap-y-2 text-sm text-muted-foreground pt-1">
              <span className="flex items-center gap-1.5"><Mail size={14} /> {user?.email}</span>
              <span className="flex items-center gap-1.5"><Briefcase size={14} /> {user?.department || 'Department'}</span>
              <span className="flex items-center gap-1.5"><User size={14} /> {user?.employeeId || 'ID: N/A'}</span>
            </div>
          </div>
        </Card>

        {/* Status Card */}
        <Card className="p-6 flex flex-col justify-center shadow-sm border-border/50">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-muted-foreground">Completion Status</span>
            <span className="text-lg font-bold text-primary">{overallProgress}%</span>
          </div>

          <div className="space-y-2">
            <Progress value={overallProgress} className="h-2.5 bg-secondary" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{completed} sections verified</span>
              <span>{total - completed} pending</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Categories List */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <LayoutGrid size={20} className="text-muted-foreground" />
          <h3 className="text-lg font-semibold text-foreground">Profile Sections</h3>
        </div>

        <Card className="overflow-hidden border-border/50 shadow-sm">
          {categories.length === 0 ? (
            <div className="py-12 text-center">
              <FileText size={40} className="mx-auto mb-3 text-muted-foreground/40" />
              <p className="text-muted-foreground font-medium">No profile sections defined.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-muted-foreground uppercase bg-muted/30 border-b border-border/50">
                  <tr>
                    <th className="px-6 py-3 font-medium">Section Name</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Fields</th>
                    <th className="px-6 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {categories.map((cat) => {
                    const isLocked = lockedSet.has(cat.categoryName);
                    const isPendingUnlock = pendingUnlockSet.has(cat.categoryName);
                    const fieldCount = cat.fields?.length ?? 0;

                    return (
                      <tr key={cat._id} className="bg-card hover:bg-muted/20 transition-colors">
                        <td className="px-6 py-4 font-medium text-foreground">
                          {cat.categoryName}
                        </td>
                        <td className="px-6 py-4">
                          {isLocked ? (
                            isPendingUnlock ? (
                              <Badge variant="outline" className="bg-amber-50 text-amber-600 border-amber-200 font-normal gap-1">
                                <Clock size={12} /> Unlock Requested
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="bg-green-50 text-green-700 hover:bg-green-100 font-normal gap-1">
                                <ShieldCheck size={12} /> Verified & Locked
                              </Badge>
                            )
                          ) : (
                            <Badge variant="outline" className="border-orange-200 text-orange-600 bg-orange-50 font-normal gap-1">
                              <Edit3 size={12} /> Draft Mode
                            </Badge>
                          )}
                        </td>
                        <td className="px-6 py-4 text-muted-foreground">
                          {fieldCount} field{fieldCount !== 1 ? 's' : ''}
                        </td>
                        <td className="px-6 py-4 text-right">
                          {isLocked ? (
                            <Link to={`/profiles/request-edit?category=${encodeURIComponent(cat.categoryName)}`}>
                              <Button variant="ghost" size="sm" className="h-8 gap-2 hover:bg-muted" disabled={isPendingUnlock}>
                                {isPendingUnlock ? (
                                  <span className="text-muted-foreground">Pending Approval</span>
                                ) : (
                                  <>
                                    <span className="text-primary hover:underline">Request Edit</span>
                                    <Zap size={14} className="text-primary" />
                                  </>
                                )}
                              </Button>
                            </Link>
                          ) : (
                            <Link to={`/profiles/form?category=${encodeURIComponent(cat.categoryName)}`}>
                              <Button variant="default" size="sm" className="h-8 gap-2 shadow-sm">
                                Continue <ArrowRight size={14} />
                              </Button>
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {/* Footer / Quick Actions */}
      {/* <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-border/40">
        <div className="flex items-center justify-between p-4 rounded-lg bg-muted/20 border border-border/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-background rounded-full shadow-sm">
              <Clock size={16} className="text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Unlock Requests</p>
              <p className="text-xs text-muted-foreground">View status of your edit requests</p>
            </div>
          </div>
          <Link to="/profiles/request-edit">
            <Button variant="ghost" size="sm" className="h-8">View History</Button>
          </Link>
        </div>

        {isHrOrManager && (
          <div className="flex items-center justify-between p-4 rounded-lg bg-muted/20 border border-border/50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-background rounded-full shadow-sm">
                <FileText size={16} className="text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Field Management</p>
                <p className="text-xs text-muted-foreground">Customize profile fields (Admin)</p>
              </div>
            </div>
            <Link to="/profiles/field-requests">
              <Button variant="ghost" size="sm" className="h-8">Manage Fields</Button>
            </Link>
          </div>
        )}
      </div> */}
    </div>
  );
}
