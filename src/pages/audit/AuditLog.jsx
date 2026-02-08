import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import * as tenantApi from '@/services/tenantApi';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import { Filter, ShieldOff, Loader2, ChevronLeft, ChevronRight, FileText } from 'lucide-react';

const MODULES = [
  'auth', 'user', 'organization', 'config', 'field', 'attendance', 'leave', 'payroll', 'department', 'hierarchy', 'shift', 'geofence', 'tenant',
];
const ACTIONS = [
  'login', 'logout', 'create', 'update', 'delete', 'approve', 'reject',
  'user_create', 'user_update', 'user_delete', 'leave_request', 'leave_approve', 'leave_reject',
  'punch_in', 'punch_out', 'config_update', 'department_create', 'department_update',
];

function formatAuditDate(d) {
  if (!d) return '—';
  const date = new Date(d);
  return date.toLocaleString(undefined, {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function getActorDisplay(log) {
  const a = log?.actor;
  if (!a) return '—';
  if (a.tenantUserId?.name) return a.tenantUserId.name;
  if (a.tenantUserId?.email) return a.tenantUserId.email;
  if (a.userId?.name) return a.userId.name;
  if (a.userId?.email) return a.userId.email;
  if (a.email) return a.email;
  return '—';
}

export default function AuditLog() {
  const { user } = useAuth();
  const canViewAudit = !!(user?.canViewAudit && user?.auditEnabled);

  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [actionFilter, setActionFilter] = useState('all');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchLogs = useCallback(async () => {
    if (!canViewAudit) return;
    setLoading(true);
    setError(null);
    try {
      const params = { page: pagination.page, limit: pagination.limit };
      if (actionFilter !== 'all') params.action = actionFilter;
      if (moduleFilter !== 'all') params.module = moduleFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const data = await tenantApi.getAuditLogs(params);
      setLogs(data?.logs ?? []);
      setPagination((prev) => ({
        ...prev,
        ...(data?.pagination ?? {}),
        total: data?.pagination?.total ?? 0,
        pages: data?.pagination?.pages ?? 1,
      }));
    } catch (e) {
      setError(e?.message ?? 'Failed to load audit logs');
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [canViewAudit, pagination.page, pagination.limit, actionFilter, moduleFilter, startDate, endDate]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  if (!canViewAudit) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-4xl font-bold text-foreground">Audit Log</h1>
          <p className="text-muted-foreground mt-2">View system activity and compliance logs</p>
        </div>
        <Card className="p-8 text-center border-amber-200 bg-amber-50/50 dark:bg-amber-900/10 dark:border-amber-800">
          <ShieldOff className="h-12 w-12 text-amber-600 dark:text-amber-400 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-foreground mb-1">Audit log access is not enabled for your account</h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Audit logs are only visible when your organization has audit enabled (by Platform Admin) and your account is allowed to view audit. Contact your administrator if you need access.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <FileText className="h-7 w-7 text-primary" />
          Audit Log
        </h1>
        <p className="text-muted-foreground mt-1">View system activity and compliance logs for your organization.</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Select value={moduleFilter} onValueChange={(v) => { setModuleFilter(v); setPagination((p) => ({ ...p, page: 1 })); }}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Module" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All modules</SelectItem>
            {MODULES.map((m) => (
              <SelectItem key={m} value={m}>{m}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={actionFilter} onValueChange={(v) => { setActionFilter(v); setPagination((p) => ({ ...p, page: 1 })); }}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Action" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All actions</SelectItem>
            {ACTIONS.map((a) => (
              <SelectItem key={a} value={a}>{a}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DatePicker
          placeholder="From"
          value={startDate}
          onChange={(v) => { setStartDate(v); setPagination((p) => ({ ...p, page: 1 })); }}
          className="w-[140px]"
        />
        <DatePicker
          placeholder="To"
          value={endDate}
          onChange={(v) => { setEndDate(v); setPagination((p) => ({ ...p, page: 1 })); }}
          className="w-[140px]"
        />
        <Button variant="outline" size="sm" onClick={() => fetchLogs()} className="gap-2">
          <Filter size={16} />
          Apply
        </Button>
        <span className="text-sm text-muted-foreground ml-auto">
          {pagination.total != null ? `${pagination.total} log${pagination.total !== 1 ? 's' : ''}` : ''}
        </span>
      </div>

      {error && (
        <Card className="p-4 border-destructive/50 bg-destructive/5">
          <p className="text-sm text-destructive">{error}</p>
        </Card>
      )}

      <Card>
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-16 gap-3 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span>Loading audit logs...</span>
            </div>
          ) : logs.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>No audit logs found.</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">User</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Action</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Module</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Target</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Date & Time</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log._id} className="border-b border-border hover:bg-muted/30">
                    <td className="px-6 py-3 text-sm text-foreground">{getActorDisplay(log)}</td>
                    <td className="px-6 py-3 text-sm text-foreground">{log.action ?? '—'}</td>
                    <td className="px-6 py-3 text-sm text-muted-foreground">{log.module ?? '—'}</td>
                    <td className="px-6 py-3 text-sm text-muted-foreground">
                      {log.target?.description || (log.target?.type ? `${log.target.type}` : '—')}
                    </td>
                    <td className="px-6 py-3 text-sm text-muted-foreground">{formatAuditDate(log.timestamp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {!loading && logs.length > 0 && pagination.pages > 1 && (
          <div className="p-4 border-t border-border flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Page {pagination.page} of {pagination.pages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
                className="gap-1"
              >
                <ChevronLeft size={16} />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page >= pagination.pages}
                onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
                className="gap-1"
              >
                Next
                <ChevronRight size={16} />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
