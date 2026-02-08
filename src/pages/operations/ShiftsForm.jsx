import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import * as tenantApi from '@/services/tenantApi';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import { GeofencePicker } from '@/components/GeofencePicker';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ArrowLeft, Loader2, HelpCircle } from 'lucide-react';

const WEEKDAYS = [
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
];

const defaultWeeklyRules = () =>
  WEEKDAYS.map((d) => ({
    weekday: d.value,
    type: d.value >= 1 && d.value <= 5 ? 'working' : 'off',
    weeks: undefined,
  }));

const initialForm = {
  appliesTo: 'department',
  targetId: '',
  effectiveFrom: '',
  effectiveTo: '',
  startTime: '09:00',
  endTime: '18:00',
  breakMinutes: 60,
  isNightShift: false,
  weeklyRules: defaultWeeklyRules(),
  requireGeofence: false,
  geofenceLat: undefined,
  geofenceLng: undefined,
  geofenceRadiusMeters: 100,
  requireSelfie: false,
  attendanceMode: 'auto',
  allowRemote: false,
};

export default function ShiftsForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isTenant } = useAuth();
  const organizationId = user?.organizationId || user?.organization?._id;
  const canManage = isTenant && ['admin', 'hr', 'manager'].includes(user?.role);

  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const getTargetIdOptions = () => {
    if (form.appliesTo === 'organization') return [{ _id: organizationId, name: 'Organization' }];
    if (form.appliesTo === 'department') return departments;
    return users.map((u) => ({ _id: u._id, name: u.name || u.email }));
  };

  const setRuleForWeekday = (weekday, patch) => {
    setForm((prev) => ({
      ...prev,
      weeklyRules: prev.weeklyRules.map((r) =>
        r.weekday === weekday ? { ...r, ...patch } : r
      ),
    }));
  };

  const toggleAlternateWeek = (weekday, weekNum) => {
    setForm((prev) => ({
      ...prev,
      weeklyRules: prev.weeklyRules.map((r) => {
        if (r.weekday !== weekday) return r;
        const weeks = Array.isArray(r.weeks) ? [...r.weeks] : [];
        const idx = weeks.indexOf(weekNum);
        if (idx >= 0) weeks.splice(idx, 1);
        else weeks.push(weekNum);
        weeks.sort((a, b) => a - b);
        return { ...r, weeks: weeks.length ? weeks : undefined };
      }),
    }));
  };

  useEffect(() => {
    if (!organizationId) return;
    (async () => {
      try {
        const [deptRes, userRes] = await Promise.all([
          tenantApi.getDepartments({ organizationId }),
          tenantApi.getUsers({ limit: 500 }),
        ]);
        const depts = deptRes?.departments || [];
        const us = userRes?.users || userRes?.data?.users || [];
        setDepartments(depts);
        setUsers(us);
        if (!id && depts.length > 0) {
          setForm((prev) =>
            prev.appliesTo === 'department' && !prev.targetId
              ? { ...prev, targetId: depts[0]._id }
              : prev
          );
        }
      } catch {
        setDepartments([]);
        setUsers([]);
      }
    })();
  }, [organizationId, id]);

  const loadSchedule = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await tenantApi.getWorkSchedule(id);
      const s = data?.workSchedule;
      if (!s) {
        setError('Schedule not found');
        return;
      }
      const sch = s.schedule || {};
      const ac = s.attendanceControl || {};
      const gf = ac.geofence || {};
      let weeklyRules = defaultWeeklyRules();
      if (Array.isArray(sch.weeklyRules) && sch.weeklyRules.length > 0) {
        weeklyRules = WEEKDAYS.map((d) => {
          const r = sch.weeklyRules.find((x) => Number(x.weekday) === d.value);
          if (r) {
            return {
              weekday: d.value,
              type: r.type === 'working' || r.type === 'off' || r.type === 'alternate' ? r.type : 'off',
              weeks: Array.isArray(r.weeks) ? r.weeks.map((w) => Number(w)).filter((w) => w >= 1 && w <= 5) : undefined,
            };
          }
          return { weekday: d.value, type: 'off', weeks: undefined };
        });
      } else {
        const wp = sch.workingPattern || {};
        if (wp.type === 'weekly' && Array.isArray(wp.weeklyDays)) {
          const workingSet = new Set(wp.weeklyDays.map((x) => Number(x)));
          weeklyRules = WEEKDAYS.map((d) => ({
            weekday: d.value,
            type: workingSet.has(d.value) ? 'working' : 'off',
            weeks: undefined,
          }));
        } else if (wp.type === 'alternate') {
          const altDays = Array.isArray(wp.alternate?.days) ? wp.alternate.days : wp.alternate?.day != null ? [wp.alternate.day] : [];
          const altSet = new Set(altDays.map((x) => Number(x)));
          weeklyRules = WEEKDAYS.map((d) => ({
            weekday: d.value,
            type: altSet.has(d.value) ? 'alternate' : d.value >= 1 && d.value <= 5 ? 'working' : 'off',
            weeks: altSet.has(d.value) ? [1, 3] : undefined,
          }));
        }
      }
      setForm({
        appliesTo: s.appliesTo,
        targetId: s.targetId || '',
        effectiveFrom: s.effectiveFrom ? new Date(s.effectiveFrom).toISOString().slice(0, 10) : '',
        effectiveTo: s.effectiveTo ? new Date(s.effectiveTo).toISOString().slice(0, 10) : '',
        startTime: sch.startTime || '09:00',
        endTime: sch.endTime || '18:00',
        breakMinutes: sch.breakMinutes ?? 60,
        isNightShift: sch.isNightShift ?? false,
        weeklyRules,
        requireGeofence: ac.requireGeofence ?? false,
        geofenceLat: gf.lat,
        geofenceLng: gf.lng,
        geofenceRadiusMeters: gf.radiusMeters ?? 100,
        requireSelfie: ac.requireSelfie ?? false,
        attendanceMode: ac.attendanceMode ?? 'auto',
        allowRemote: ac.allowRemote ?? false,
      });
    } catch (e) {
      setError(e?.message || 'Failed to load schedule');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!canManage) return;
    const targetId = form.appliesTo === 'organization' ? organizationId : form.targetId;
    if (!targetId && form.appliesTo !== 'organization') {
      setError('Please select a target (department or user).');
      return;
    }
    if (!form.effectiveFrom) {
      setError('Effective from date is required.');
      return;
    }
    const hasWorking = form.weeklyRules?.some((r) => r.type === 'working' || (r.type === 'alternate' && Array.isArray(r.weeks) && r.weeks.length > 0));
    if (!hasWorking) {
      setError('Set at least one day as Working or Alternate with weeks.');
      return;
    }
    if (form.requireGeofence && (form.geofenceLat == null || form.geofenceLng == null)) {
      setError('Please set geofence location on the map when geofence is required.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const weeklyRules = (form.weeklyRules || []).map((r) => ({
        weekday: Number(r.weekday),
        type: r.type === 'working' || r.type === 'off' || r.type === 'alternate' ? r.type : 'off',
        weeks: r.type === 'alternate' && Array.isArray(r.weeks) ? r.weeks.map((w) => Number(w)).filter((w) => w >= 1 && w <= 5) : undefined,
      }));
      const attendanceControl = {
        requireGeofence: form.requireGeofence,
        geofence:
          form.requireGeofence && form.geofenceLat != null && form.geofenceLng != null
            ? {
                lat: Number(form.geofenceLat),
                lng: Number(form.geofenceLng),
                radiusMeters: Number(form.geofenceRadiusMeters) || 100,
                strictMode: 'block',
              }
            : undefined,
        requireSelfie: form.requireSelfie,
        attendanceMode: form.attendanceMode,
        allowRemote: form.allowRemote,
      };
      const body = {
        organizationId,
        appliesTo: form.appliesTo,
        targetId,
        effectiveFrom: form.effectiveFrom,
        effectiveTo: form.effectiveTo || undefined,
        schedule: {
          startTime: form.startTime,
          endTime: form.endTime,
          breakMinutes: Number(form.breakMinutes) || 60,
          isNightShift: form.isNightShift,
          weeklyRules,
        },
        attendanceControl,
      };
      if (id) {
        await tenantApi.updateWorkSchedule(id, {
          effectiveFrom: body.effectiveFrom,
          effectiveTo: body.effectiveTo,
          schedule: body.schedule,
          attendanceControl: body.attendanceControl,
        });
      } else {
        await tenantApi.createWorkSchedule(body);
      }
      navigate('/operations/shifts', { replace: true });
    } catch (e) {
      setError(e?.message || 'Failed to save work schedule.');
    } finally {
      setSaving(false);
    }
  };

  if (!canManage) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">You don’t have permission to create or edit schedules.</p>
        <Button variant="outline" onClick={() => navigate('/operations/shifts')}>
          Back to Shift Management
        </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/operations/shifts')}>
          <ArrowLeft size={20} />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            {id ? 'Edit Work Schedule' : 'Create Work Schedule'}
          </h1>
          <p className="text-muted-foreground mt-1">
            Set working days, times, and attendance rules (including geofence)
          </p>
        </div>
      </div>

      {error && (
        <Card className="p-4 border-destructive/50 bg-destructive/5">
          <p className="text-sm text-destructive">{error}</p>
        </Card>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Applies to</Label>
              <Select
                value={form.appliesTo}
                onValueChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    appliesTo: v,
                    targetId:
                      v === 'organization'
                        ? organizationId
                        : v === 'department'
                          ? departments[0]?._id
                          : users[0]?._id,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="organization">Organization</SelectItem>
                  <SelectItem value="department">Department</SelectItem>
                  <SelectItem value="user">User</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {form.appliesTo !== 'organization' && (
              <div className="space-y-2">
                <Label>Target</Label>
                <Select
                  value={form.targetId}
                  onValueChange={(v) => setForm((prev) => ({ ...prev, targetId: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {getTargetIdOptions().map((opt) => (
                      <SelectItem key={opt._id} value={opt._id}>
                        {opt.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Effective from</Label>
              <DatePicker
                value={form.effectiveFrom}
                onChange={(v) => setForm((prev) => ({ ...prev, effectiveFrom: v }))}
                placeholder="Pick start date"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-1">
                <Label>Effective to (optional)</Label>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <HelpCircle className="h-4 w-4 text-muted-foreground shrink-0" />
                  </TooltipTrigger>
                  <TooltipContent side="right" className="max-w-xs">
                    Leave empty for ongoing. Set when this schedule should stop (e.g. end of contract).
                  </TooltipContent>
                </Tooltip>
              </div>
              <DatePicker
                value={form.effectiveTo}
                onChange={(v) => setForm((prev) => ({ ...prev, effectiveTo: v }))}
                placeholder="No end date"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Start time</Label>
              <Input
                type="time"
                value={form.startTime}
                onChange={(e) => setForm((prev) => ({ ...prev, startTime: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>End time</Label>
              <Input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm((prev) => ({ ...prev, endTime: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Break (min)</Label>
              <Input
                type="number"
                min={0}
                value={form.breakMinutes}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, breakMinutes: Number(e.target.value) || 0 }))
                }
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="night"
              checked={form.isNightShift}
              onCheckedChange={(c) => setForm((prev) => ({ ...prev, isNightShift: !!c }))}
            />
            <Label htmlFor="night">Night shift</Label>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-semibold">Day rules</h2>
          <p className="text-sm text-muted-foreground">
            Set each weekday: Working, Off, or Alternate (choose which weeks in the month, e.g. 1st & 3rd Saturday).
          </p>
          <div className="space-y-3">
            {(form.weeklyRules || defaultWeeklyRules()).map((rule) => {
              const day = WEEKDAYS.find((d) => d.value === rule.weekday) || { value: rule.weekday, label: `Day ${rule.weekday}` };
              return (
                <div
                  key={rule.weekday}
                  className="flex flex-wrap items-center gap-3 rounded-lg border p-3"
                >
                  <span className="w-24 font-medium">{day.label}</span>
                  <Select
                    value={rule.type}
                    onValueChange={(v) =>
                      setRuleForWeekday(rule.weekday, {
                        type: v,
                        weeks: v === 'alternate' ? (rule.weeks?.length ? rule.weeks : [1, 3]) : undefined,
                      })
                    }
                  >
                    <SelectTrigger className="w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="working">Working</SelectItem>
                      <SelectItem value="off">Off</SelectItem>
                      <SelectItem value="alternate">Alternate</SelectItem>
                    </SelectContent>
                  </Select>
                  {rule.type === 'alternate' && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">Weeks (1st–5th):</span>
                      {[1, 2, 3, 4, 5].map((w) => (
                        <label key={w} className="flex items-center gap-1">
                          <Checkbox
                            checked={(rule.weeks || []).includes(w)}
                            onCheckedChange={() => toggleAlternateWeek(rule.weekday, w)}
                          />
                          <span className="text-xs">{w}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setForm((prev) => ({ ...prev, weeklyRules: defaultWeeklyRules() }))}
            >
              Mon–Fri working, Sat–Sun off
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  weeklyRules: (prev.weeklyRules || defaultWeeklyRules()).map((r) => ({
                    ...r,
                    type: 'off',
                    weeks: undefined,
                  })),
                }))
              }
            >
              All off
            </Button>
          </div>
        </Card>

        <Card id="attendance-geofence" className="p-6 space-y-4">
          <h2 className="text-lg font-semibold">Attendance control & geofence</h2>
          <p className="text-sm text-muted-foreground">Set location (map), radius, selfie, and attendance mode below.</p>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Checkbox
                id="requireGeofence"
                checked={form.requireGeofence}
                onCheckedChange={(c) => setForm((prev) => ({ ...prev, requireGeofence: !!c }))}
              />
              <Label htmlFor="requireGeofence">Require geofence (location check-in)</Label>
            </div>
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">Map — click to set center; use lat/lng/radius to adjust</Label>
              <GeofencePicker
                lat={form.geofenceLat}
                lng={form.geofenceLng}
                radiusMeters={form.geofenceRadiusMeters}
                onChange={(g) =>
                  setForm((prev) => ({
                    ...prev,
                    geofenceLat: g?.lat,
                    geofenceLng: g?.lng,
                    geofenceRadiusMeters: g?.radiusMeters ?? prev.geofenceRadiusMeters,
                  }))
                }
              />
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="requireSelfie"
                checked={form.requireSelfie}
                onCheckedChange={(c) => setForm((prev) => ({ ...prev, requireSelfie: !!c }))}
              />
              <Label htmlFor="requireSelfie">Require selfie on check-in</Label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="allowRemote"
                checked={form.allowRemote}
                onCheckedChange={(c) => setForm((prev) => ({ ...prev, allowRemote: !!c }))}
              />
              <Label htmlFor="allowRemote">Allow remote (no location required)</Label>
            </div>
            <div className="space-y-2 max-w-xs">
              <Label className="text-xs">Attendance mode</Label>
              <Select
                value={form.attendanceMode}
                onValueChange={(v) => setForm((prev) => ({ ...prev, attendanceMode: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto (no approval)</SelectItem>
                  <SelectItem value="approval">Require approval</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => navigate('/operations/shifts')}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            {id ? 'Update' : 'Create'}
          </Button>
        </div>
      </form>
    </div>
  );
}
