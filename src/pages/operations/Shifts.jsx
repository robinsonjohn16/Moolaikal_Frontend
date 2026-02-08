import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import * as tenantApi from '@/services/tenantApi';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Clock,
  Plus,
  Edit3,
  Trash2,
  Sun,
  Moon,
  Search,
  Loader2,
  CalendarOff,
  CalendarCheck,
} from 'lucide-react';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { DatePicker } from '@/components/ui/date-picker';
import { Badge } from '@/components/ui/badge';
const WEEKDAYS = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
];

function formatDate(d) {
  if (!d) return '—';
  const date = new Date(d);
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatTime(str) {
  if (!str) return '—';
  return str;
}

export default function Shifts() {
  const navigate = useNavigate();
  const { user, isTenant } = useAuth();
  const organizationId = user?.organizationId || user?.organization?._id;

  const canManage = isTenant && ['admin', 'hr', 'manager'].includes(user?.role);

  // —— Work Schedules ——
  const [workSchedules, setWorkSchedules] = useState([]);
  const [workSchedulePagination, setWorkSchedulePagination] = useState({});
  const [scheduleLoading, setScheduleLoading] = useState(true);
  const [scheduleSearch, setScheduleSearch] = useState('');
  const [deleteScheduleId, setDeleteScheduleId] = useState(null);

  // —— Holidays ——
  const [holidays, setHolidays] = useState([]);
  const [holidayPagination, setHolidayPagination] = useState({});
  const [holidayYear, setHolidayYear] = useState(new Date().getFullYear());
  const [holidayLoading, setHolidayLoading] = useState(true);
  const [showHolidayDialog, setShowHolidayDialog] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState(null);
  const [holidayForm, setHolidayForm] = useState({
    name: '',
    date: '',
    optional: false,
    appliesTo: 'organization',
    targetId: '',
  });
  const [holidaySaveLoading, setHolidaySaveLoading] = useState(false);
  const [holidaySaveError, setHolidaySaveError] = useState(null);
  const [deleteHolidayId, setDeleteHolidayId] = useState(null);

  // —— Work Day Overrides ——
  const [overrides, setOverrides] = useState([]);
  const [overridePagination, setOverridePagination] = useState({});
  const [overrideLoading, setOverrideLoading] = useState(true);
  const [showOverrideDialog, setShowOverrideDialog] = useState(false);
  const [editingOverride, setEditingOverride] = useState(null);
  const [overrideForm, setOverrideForm] = useState({
    date: '',
    status: 'off',
    reason: '',
    appliesTo: 'organization',
    targetId: '',
  });
  const [overrideSaveLoading, setOverrideSaveLoading] = useState(false);
  const [overrideSaveError, setOverrideSaveError] = useState(null);
  const [deleteOverrideId, setDeleteOverrideId] = useState(null);

  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);

  const fetchDepartments = useCallback(async () => {
    if (!organizationId) return;
    try {
      const data = await tenantApi.getDepartments({ organizationId });
      setDepartments(data?.departments || []);
    } catch {
      setDepartments([]);
    }
  }, [organizationId]);

  const fetchUsers = useCallback(async () => {
    if (!organizationId) return;
    try {
      const data = await tenantApi.getUsers({ limit: 500 });
      setUsers(data?.users || data?.data?.users || []);
    } catch {
      setUsers([]);
    }
  }, [organizationId]);

  const fetchWorkSchedules = useCallback(async () => {
    if (!organizationId) return;
    setScheduleLoading(true);
    try {
      const data = await tenantApi.getWorkSchedules({
        organizationId,
        page: 1,
        limit: 100,
      });
      setWorkSchedules(data?.workSchedules || []);
      setWorkSchedulePagination(data?.pagination || {});
    } catch (e) {
      setWorkSchedules([]);
      setWorkSchedulePagination({});
    } finally {
      setScheduleLoading(false);
    }
  }, [organizationId]);

  const fetchHolidays = useCallback(async () => {
    if (!organizationId) return;
    setHolidayLoading(true);
    try {
      const data = await tenantApi.getHolidays({
        organizationId,
        year: holidayYear,
        page: 1,
        limit: 100,
      });
      setHolidays(data?.holidays || []);
      setHolidayPagination(data?.pagination || {});
    } catch (e) {
      setHolidays([]);
      setHolidayPagination({});
    } finally {
      setHolidayLoading(false);
    }
  }, [organizationId, holidayYear]);

  const fetchOverrides = useCallback(async () => {
    if (!organizationId) return;
    setOverrideLoading(true);
    try {
      const data = await tenantApi.getWorkDayOverrides({
        organizationId,
        page: 1,
        limit: 100,
      });
      setOverrides(data?.workDayOverrides || []);
      setOverridePagination(data?.pagination || {});
    } catch (e) {
      setOverrides([]);
      setOverridePagination({});
    } finally {
      setOverrideLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    fetchDepartments();
    fetchUsers();
  }, [fetchDepartments, fetchUsers]);

  useEffect(() => {
    fetchWorkSchedules();
  }, [fetchWorkSchedules]);

  useEffect(() => {
    fetchHolidays();
  }, [fetchHolidays]);

  useEffect(() => {
    fetchOverrides();
  }, [fetchOverrides]);

  const filteredSchedules = workSchedules.filter((s) => {
    if (!scheduleSearch) return true;
    const t = scheduleSearch.toLowerCase();
    const target = s.appliesTo === 'organization' ? 'Organization' : departments.find((d) => d._id === s.targetId)?.name || users.find((u) => u._id === s.targetId)?.name || s.targetId;
    return String(target).toLowerCase().includes(t) || s.schedule?.startTime?.toLowerCase().includes(t) || s.schedule?.endTime?.toLowerCase().includes(t);
  });

  const confirmDeleteSchedule = async () => {
    if (!deleteScheduleId) return;
    try {
      await tenantApi.deleteWorkSchedule(deleteScheduleId);
      setDeleteScheduleId(null);
      fetchWorkSchedules();
    } catch (e) {
      setScheduleSaveError(e?.message || 'Failed to delete.');
    }
  };

  const openHolidayCreate = () => {
    setEditingHoliday(null);
    setHolidayForm({
      name: '',
      date: '',
      optional: false,
      appliesTo: 'organization',
      targetId: organizationId,
    });
    setHolidaySaveError(null);
    setShowHolidayDialog(true);
  };

  const openHolidayEdit = (h) => {
    setEditingHoliday(h);
    setHolidayForm({
      name: h.name || '',
      date: h.date ? new Date(h.date).toISOString().slice(0, 10) : '',
      optional: h.optional ?? false,
      appliesTo: h.appliesTo || 'organization',
      targetId: h.targetId || organizationId,
    });
    setHolidaySaveError(null);
    setShowHolidayDialog(true);
  };

  const saveHoliday = async () => {
    setHolidaySaveError(null);
    const targetId = holidayForm.appliesTo === 'organization' ? organizationId : holidayForm.targetId;
    if (!holidayForm.name?.trim()) {
      setHolidaySaveError('Holiday name is required.');
      return;
    }
    if (!holidayForm.date) {
      setHolidaySaveError('Date is required.');
      return;
    }
    setHolidaySaveLoading(true);
    try {
      const body = {
        organizationId,
        name: holidayForm.name.trim(),
        date: holidayForm.date,
        year: new Date(holidayForm.date).getFullYear(),
        optional: holidayForm.optional,
        appliesTo: holidayForm.appliesTo,
        targetId,
      };
      if (editingHoliday) {
        await tenantApi.updateHoliday(editingHoliday._id, {
          name: body.name,
          date: body.date,
          year: body.year,
          optional: body.optional,
        });
      } else {
        await tenantApi.createHoliday(body);
      }
      setShowHolidayDialog(false);
      fetchHolidays();
    } catch (e) {
      setHolidaySaveError(e?.message || 'Failed to save holiday.');
    } finally {
      setHolidaySaveLoading(false);
    }
  };

  const confirmDeleteHoliday = async () => {
    if (!deleteHolidayId) return;
    try {
      await tenantApi.deleteHoliday(deleteHolidayId);
      setDeleteHolidayId(null);
      fetchHolidays();
    } catch (e) {
      setHolidaySaveError(e?.message || 'Failed to delete.');
    }
  };

  const openOverrideCreate = () => {
    setEditingOverride(null);
    setOverrideForm({
      date: '',
      status: 'off',
      reason: '',
      appliesTo: 'organization',
      targetId: organizationId,
    });
    setOverrideSaveError(null);
    setShowOverrideDialog(true);
  };

  const openOverrideEdit = (o) => {
    setEditingOverride(o);
    setOverrideForm({
      date: o.date ? new Date(o.date).toISOString().slice(0, 10) : '',
      status: o.status || 'off',
      reason: o.reason || '',
      appliesTo: o.appliesTo || 'organization',
      targetId: o.targetId || organizationId,
    });
    setOverrideSaveError(null);
    setShowOverrideDialog(true);
  };

  const saveOverride = async () => {
    setOverrideSaveError(null);
    const targetId = overrideForm.appliesTo === 'organization' ? organizationId : overrideForm.targetId;
    if (!overrideForm.date) {
      setOverrideSaveError('Date is required.');
      return;
    }
    setOverrideSaveLoading(true);
    try {
      const body = {
        organizationId,
        date: overrideForm.date,
        status: overrideForm.status,
        reason: overrideForm.reason || undefined,
        appliesTo: overrideForm.appliesTo,
        targetId,
      };
      if (editingOverride) {
        await tenantApi.updateWorkDayOverride(editingOverride._id, {
          date: body.date,
          status: body.status,
          reason: body.reason,
        });
      } else {
        await tenantApi.createWorkDayOverride(body);
      }
      setShowOverrideDialog(false);
      fetchOverrides();
    } catch (e) {
      setOverrideSaveError(e?.message || 'Failed to save override.');
    } finally {
      setOverrideSaveLoading(false);
    }
  };

  const confirmDeleteOverride = async () => {
    if (!deleteOverrideId) return;
    try {
      await tenantApi.deleteWorkDayOverride(deleteOverrideId);
      setDeleteOverrideId(null);
      fetchOverrides();
    } catch (e) {
      setOverrideSaveError(e?.message || 'Failed to delete.');
    }
  };

  const toId = (x) => (x?.toString ? x.toString() : x);
  const hasOrgSchedule = workSchedules.some(
    (s) => s.appliesTo === 'organization' && toId(s.targetId) === toId(organizationId)
  );
  const departmentsWithoutSchedule =
    canManage && departments.length > 0
      ? departments.filter(
          (d) =>
            !workSchedules.some(
              (s) => s.appliesTo === 'department' && toId(s.targetId) === toId(d._id)
            )
        )
      : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Shift Management</h1>
          <p className="text-muted-foreground mt-1">
            Work schedules, holidays, and day-override rules
          </p>
        </div>
      </div>

      {canManage && !hasOrgSchedule && (
        <Alert variant="destructive">
          <AlertTitle>Organization schedule missing</AlertTitle>
          <AlertDescription>
            No work schedule is set at organization level. Add an organization-level schedule so all users have a default. Without it, only users or departments with their own schedule will have working days.
          </AlertDescription>
        </Alert>
      )}

      {canManage && departmentsWithoutSchedule.length > 0 && (
        <Alert>
          <AlertTitle>Departments without a schedule</AlertTitle>
          <AlertDescription>
            {departmentsWithoutSchedule.length} department(s) have no work schedule:{' '}
            {departmentsWithoutSchedule.map((d) => d.name).join(', ')}. They will fall back to the organization schedule if set.
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="schedules" className="space-y-4">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="schedules" className="gap-2">
            <Clock size={16} />
            Work Schedules
          </TabsTrigger>
          <TabsTrigger value="holidays" className="gap-2">
            <CalendarOff size={16} />
            Holidays
          </TabsTrigger>
          <TabsTrigger value="overrides" className="gap-2">
            <CalendarCheck size={16} />
            Day Overrides
          </TabsTrigger>
        </TabsList>

        {/* —— Work Schedules Tab —— */}
        <TabsContent value="schedules" className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative max-w-sm flex-1">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search schedules..."
                value={scheduleSearch}
                onChange={(e) => setScheduleSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            {canManage && (
              <Button className="gap-2" onClick={() => navigate('/operations/shifts/new')}>
                <Plus size={18} />
                Create Schedule
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {scheduleLoading ? (
              <div className="col-span-full flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredSchedules.length === 0 ? (
              <Card className="col-span-full p-8 text-center text-muted-foreground">
                No work schedules. {canManage && 'Create one to get started.'}
              </Card>
            ) : (
              filteredSchedules.map((s) => {
                const isNight = s.schedule?.isNightShift;
                const Icon = isNight ? Moon : Sun;
                return (
                  <Card key={s._id} className="p-5">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-lg ${isNight ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                          <Icon size={22} />
                        </div>
                        <div>
                          <h3 className="font-semibold text-foreground">
                            {formatTime(s.schedule?.startTime)} – {formatTime(s.schedule?.endTime)}
                          </h3>
                          <Badge variant="outline" className="mt-1">
                            {s.appliesTo}
                          </Badge>
                        </div>
                      </div>
                      {canManage && (
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" onClick={() => navigate(`/operations/shifts/${s._id}/edit`)}>
                            <Edit3 size={14} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteScheduleId(s._id)}
                          >
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      )}
                    </div>
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Break</span>
                        <span className="font-medium">{s.schedule?.breakMinutes ?? 60} min</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Effective</span>
                        <span className="font-medium">{formatDate(s.effectiveFrom)}</span>
                      </div>
                      <div className="pt-2 border-t">
                        <p className="text-xs text-muted-foreground mb-1">Day rules</p>
                        {Array.isArray(s.schedule?.weeklyRules) && s.schedule.weeklyRules.length > 0 ? (
                          <div className="flex gap-1 flex-wrap">
                            {WEEKDAYS.map((d) => {
                              const rule = s.schedule.weeklyRules.find((r) => Number(r.weekday) === d.value);
                              const type = rule?.type ?? 'off';
                              const isAlt = type === 'alternate';
                              const isWork = type === 'working';
                              return (
                                <div
                                  key={d.value}
                                  className={`w-8 h-8 rounded text-xs font-medium flex items-center justify-center ${
                                    isWork ? 'bg-emerald-500/20 text-emerald-800' : isAlt ? 'bg-sky-500/20 text-sky-800' : 'bg-muted text-muted-foreground'
                                  }`}
                                  title={rule?.type === 'alternate' && rule?.weeks?.length ? `${d.label} weeks ${(rule.weeks || []).join(',')}` : d.label}
                                >
                                  {isWork ? 'W' : isAlt ? 'A' : '—'}
                                </div>
                              );
                            })}
                          </div>
                        ) : s.schedule?.workingPattern?.type === 'weekly' ? (
                          <div className="flex gap-1">
                            {WEEKDAYS.map((d) => {
                              const active = (s.schedule?.workingPattern?.weeklyDays || []).includes(d.value);
                              return (
                                <div
                                  key={d.value}
                                  className={`w-8 h-8 rounded text-xs font-medium flex items-center justify-center ${
                                    active ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                                  }`}
                                >
                                  {d.label.charAt(0)}
                                </div>
                              );
                            })}
                          </div>
                        ) : s.schedule?.workingPattern?.type === 'alternate' ? (
                          <p className="text-xs text-foreground">
                            Alternate (legacy)
                          </p>
                        ) : s.schedule?.workingPattern?.type === 'custom' ? (
                          <p className="text-xs text-foreground">
                            Custom cycle (legacy)
                          </p>
                        ) : (
                          <div className="flex gap-1">
                            {WEEKDAYS.map((d) => (
                              <div key={d.value} className="w-8 h-8 rounded text-xs font-medium flex items-center justify-center bg-muted text-muted-foreground">
                                {d.label.charAt(0)}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        </TabsContent>

        {/* —— Holidays Tab —— */}
        <TabsContent value="holidays" className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Label className="text-muted-foreground">Year</Label>
              <Select value={String(holidayYear)} onValueChange={(v) => setHolidayYear(Number(v))}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[holidayYear - 1, holidayYear, holidayYear + 1].map((y) => (
                    <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {canManage && (
              <Button className="gap-2" onClick={openHolidayCreate}>
                <Plus size={18} />
                Add Holiday
              </Button>
            )}
          </div>

          {holidayLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Optional</TableHead>
                    <TableHead>Applies to</TableHead>
                    {canManage && <TableHead className="w-[100px]">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {holidays.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={canManage ? 5 : 4} className="text-center text-muted-foreground py-8">
                        No holidays for {holidayYear}.
                      </TableCell>
                    </TableRow>
                  ) : (
                    holidays.map((h) => (
                      <TableRow key={h._id}>
                        <TableCell className="font-medium">{h.name}</TableCell>
                        <TableCell>{formatDate(h.date)}</TableCell>
                        <TableCell>{h.optional ? 'Yes' : 'No'}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{h.appliesTo}</Badge>
                        </TableCell>
                        {canManage && (
                          <TableCell>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="icon" onClick={() => openHolidayEdit(h)}>
                                <Edit3 size={14} />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive"
                                onClick={() => setDeleteHolidayId(h._id)}
                              >
                                <Trash2 size={14} />
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>

        {/* —— Day Overrides Tab —— */}
        <TabsContent value="overrides" className="space-y-4">
          {canManage && (
            <Button className="gap-2" onClick={openOverrideCreate}>
              <Plus size={18} />
              Add Day Override
            </Button>
          )}

          {overrideLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Applies to</TableHead>
                    {canManage && <TableHead className="w-[100px]">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {overrides.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={canManage ? 5 : 4} className="text-center text-muted-foreground py-8">
                        No day overrides.
                      </TableCell>
                    </TableRow>
                  ) : (
                    overrides.map((o) => (
                      <TableRow key={o._id}>
                        <TableCell className="font-medium">{formatDate(o.date)}</TableCell>
                        <TableCell>
                          <Badge variant={o.status === 'working' ? 'default' : 'secondary'}>
                            {o.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{o.reason || '—'}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{o.appliesTo}</Badge>
                        </TableCell>
                        {canManage && (
                          <TableCell>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="icon" onClick={() => openOverrideEdit(o)}>
                                <Edit3 size={14} />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive"
                                onClick={() => setDeleteOverrideId(o._id)}
                              >
                                <Trash2 size={14} />
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* —— Holiday Dialog —— */}
      <Dialog open={showHolidayDialog} onOpenChange={setShowHolidayDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingHoliday ? 'Edit Holiday' : 'Add Holiday'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {holidaySaveError && <p className="text-sm text-destructive">{holidaySaveError}</p>}
            <div className="space-y-2">
              <Label>Name</Label>
              <Input
                value={holidayForm.name}
                onChange={(e) => setHolidayForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. Republic Day"
              />
            </div>
            <div className="space-y-2">
              <Label>Date</Label>
              <DatePicker
                value={holidayForm.date}
                onChange={(v) => setHolidayForm((prev) => ({ ...prev, date: v }))}
                placeholder="Pick date"
              />
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="opt"
                checked={holidayForm.optional}
                onCheckedChange={(c) => setHolidayForm((prev) => ({ ...prev, optional: !!c }))}
              />
              <Label htmlFor="opt">Optional holiday</Label>
            </div>
            {!editingHoliday && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Applies to</Label>
                  <Select
                    value={holidayForm.appliesTo}
                    onValueChange={(v) =>
                      setHolidayForm((prev) => ({
                        ...prev,
                        appliesTo: v,
                        targetId: v === 'organization' ? organizationId : departments[0]?._id,
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="organization">Organization</SelectItem>
                      <SelectItem value="department">Department</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {holidayForm.appliesTo === 'department' && (
                  <div className="space-y-2">
                    <Label>Department</Label>
                    <Select
                      value={holidayForm.targetId}
                      onValueChange={(v) => setHolidayForm((prev) => ({ ...prev, targetId: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {departments.map((d) => (
                          <SelectItem key={d._id} value={d._id}>{d.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowHolidayDialog(false)}>Cancel</Button>
            <Button onClick={saveHoliday} disabled={holidaySaveLoading}>
              {holidaySaveLoading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              {editingHoliday ? 'Update' : 'Add'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* —— Override Dialog —— */}
      <Dialog open={showOverrideDialog} onOpenChange={setShowOverrideDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingOverride ? 'Edit Day Override' : 'Add Day Override'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {overrideSaveError && <p className="text-sm text-destructive">{overrideSaveError}</p>}
            <div className="space-y-2">
              <Label>Date</Label>
              <DatePicker
                value={overrideForm.date}
                onChange={(v) => setOverrideForm((prev) => ({ ...prev, date: v }))}
                placeholder="Pick date"
              />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={overrideForm.status}
                onValueChange={(v) => setOverrideForm((prev) => ({ ...prev, status: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="working">Working</SelectItem>
                  <SelectItem value="off">Off</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Reason (optional)</Label>
              <Input
                value={overrideForm.reason}
                onChange={(e) => setOverrideForm((prev) => ({ ...prev, reason: e.target.value }))}
                placeholder="e.g. Swap Saturday"
              />
            </div>
            {!editingOverride && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Applies to</Label>
                  <Select
                    value={overrideForm.appliesTo}
                    onValueChange={(v) =>
                      setOverrideForm((prev) => ({
                        ...prev,
                        appliesTo: v,
                        targetId: v === 'organization' ? organizationId : departments[0]?._id,
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="organization">Organization</SelectItem>
                      <SelectItem value="department">Department</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {overrideForm.appliesTo === 'department' && (
                  <div className="space-y-2">
                    <Label>Department</Label>
                    <Select
                      value={overrideForm.targetId}
                      onValueChange={(v) => setOverrideForm((prev) => ({ ...prev, targetId: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {departments.map((d) => (
                          <SelectItem key={d._id} value={d._id}>{d.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowOverrideDialog(false)}>Cancel</Button>
            <Button onClick={saveOverride} disabled={overrideSaveLoading}>
              {overrideSaveLoading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              {editingOverride ? 'Update' : 'Add'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmations */}
      <AlertDialog open={!!deleteScheduleId} onOpenChange={(o) => !o && setDeleteScheduleId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete work schedule?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteSchedule} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteHolidayId} onOpenChange={(o) => !o && setDeleteHolidayId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete holiday?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteHoliday} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteOverrideId} onOpenChange={(o) => !o && setDeleteOverrideId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete day override?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteOverride} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
