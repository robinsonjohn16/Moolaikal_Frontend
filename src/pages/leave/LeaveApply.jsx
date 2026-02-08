import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import * as tenantApi from '@/services/tenantApi';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import {
  CalendarX2,
  Loader2,
  CheckCircle2,
  Calendar,
  Wallet,
  XCircle,
  Clock,
  History,
} from 'lucide-react';
import { format, parseISO, startOfDay, endOfDay, differenceInDays } from 'date-fns';
import { cn } from '@/lib/utils';

function toDateStr(d) {
  if (!d) return '';
  const x = typeof d === 'string' ? parseISO(d) : d;
  return format(x, 'yyyy-MM-dd');
}

function daysBetween(start, end, isHalfDay) {
  if (isHalfDay) return 0.5;
  const s = startOfDay(typeof start === 'string' ? parseISO(start) : start);
  const e = endOfDay(typeof end === 'string' ? parseISO(end) : end);
  return Math.max(0, differenceInDays(e, s) + 1);
}

/** Ranges overlap (inclusive date comparison) */
function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  const as = startOfDay(typeof aStart === 'string' ? parseISO(aStart) : aStart).getTime();
  const ae = endOfDay(typeof aEnd === 'string' ? parseISO(aEnd) : aEnd).getTime();
  const bs = startOfDay(typeof bStart === 'string' ? parseISO(bStart) : bStart).getTime();
  const be = endOfDay(typeof bEnd === 'string' ? parseISO(bEnd) : bEnd).getTime();
  return as <= be && bs <= ae;
}

/** From a list of leave requests (pending/approved), find those overlapping the given start–end */
function getOverlappingExisting(requests, startDate, endDate) {
  if (!startDate || !endDate || !Array.isArray(requests)) return [];
  const pendingOrApproved = (requests || []).filter((r) => r.status === 'pending' || r.status === 'approved');
  return pendingOrApproved.filter((r) =>
    rangesOverlap(startDate, endDate, r.startDate, r.endDate)
  );
}

const STATUS_STYLE = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 border-amber-200',
  approved: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200 border-green-200',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200 border-red-200',
  cancelled: 'bg-muted text-muted-foreground border-muted',
};

export default function LeaveApply() {
  const { user } = useAuth();
  const currentYear = new Date().getFullYear();
  const previousYear = currentYear - 1;

  const [leaveTypes, setLeaveTypes] = useState([]);
  const [balancesCurrent, setBalancesCurrent] = useState([]);
  const [balancesPrevious, setBalancesPrevious] = useState([]);
  const [requestsCurrent, setRequestsCurrent] = useState([]);
  const [requestsPrevious, setRequestsPrevious] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitState, setSubmitState] = useState('idle');
  const [error, setError] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [requestsYear, setRequestsYear] = useState(currentYear);

  const [form, setForm] = useState({
    leaveTypeId: '',
    startDate: '',
    endDate: '',
    isHalfDay: false,
    halfDaySlot: 'first',
    reason: '',
  });

  const [previousYearLoaded, setPreviousYearLoaded] = useState(false);
  const [loadingPreviousYear, setLoadingPreviousYear] = useState(false);

  const fetchCurrentYear = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [typesRes, balancesRes, requestsRes] = await Promise.all([
        tenantApi.getLeaveTypes({ isActive: true }),
        tenantApi.getLeaveBalances({ year: currentYear }),
        tenantApi.getLeaveRequests({ year: currentYear }),
      ]);
      setLeaveTypes(typesRes?.leaveTypes ?? []);
      setBalancesCurrent(balancesRes?.leaveBalances ?? balancesRes?.data?.leaveBalances ?? []);
      setRequestsCurrent(requestsRes?.leaveRequests ?? []);
    } catch (e) {
      setError(e?.message || 'Failed to load leave data');
      setLeaveTypes([]);
      setBalancesCurrent([]);
      setRequestsCurrent([]);
    } finally {
      setLoading(false);
    }
  }, [currentYear]);

  const fetchPreviousYear = useCallback(async () => {
    if (previousYearLoaded) return;
    setLoadingPreviousYear(true);
    try {
      const [balancesRes, requestsRes] = await Promise.all([
        tenantApi.getLeaveBalances({ year: previousYear }),
        tenantApi.getLeaveRequests({ year: previousYear }),
      ]);
      setBalancesPrevious(balancesRes?.leaveBalances ?? balancesRes?.data?.leaveBalances ?? []);
      setRequestsPrevious(requestsRes?.leaveRequests ?? []);
      setPreviousYearLoaded(true);
    } catch (e) {
      setError(e?.message || 'Failed to load previous year data');
    } finally {
      setLoadingPreviousYear(false);
    }
  }, [previousYear, previousYearLoaded]);

  useEffect(() => {
    fetchCurrentYear();
  }, [fetchCurrentYear]);

  useEffect(() => {
    if (requestsYear === previousYear) {
      fetchPreviousYear();
    }
  }, [requestsYear, previousYear, fetchPreviousYear]);

  const requests = requestsYear === currentYear ? requestsCurrent : requestsPrevious;
  const approvedList = (list) => (list || []).filter((r) => r.status === 'approved');
  const daysTaken = (list) => (list || []).reduce((sum, r) => sum + (r.daysRequested ?? 0), 0);
  const utilizedThisYear = approvedList(requestsCurrent);

  const selectedType = leaveTypes.find((t) => t._id === form.leaveTypeId);
  const balanceForType = balancesCurrent.find(
    (b) => (b.leaveTypeId?._id || b.leaveTypeId) === form.leaveTypeId
  );
  const available = balanceForType
    ? (balanceForType.remaining ?? 0) - (balanceForType.pending ?? 0)
    : 0;

  const startD = form.startDate ? (typeof form.startDate === 'string' ? parseISO(form.startDate) : form.startDate) : null;
  const endD = form.endDate ? (typeof form.endDate === 'string' ? parseISO(form.endDate) : form.endDate) : null;
  const endBeforeStart = startD && endD && endD < startD && !form.isHalfDay;
  const requestedDays = form.isHalfDay ? 0.5 : (startD && endD ? daysBetween(startD, endD, false) : 0);

  const allExistingRequests = useMemo(() => {
    const list = [...(requestsCurrent || [])];
    if (previousYearLoaded && requestsPrevious?.length) list.push(...requestsPrevious);
    return list;
  }, [requestsCurrent, requestsPrevious, previousYearLoaded]);

  const overlappingExisting = useMemo(() => {
    if (!startD || !endD) return [];
    return getOverlappingExisting(allExistingRequests, startD, endD);
  }, [allExistingRequests, startD, endD]);

  const canSubmit =
    form.leaveTypeId &&
    form.startDate &&
    form.endDate &&
    !endBeforeStart &&
    overlappingExisting.length === 0 &&
    (form.isHalfDay ? selectedType?.allowHalfDay : true) &&
    requestedDays > 0 &&
    available >= requestedDays;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setError(null);
    setSubmitState('submitting');
    try {
      const requiresApproval = selectedType?.requiresApproval !== false;
      const startStr = toDateStr(form.startDate);
      const payload = {
        leaveTypeId: form.leaveTypeId,
        startDate: startStr,
        endDate: form.isHalfDay ? startStr : toDateStr(form.endDate),
        daysRequested: requestedDays,
        isHalfDay: !!form.isHalfDay,
        halfDaySlot: form.isHalfDay ? form.halfDaySlot : undefined,
        reason: (form.reason || '').trim(),
      };
      await tenantApi.applyLeave(payload);
      setForm({ leaveTypeId: '', startDate: '', endDate: '', isHalfDay: false, halfDaySlot: 'first', reason: '' });
      await fetchCurrentYear();
      setSubmitState(requiresApproval ? 'submitted' : 'auto_approved');
      setTimeout(() => setSubmitState('idle'), 4000);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to submit leave request');
      setSubmitState('error');
    }
  };

  const handleCancelRequest = async (id) => {
    setError(null);
    setCancellingId(id);
    try {
      await tenantApi.cancelLeaveRequest(id);
      await fetchCurrentYear();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to cancel request');
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page header — same pattern as other pages */}
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <CalendarX2 className="h-7 w-7 text-primary" />
          Leave
        </h1>
        <p className="text-muted-foreground mt-1">
          Apply for leave and view your balance and leave history
        </p>
      </div>

      {error && (
        <Card className="p-4 border-destructive/50 bg-destructive/5 flex items-center gap-3">
          <XCircle className="h-5 w-5 shrink-0 text-destructive" />
          <p className="text-sm text-destructive">{error}</p>
        </Card>
      )}

      {(submitState === 'submitted' || submitState === 'auto_approved') && (
        <Card className="p-4 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 flex items-center gap-3 border-green-200">
          <CheckCircle2 size={22} className="shrink-0" />
          <div>
            <p className="font-semibold">
              {submitState === 'auto_approved' ? 'Leave auto-approved' : 'Leave request submitted'}
            </p>
            <p className="text-sm">
              {submitState === 'auto_approved'
                ? 'This leave type does not require approval.'
                : 'Your manager will review and notify you shortly.'}
            </p>
          </div>
        </Card>
      )}

      {/* Two columns: Left = Apply Leave, Right = Balance + Utilized */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left — Apply for leave */}
        <div className="lg:col-span-3 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <CalendarX2 size={20} />
                Apply for leave
              </CardTitle>
              <CardDescription>
                Submit a new leave request. Your balance is shown on the right.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {leaveTypes.length === 0 ? (
                <p className="text-sm text-muted-foreground">No leave types configured. Contact HR.</p>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Leave type *</Label>
                      <Select
                        value={form.leaveTypeId}
                        onValueChange={(v) => setForm((prev) => ({ ...prev, leaveTypeId: v }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select leave type" />
                        </SelectTrigger>
                        <SelectContent>
                          {leaveTypes.map((t) => (
                            <SelectItem key={t._id} value={t._id}>
                              {t.name} {t.code ? `(${t.code})` : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Reason (optional)</Label>
                      <Input
                        value={form.reason}
                        onChange={(e) => setForm((prev) => ({ ...prev, reason: e.target.value }))}
                        placeholder="e.g. Family function"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Start date *</Label>
                      <DatePicker
                        value={form.startDate}
                        onChange={(v) => setForm((prev) => ({ ...prev, startDate: v || '' }))}
                        placeholder="Pick start date"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>End date *</Label>
                      <DatePicker
                        value={form.endDate}
                        onChange={(v) => setForm((prev) => ({ ...prev, endDate: v || '' }))}
                        placeholder="Pick end date"
                      />
                    </div>
                  </div>
                  {selectedType?.allowHalfDay && (
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id="halfDay"
                          checked={form.isHalfDay}
                          onCheckedChange={(c) =>
                            setForm((prev) => ({
                              ...prev,
                              isHalfDay: !!c,
                              endDate: !!c ? prev.startDate : prev.endDate,
                            }))
                          }
                        />
                        <Label htmlFor="halfDay">Half day</Label>
                      </div>
                      {form.isHalfDay && (
                        <Select
                          value={form.halfDaySlot}
                          onValueChange={(v) => setForm((prev) => ({ ...prev, halfDaySlot: v }))}
                        >
                          <SelectTrigger className="w-40">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="first">First half</SelectItem>
                            <SelectItem value="second">Second half</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  )}
                  {(form.isHalfDay || (startD && endD)) && (
                    <p className="text-sm text-muted-foreground">
                      {endBeforeStart ? (
                        <span className="text-destructive">End date must be on or after start date.</span>
                      ) : (
                        <>
                          Days requested: <strong>{requestedDays}</strong> · Available: <strong>{available}</strong>
                          {available < requestedDays && (
                            <span className="text-destructive ml-1">Insufficient balance.</span>
                          )}
                        </>
                      )}
                    </p>
                  )}
                  {overlappingExisting.length > 0 && (
                    <Card className="p-3 border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-900/20">
                      <p className="text-sm font-medium text-amber-800 dark:text-amber-200 mb-1">
                        Some selected days already have leave (pending or approved)
                      </p>
                      <p className="text-xs text-amber-700 dark:text-amber-300 mb-2">
                        Please choose different dates. Overlapping leave:
                      </p>
                      <ul className="text-xs text-amber-800 dark:text-amber-200 space-y-1">
                        {overlappingExisting.map((r) => {
                          const name = r.leaveTypeSnapshot?.name || r.leaveTypeId?.name || 'Leave';
                          return (
                            <li key={r._id}>
                              {name} — {toDateStr(r.startDate)} to {toDateStr(r.endDate)}
                              {r.isHalfDay && ` (${r.halfDaySlot || 'half'} day)`}
                              <span className={cn('ml-1', r.status === 'approved' ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400')}>
                                ({r.status})
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </Card>
                  )}
                  <Button type="submit" disabled={!canSubmit || submitState === 'submitting'} className="gap-2">
                    {submitState === 'submitting' && <Loader2 className="h-4 w-4 animate-spin" />}
                    <CalendarX2 size={18} />
                    {submitState === 'submitting' ? 'Submitting...' : 'Submit request'}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right — Your leave balance + Leave utilized */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Wallet size={20} />
                Your leave balance
              </CardTitle>
              <CardDescription>
                {currentYear} — allocated, used, and available
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!balancesCurrent?.length ? (
                <p className="text-sm text-muted-foreground py-2">No leave allocated for this year. Contact HR.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th className="pb-2 pr-2 font-medium">Type</th>
                        <th className="pb-2 px-1 text-right font-medium">Alloc</th>
                        <th className="pb-2 px-1 text-right font-medium">Used</th>
                        <th className="pb-2 px-1 text-right font-medium">Pending</th>
                        <th className="pb-2 pl-1 text-right font-medium">Available</th>
                      </tr>
                    </thead>
                    <tbody>
                      {balancesCurrent.map((b) => {
                        const name = b.leaveTypeId?.name || b.leaveTypeId || 'Leave';
                        const allocated = b.allocated ?? 0;
                        const used = b.used ?? 0;
                        const pending = b.pending ?? 0;
                        const remaining = b.remaining ?? 0;
                        const avail = remaining - pending;
                        return (
                          <tr key={b._id} className="border-b border-border/50 last:border-0">
                            <td className="py-2 pr-2 font-medium text-foreground">{name}</td>
                            <td className="py-2 px-1 text-right">{allocated}</td>
                            <td className="py-2 px-1 text-right text-green-600 dark:text-green-400">{used}</td>
                            <td className="py-2 px-1 text-right">{pending}</td>
                            <td className={cn('py-2 pl-1 text-right font-semibold', avail < 0 && 'text-destructive')}>
                              {avail}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <History size={20} />
                Leave utilized
              </CardTitle>
              <CardDescription>
                {daysTaken(approvedList(requestsCurrent))} day(s) taken in {currentYear}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!utilizedThisYear?.length ? (
                <p className="text-sm text-muted-foreground py-2">No leave utilized this year yet.</p>
              ) : (
                <ul className="space-y-2">
                  {utilizedThisYear.map((r) => {
                    const typeName = r.leaveTypeSnapshot?.name || r.leaveTypeId?.name || 'Leave';
                    const days = r.daysRequested ?? 0;
                    return (
                      <li
                        key={r._id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-green-200/60 bg-green-50/50 dark:bg-green-900/10 dark:border-green-800/40 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{typeName}</p>
                          <p className="text-xs text-muted-foreground">
                            {toDateStr(r.startDate)} – {toDateStr(r.endDate)}
                            {r.isHalfDay && ` · ${r.halfDaySlot || 'half'} day`}
                          </p>
                        </div>
                        <span className="text-sm font-semibold text-green-700 dark:text-green-400 shrink-0">
                          {days} d
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card> */}
        </div>
      </div>

      {/* Full width — My leave requests (all statuses, year filter) */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar size={20} />
              My leave requests
            </CardTitle>
            <CardDescription>
              {requestsYear === currentYear
                ? `${daysTaken(approvedList(requestsCurrent))} day(s) taken this year`
                : `${daysTaken(approvedList(requestsPrevious))} day(s) taken in ${previousYear}`}
            </CardDescription>
          </div>
          <Select value={String(requestsYear)} onValueChange={(v) => setRequestsYear(Number(v))}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={String(currentYear)}>{currentYear}</SelectItem>
              <SelectItem value={String(previousYear)}>{previousYear}</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {requestsYear === previousYear && loadingPreviousYear ? (
            <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span className="text-sm">Loading {previousYear} data...</span>
            </div>
          ) : requests.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">No leave requests for {requestsYear}.</p>
          ) : (
            <ul className="space-y-3">
              {requests.map((r) => {
                const status = r.status || 'pending';
                const typeName = r.leaveTypeSnapshot?.name || r.leaveTypeId?.name || 'Leave';
                const days = r.daysRequested ?? 0;
                const canCancel = status === 'pending';
                return (
                  <li
                    key={r._id}
                    className={cn(
                      'flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4',
                      status === 'approved' && 'border-green-200 bg-green-50/50 dark:bg-green-900/10',
                      status === 'rejected' && 'border-red-200 bg-red-50/50 dark:bg-red-900/10',
                      status === 'cancelled' && 'border-muted bg-muted/30',
                      status === 'pending' && 'border-amber-200 bg-amber-50/50 dark:bg-amber-900/10'
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {status === 'approved' && <CheckCircle2 size={18} className="text-green-600 shrink-0" />}
                      {status === 'pending' && <Clock size={18} className="text-amber-600 shrink-0" />}
                      <div className="min-w-0">
                        <p className="font-medium text-foreground">
                          {typeName} — {toDateStr(r.startDate) || '—'} to {toDateStr(r.endDate) || '—'}
                          {r.isHalfDay && ` (${r.halfDaySlot || 'half'} day)`}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {days} day(s) · {r.createdAt ? format(new Date(r.createdAt), 'PPp') : '—'}
                          {r.reason && ` · ${r.reason}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="outline" className={cn('text-xs', STATUS_STYLE[status])}>
                        {status}
                      </Badge>
                      {canCancel && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-destructive border-destructive/30 hover:bg-destructive/10"
                          disabled={cancellingId === r._id}
                          onClick={() => handleCancelRequest(r._id)}
                        >
                          {cancellingId === r._id ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Cancel'}
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
