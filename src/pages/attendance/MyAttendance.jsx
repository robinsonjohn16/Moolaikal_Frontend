import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import * as tenantApi from '@/services/tenantApi';
import { format, startOfDay, isSameDay } from 'date-fns';
import { Card } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Loader2,
  CalendarDays,
  Clock,
  LogIn,
  LogOut,
  Briefcase,
  Umbrella,
  FileEdit,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const dateStr = (d) => format(d, 'yyyy-MM-dd');

const STATUS_CONFIG = {
  present: {
    label: 'Present',
    class: '!bg-emerald-500/25 dark:!bg-emerald-500/35 !text-emerald-800 dark:!text-emerald-200 font-semibold border border-emerald-400/50',
    dot: 'bg-emerald-500',
  },
  absent: {
    label: 'Absent',
    class: '!bg-red-500/20 dark:!bg-red-500/30 !text-red-800 dark:!text-red-200 border border-red-400/50',
    dot: 'bg-red-500',
  },
  leave: {
    label: 'Leave',
    class: '!bg-amber-500/25 dark:!bg-amber-500/35 !text-amber-800 dark:!text-amber-200 border border-amber-400/50',
    dot: 'bg-amber-500',
  },
  holiday: {
    label: 'Holiday',
    class: '!bg-rose-500/20 dark:!bg-rose-500/30 !text-rose-800 dark:!text-rose-200 border border-rose-400/50',
    dot: 'bg-rose-500',
  },
  weekly_off: {
    label: 'Weekly Off',
    class: '!bg-slate-400/25 dark:!bg-slate-500/30 !text-slate-800 dark:!text-slate-200 border border-slate-400/50',
    dot: 'bg-slate-500',
  },
  half_day: {
    label: 'Half Day',
    class: '!bg-orange-500/25 dark:!bg-orange-500/35 !text-orange-800 dark:!text-orange-200 border border-orange-400/50',
    dot: 'bg-orange-500',
  },
  pending_approval: {
    label: 'Pending',
    class: '!bg-sky-500/20 dark:!bg-sky-500/30 !text-sky-800 dark:!text-sky-200 border border-sky-400/50',
    dot: 'bg-sky-500',
  },
};

const REGULARIZATION_TYPES = [
  { value: 'missing_punch_in', label: 'Missing punch in' },
  { value: 'missing_punch_out', label: 'Missing punch out' },
  { value: 'missing_both', label: 'Missing both punch in & out' },
  { value: 'late', label: 'Late arrival' },
  { value: 'early_exit', label: 'Early exit' },
  { value: 'wrong_times', label: 'Wrong check-in/out times' },
  { value: 'other', label: 'Other' },
];

function getStatusConfig(status) {
  return STATUS_CONFIG[status] || STATUS_CONFIG.absent;
}

export default function MyAttendance() {
  const [month, setMonth] = useState(() => new Date());
  const [monthView, setMonthView] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedDay, setSelectedDay] = useState(null);
  const [dayPunches, setDayPunches] = useState([]);
  const [dayViewLoading, setDayViewLoading] = useState(false);
  const [regularizations, setRegularizations] = useState([]);
  const [regDialogOpen, setRegDialogOpen] = useState(false);
  const [regForm, setRegForm] = useState({ type: 'missing_punch_in', reason: '', requestedCheckIn: '', requestedCheckOut: '' });
  const [regSubmitting, setRegSubmitting] = useState(false);
  const [regError, setRegError] = useState(null);

  const fetchAttendance = useCallback(async (monthDate) => {
    setLoading(true);
    setError(null);
    try {
      const res = await tenantApi.getAttendanceMonthView({
        month: monthDate.getMonth() + 1,
        year: monthDate.getFullYear(),
      });
      setMonthView(res?.data ?? res ?? null);
    } catch (e) {
      setError(e?.message ?? 'Failed to load attendance');
      setMonthView(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAttendance(month);
  }, [month, fetchAttendance]);

  const daysByDate = useMemo(() => {
    const map = new Map();
    (monthView?.days ?? []).forEach((day) => {
      if (day?.date) map.set(day.date, day);
    });
    return map;
  }, [monthView?.days]);

  const summary = monthView?.summary ?? null;

  const getDayStatus = useCallback(
    (date) => {
      const d = dateStr(date);
      const day = daysByDate.get(d);
      return day?.status ?? null;
    },
    [daysByDate]
  );

  const modifiers = useMemo(
    () => ({
      present: (date) => getDayStatus(date) === 'present',
      absent: (date) => getDayStatus(date) === 'absent',
      leave: (date) => getDayStatus(date) === 'leave',
      holiday: (date) => getDayStatus(date) === 'holiday',
      weekly_off: (date) => getDayStatus(date) === 'weekly_off',
      half_day: (date) => getDayStatus(date) === 'half_day',
      pending_approval: (date) => getDayStatus(date) === 'pending_approval',
    }),
    [getDayStatus]
  );

  const modifiersClassNames = useMemo(
    () => Object.fromEntries(Object.entries(STATUS_CONFIG).map(([k, v]) => [k, v.class])),
    []
  );

  const loadDayData = useCallback(
    async (date) => {
      if (!date) return;
      const d = dateStr(date);
      const day = daysByDate.get(d);
      setSelectedDay(day ? { ...day, dateObj: date } : { date: d, dateObj: date, status: null });
      setDayViewLoading(true);
      setRegularizations([]);
      try {
        const [punchesRes, regRes] = await Promise.all([
          tenantApi.getPunchesForDate(d),
          tenantApi.getRegularizations({ date: d }).catch(() => ({ data: { requests: [] } })),
        ]);
        setDayPunches(punchesRes?.punches ?? []);
        setRegularizations(regRes?.data?.requests ?? regRes?.requests ?? []);
      } catch {
        setDayPunches([]);
        setRegularizations([]);
      } finally {
        setDayViewLoading(false);
      }
    },
    [daysByDate]
  );

  const handleDaySelect = useCallback(
    (date) => {
      if (!date) return;
      loadDayData(date);
    },
    [loadDayData]
  );

  // Default to today when month view loads and load its data (must run after loadDayData is defined)
  const initialTodayLoaded = useRef(false);
  useEffect(() => {
    if (!monthView?.days?.length || initialTodayLoaded.current) return;
    initialTodayLoaded.current = true;
    loadDayData(startOfDay(new Date()));
  }, [monthView?.days, loadDayData]);
  useEffect(() => {
    if (!monthView?.days?.length) initialTodayLoaded.current = false;
  }, [month]);

  const selectedDate = selectedDay?.dateObj ?? null;
  const dayAttendance = selectedDay?.attendance ?? null;
  const selectedDateStr = selectedDate ? dateStr(selectedDate) : null;
  const hasPendingReg = regularizations.some((r) => r.status === 'pending');
  const needsTimeInputs =
    regForm.type === 'wrong_times' ||
    regForm.type === 'missing_punch_in' ||
    regForm.type === 'missing_punch_out' ||
    regForm.type === 'missing_both';

  const handleSubmitRegularization = useCallback(async () => {
    if (!selectedDateStr) return;
    setRegError(null);
    setRegSubmitting(true);
    try {
      const payload = {
        date: selectedDateStr,
        type: regForm.type,
        reason: regForm.reason.trim(),
      };
      if (needsTimeInputs) {
        if (regForm.requestedCheckIn) payload.requestedCheckIn = regForm.requestedCheckIn;
        if (regForm.requestedCheckOut) payload.requestedCheckOut = regForm.requestedCheckOut;
      }
      await tenantApi.createRegularization(payload);
      setRegDialogOpen(false);
      setRegForm({ type: 'missing_punch_in', reason: '', requestedCheckIn: '', requestedCheckOut: '' });
      loadDayData(selectedDate);
    } catch (e) {
      setRegError(e?.response?.data?.message || e?.message || 'Failed to submit');
    } finally {
      setRegSubmitting(false);
    }
  }, [selectedDateStr, regForm, needsTimeInputs, loadDayData]);


  return (
    <div className="flex flex-col min-h-[calc(100vh-6rem)]">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-foreground">My Attendance</h1>
        <p className="text-muted-foreground mt-1">
          Working days, leave, overrides and punches. Select a day to view details or request regularization.
        </p>
      </div>

      {error && (
        <Card className="p-4 border-destructive/50 bg-destructive/5 mb-4">
          <p className="text-sm text-destructive">{error}</p>
        </Card>
      )}

      {loading ? (
        <div className="flex-1 flex items-center justify-center py-24">
          <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-5 gap-6 min-h-0">
          {/* Left: Summary + Calendar */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            {summary && (
              <div className="grid grid-cols-4 gap-2">
                <Card className="p-2 flex items-center gap-1.5">
                  <Briefcase className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="text-xs font-medium tabular-nums">{summary.workingDays ?? 0}</span>
                </Card>
                <Card className="p-2 flex items-center gap-1.5">
                  <span className={cn('w-2.5 h-2.5 rounded-full shrink-0', STATUS_CONFIG.present.dot)} />
                  <span className="text-xs font-medium tabular-nums">{summary.present ?? 0}</span>
                </Card>
                <Card className="p-2 flex items-center gap-1.5">
                  <span className={cn('w-2.5 h-2.5 rounded-full shrink-0', STATUS_CONFIG.absent.dot)} />
                  <span className="text-xs font-medium tabular-nums">{summary.absent ?? 0}</span>
                </Card>
                <Card className="p-2 flex items-center gap-1.5">
                  <Umbrella className="h-4 w-4 text-amber-500 shrink-0" />
                  <span className="text-xs font-medium tabular-nums">{summary.leave ?? 0}</span>
                </Card>
              </div>
            )}
            <Card className="p-4 flex-1 flex flex-col min-h-0">
              <h2 className="text-lg font-semibold text-foreground flex items-center gap-2 mb-3">
                <CalendarDays size={20} />
                {format(month, 'MMMM yyyy')}
              </h2>
              <div className="flex-1 overflow-auto">
                <Calendar
                  mode="single"
                  selected={selectedDate ?? undefined}
                  onSelect={handleDaySelect}
                  defaultMonth={month}
                  month={month}
                  onMonthChange={setMonth}
                  showOutsideDays
                  modifiers={modifiers}
                  modifiersClassNames={modifiersClassNames}
                  className={cn(
                    'rounded-lg border-0 p-0',
                    'min-w-[260px] max-w-full',
                    '[--cell-size:clamp(2rem,4vw,2.75rem)]'
                  )}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-3 text-center">
                Leave → Override → Holiday → Schedule → Punch
              </p>
            </Card>
          </div>

          {/* Right: Day view */}
          <div className="lg:col-span-3 flex flex-col min-h-0">
            <Card className="p-5 flex-1 flex flex-col min-h-0 overflow-auto">
              {!selectedDate ? (
                <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
                  Select a day from the calendar
                </div>
              ) : dayViewLoading ? (
                <div className="flex-1 flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl font-semibold text-foreground">
                      {format(selectedDate, 'EEEE, MMM d, yyyy')}
                    </h3>
                    {selectedDay?.status && (
                      <span
                        className={cn(
                          'inline-block px-2.5 py-1 rounded-md text-sm font-medium',
                          getStatusConfig(selectedDay.status).class
                        )}
                      >
                        {getStatusConfig(selectedDay.status).label}
                      </span>
                    )}
                    {selectedDay?.isOverridden && selectedDay?.overrideStatus && (
                      <span className="inline-block px-2 py-0.5 rounded text-xs bg-violet-500/20 text-violet-800 dark:text-violet-200 border border-violet-400/50">
                        Override: {selectedDay.overrideStatus}
                      </span>
                    )}
                    {selectedDay?.holidayName && (
                      <span className="text-sm text-rose-600 dark:text-rose-400">{selectedDay.holidayName}</span>
                    )}
                  </div>

                  {selectedDay?.leaveSnapshot && (
                    <Card className="p-3 border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-900/20">
                      <p className="text-xs font-medium text-amber-800 dark:text-amber-200 mb-0.5">Leave</p>
                      <p className="text-sm text-foreground">
                        {selectedDay.leaveSnapshot.leaveTypeName ?? 'Leave'}
                        {selectedDay.leaveSnapshot.duration ? ` · ${selectedDay.leaveSnapshot.duration}` : ''}
                      </p>
                    </Card>
                  )}

                  {dayAttendance?.checkInTime && (
                    <div className="flex items-center gap-3 text-sm">
                      <Clock size={18} className="text-muted-foreground" />
                      <span>
                        Check-in: {format(new Date(dayAttendance.checkInTime), 'HH:mm')}
                        {dayAttendance.checkOutTime &&
                          ` · Check-out: ${format(new Date(dayAttendance.checkOutTime), 'HH:mm')}`}
                      </span>
                    </div>
                  )}
                  {dayAttendance?.totalWorkMinutes != null && dayAttendance.totalWorkMinutes > 0 && (
                    <p className="text-sm text-muted-foreground">
                      Total work: {Math.floor(dayAttendance.totalWorkMinutes / 60)}h {dayAttendance.totalWorkMinutes % 60}m
                      {dayAttendance.lateMinutes > 0 && (
                        <span className="text-amber-600 dark:text-amber-400 ml-2">Late: {dayAttendance.lateMinutes}m</span>
                      )}
                      {dayAttendance.earlyExitMinutes > 0 && (
                        <span className="text-orange-600 dark:text-orange-400 ml-2">
                          Early exit: {dayAttendance.earlyExitMinutes}m
                        </span>
                      )}
                      {dayAttendance.overtimeMinutes > 0 && (
                        <span className="text-green-600 dark:text-green-400 ml-2">OT: {dayAttendance.overtimeMinutes}m</span>
                      )}
                    </p>
                  )}

                  <div>
                    <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                      <LogIn size={16} />
                      Punch timeline
                    </h4>
                    {dayPunches.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No punches for this day.</p>
                    ) : (
                      <ul className="space-y-2">
                        {dayPunches.map((p) => (
                          <li
                            key={p._id}
                            className={cn(
                              'flex items-center gap-3 rounded-lg border p-3 text-sm',
                              p.type === 'check_in'
                                ? 'border-emerald-200 bg-emerald-50/50 dark:bg-emerald-900/20'
                                : 'border-slate-200 bg-slate-50/50 dark:bg-slate-900/20'
                            )}
                          >
                            {p.type === 'check_in' ? (
                              <LogIn size={18} className="text-emerald-600 shrink-0" />
                            ) : (
                              <LogOut size={18} className="text-slate-600 shrink-0" />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-foreground">
                                {p.type === 'check_in' ? 'Check in' : 'Check out'} —{' '}
                                {format(new Date(p.timestampUTC), 'HH:mm:ss')}
                              </p>
                              {p.source && (
                                <p className="text-xs text-muted-foreground capitalize">{p.source}</p>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Regularization */}
                  <div>
                    <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                      <FileEdit size={16} />
                      Regularization
                    </h4>
                    {regularizations.length > 0 && (
                      <ul className="space-y-2 mb-3">
                        {regularizations.map((r) => (
                          <li
                            key={r._id}
                            className={cn(
                              'flex items-center justify-between gap-2 rounded-lg border p-3 text-sm',
                              r.status === 'approved' && 'border-green-200 bg-green-50/50 dark:bg-green-900/20',
                              r.status === 'rejected' && 'border-red-200 bg-red-50/50 dark:bg-red-900/20',
                              r.status === 'pending' && 'border-amber-200 bg-amber-50/50 dark:bg-amber-900/20'
                            )}
                          >
                            <div>
                              <p className="font-medium text-foreground capitalize">
                                {REGULARIZATION_TYPES.find((t) => t.value === r.type)?.label ?? r.type}
                              </p>
                              {r.reason && <p className="text-xs text-muted-foreground mt-0.5">{r.reason}</p>}
                              {r.requestedCheckIn && (
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  Requested: {format(new Date(r.requestedCheckIn), 'HH:mm')}
                                  {r.requestedCheckOut && ` – ${format(new Date(r.requestedCheckOut), 'HH:mm')}`}
                                </p>
                              )}
                            </div>
                            <span
                              className={cn(
                                'text-xs font-medium px-2 py-0.5 rounded',
                                r.status === 'approved' && 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200',
                                r.status === 'rejected' && 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
                                r.status === 'pending' && 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
                              )}
                            >
                              {r.status}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <Dialog open={regDialogOpen} onOpenChange={setRegDialogOpen}>
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-2"
                          disabled={hasPendingReg || ['leave', 'holiday', 'weekly_off'].includes(selectedDay?.status)}
                        >
                          <FileEdit size={16} />
                          {hasPendingReg ? 'Pending request' : 'Request regularization'}
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                          <DialogTitle>Request regularization</DialogTitle>
                          <p className="text-sm text-muted-foreground">
                            {selectedDateStr && format(new Date(selectedDateStr + 'T12:00:00'), 'EEEE, MMM d')}
                          </p>
                        </DialogHeader>
                        <div className="grid gap-4 py-2">
                          <div className="grid gap-2">
                            <Label>Type</Label>
                            <Select
                              value={regForm.type}
                              onValueChange={(v) =>
                                setRegForm((p) => ({ ...p, type: v }))
                              }
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {REGULARIZATION_TYPES.map((t) => (
                                  <SelectItem key={t.value} value={t.value}>
                                    {t.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          {needsTimeInputs && (
                            <div className="grid grid-cols-2 gap-3">
                              <div className="grid gap-2">
                                <Label>Check-in (HH:mm)</Label>
                                <Input
                                  placeholder="09:00"
                                  value={regForm.requestedCheckIn}
                                  onChange={(e) =>
                                    setRegForm((p) => ({ ...p, requestedCheckIn: e.target.value }))
                                  }
                                />
                              </div>
                              <div className="grid gap-2">
                                <Label>Check-out (HH:mm)</Label>
                                <Input
                                  placeholder="18:00"
                                  value={regForm.requestedCheckOut}
                                  onChange={(e) =>
                                    setRegForm((p) => ({ ...p, requestedCheckOut: e.target.value }))
                                  }
                                />
                              </div>
                            </div>
                          )}
                          <div className="grid gap-2">
                            <Label>Reason</Label>
                            <Input
                              placeholder="Brief reason for regularization"
                              value={regForm.reason}
                              onChange={(e) => setRegForm((p) => ({ ...p, reason: e.target.value }))}
                            />
                          </div>
                          {regError && (
                            <p className="text-sm text-destructive">{regError}</p>
                          )}
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setRegDialogOpen(false)}>
                            Cancel
                          </Button>
                          <Button
                            onClick={handleSubmitRegularization}
                            disabled={regSubmitting}
                            className="gap-2"
                          >
                            {regSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                            Submit request
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
