import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import * as tenantApi from '@/services/tenantApi';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Loader2, Wallet, Plus, User } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function LeaveBalance() {
  const { user } = useAuth();
  const isAdminOrHr = ['admin', 'hr'].includes(user?.role);
  const isManager = user?.role === 'manager';
  const canAllocate = isAdminOrHr;

  const [balances, setBalances] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [year, setYear] = useState(new Date().getFullYear());
  const [userIdFilter, setUserIdFilter] = useState('');

  const [allocateOpen, setAllocateOpen] = useState(false);
  const [allocateForm, setAllocateForm] = useState({
    userId: '',
    leaveTypeId: '',
    year: new Date().getFullYear(),
    allocated: '',
  });
  const [allocateSaving, setAllocateSaving] = useState(false);
  const [allocateError, setAllocateError] = useState(null);

  const fetchBalances = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { year };
      if ((isAdminOrHr || isManager) && userIdFilter) params.userId = userIdFilter;
      const res = await tenantApi.getLeaveBalances(params);
      setBalances(res?.leaveBalances ?? []);
    } catch (e) {
      setError(e?.message || 'Failed to load balances');
      setBalances([]);
    } finally {
      setLoading(false);
    }
  }, [year, userIdFilter, isAdminOrHr, isManager]);

  const fetchTypesAndUsers = useCallback(async () => {
    if (!isAdminOrHr && !isManager) return;
    try {
      let usersList = [];
      if (isAdminOrHr) {
        const [typesRes, usersRes] = await Promise.all([
          tenantApi.getLeaveTypes({ isActive: true }),
          tenantApi.getUsers({ limit: 500 }),
        ]);
        setLeaveTypes(typesRes?.leaveTypes ?? []);
        usersList = usersRes?.users ?? usersRes?.data?.users ?? [];
      } else if (isManager && user?._id) {
        const [typesRes, teamRes] = await Promise.all([
          tenantApi.getLeaveTypes({ isActive: true }),
          tenantApi.getTeamMembers(user._id),
        ]);
        setLeaveTypes(typesRes?.leaveTypes ?? []);
        usersList = teamRes?.team ?? [];
      }
      setUsers(usersList);
    } catch {
      setLeaveTypes([]);
      setUsers([]);
    }
  }, [isAdminOrHr, isManager, user?._id]);

  useEffect(() => {
    fetchBalances();
  }, [fetchBalances]);

  useEffect(() => {
    fetchTypesAndUsers();
  }, [fetchTypesAndUsers]);

  const handleAllocate = async (e) => {
    e?.preventDefault?.();
    const uid = allocateForm.userId || (isAdminOrHr ? undefined : user?._id);
    const typeId = allocateForm.leaveTypeId;
    const y = parseInt(allocateForm.year, 10);
    const alloc = parseInt(allocateForm.allocated, 10);
    if (!uid || !typeId || !y || isNaN(alloc) || alloc < 0) {
      setAllocateError('Please select user, leave type, year, and enter allocated days.');
      return;
    }
    setAllocateError(null);
    setAllocateSaving(true);
    try {
      await tenantApi.allocateLeave({
        userId: uid,
        leaveTypeId: typeId,
        year: y,
        allocated: alloc,
      });
      setAllocateOpen(false);
      setAllocateForm({ userId: '', leaveTypeId: '', year: new Date().getFullYear(), allocated: '' });
      await fetchBalances();
    } catch (err) {
      setAllocateError(err?.message || 'Failed to allocate leave');
    } finally {
      setAllocateSaving(false);
    }
  };

  const byUser = balances.reduce((acc, b) => {
    const uid = (b.userId?._id || b.userId)?.toString?.() || b.userId;
    if (!acc[uid]) acc[uid] = { user: b.userId, rows: [] };
    acc[uid].rows.push(b);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Leave Balance</h1>
          <p className="text-muted-foreground mt-1">
            {isAdminOrHr
              ? 'View and allocate leave balances by user and year'
              : isManager
                ? 'View leave balances for yourself and team members'
                : 'Your leave balance for the year'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Label className="text-sm whitespace-nowrap">Year</Label>
            <Input
              type="number"
              min={2020}
              max={2030}
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value, 10) || new Date().getFullYear())}
              className="w-24"
            />
          </div>
          {(isAdminOrHr || isManager) && (
            <div className="flex items-center gap-2">
              <Label className="text-sm whitespace-nowrap">User</Label>
              <Select value={userIdFilter} onValueChange={setUserIdFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder={isManager ? 'Me' : 'All users'} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">{isManager ? 'Me' : 'All users'}</SelectItem>
                  {users.map((u) => (
                    <SelectItem key={u._id} value={u._id}>
                      {u.name || u.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {canAllocate && (
            <Button
              onClick={() => setAllocateOpen(true)}
              className="gap-2"
              disabled={users.length === 0 || leaveTypes.length === 0}
              title={
                users.length === 0
                  ? 'No users loaded'
                  : leaveTypes.length === 0
                    ? 'No leave types configured'
                    : undefined
              }
            >
              <Plus size={18} />
              Allocate leave
            </Button>
          )}
        </div>
      </div>

      {error && (
        <Card className="p-4 border-destructive/50 bg-destructive/5">
          <p className="text-sm text-destructive">{error}</p>
        </Card>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
        </div>
      ) : balances.length === 0 ? (
        <Card className="p-8 text-center">
          <Wallet size={40} className="mx-auto mb-3 text-muted-foreground opacity-50" />
          <p className="text-muted-foreground">
            {isAdminOrHr ? 'No leave balances for the selected year/user. Allocate leave to get started.' : 'No leave balance allocated for this year. Contact HR.'}
          </p>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(byUser).map(([uid, { user: u, rows }]) => (
            <Card key={uid} className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <User size={18} className="text-muted-foreground" />
                <span className="font-medium text-foreground">
                  {u?.name || u?.email || 'User'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {rows.map((b) => {
                  const lt = b.leaveTypeId?.name || b.leaveTypeId || 'Leave';
                  const available = (b.remaining ?? 0) - (b.pending ?? 0);
                  return (
                    <div
                      key={b._id}
                      className="rounded-lg border p-4 bg-card"
                    >
                      <p className="text-sm font-medium text-foreground">{lt}</p>
                      <p className="text-2xl font-bold text-foreground mt-1">{b.allocated ?? 0}</p>
                      <p className="text-xs text-muted-foreground">allocated</p>
                      <p className="text-lg font-semibold text-foreground mt-2">{available}</p>
                      <p className="text-xs text-muted-foreground">available (used: {b.used ?? 0}, pending: {b.pending ?? 0})</p>
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={allocateOpen} onOpenChange={setAllocateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Allocate leave</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAllocate} className="space-y-4">
            {allocateError && (
              <p className="text-sm text-destructive">{allocateError}</p>
            )}
            {users.length === 0 && (
              <p className="text-sm text-amber-600 dark:text-amber-400">No users available. Load users first.</p>
            )}
            <div className="space-y-2">
              <Label>User *</Label>
              <Select
                value={allocateForm.userId}
                onValueChange={(v) => setAllocateForm((prev) => ({ ...prev, userId: v }))}
                disabled={users.length === 0}
              >
                <SelectTrigger>
                  <SelectValue placeholder={users.length === 0 ? 'No users' : 'Select user'} />
                </SelectTrigger>
                <SelectContent>
                  {users.map((u) => (
                    <SelectItem key={u._id} value={u._id}>
                      {u.name || u.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Leave type *</Label>
              <Select
                value={allocateForm.leaveTypeId}
                onValueChange={(v) => setAllocateForm((prev) => ({ ...prev, leaveTypeId: v }))}
                disabled={leaveTypes.length === 0}
              >
                <SelectTrigger>
                  <SelectValue placeholder={leaveTypes.length === 0 ? 'No leave types' : 'Select leave type'} />
                </SelectTrigger>
                <SelectContent>
                  {leaveTypes.map((t) => (
                    <SelectItem key={t._id} value={t._id}>
                      {t.name} ({t.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Year *</Label>
              <Input
                type="number"
                min={2020}
                max={2030}
                value={allocateForm.year}
                onChange={(e) =>
                  setAllocateForm((prev) => ({
                    ...prev,
                    year: parseInt(e.target.value, 10) || new Date().getFullYear(),
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Days to allocate *</Label>
              <Input
                type="number"
                min={0}
                value={allocateForm.allocated}
                onChange={(e) =>
                  setAllocateForm((prev) => ({ ...prev, allocated: e.target.value }))
                }
                placeholder="e.g. 12"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAllocateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={allocateSaving}>
                {allocateSaving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Allocate
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
