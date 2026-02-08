import { useState, useEffect, useCallback } from 'react';
import * as tenantApi from '@/services/tenantApi';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import {
  CalendarX2,
  Clock,
  FileText,
  Edit3,
  CheckCircle,
  XCircle,
  Inbox,
  User,
  Calendar,
  Loader2,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

const REQUEST_TYPES = {
  leave: { label: 'Leave Request', icon: CalendarX2, color: 'text-green-600', bgColor: 'bg-green-100' },
  edit: { label: 'Edit Request', icon: Edit3, color: 'text-blue-600', bgColor: 'bg-blue-100' },
  field: { label: 'Field Request', icon: FileText, color: 'text-purple-600', bgColor: 'bg-purple-100' },
  regularization: { label: 'Attendance Regularization', icon: Clock, color: 'text-amber-600', bgColor: 'bg-amber-100' },
};

function toLeaveDisplayItem(lr) {
  const name = lr.userId?.name || lr.userId?.email || 'User';
  const typeName = lr.leaveTypeSnapshot?.name || lr.leaveTypeId?.name || 'Leave';
  const start = lr.startDate ? format(typeof lr.startDate === 'string' ? parseISO(lr.startDate) : lr.startDate, 'MMM d, yyyy') : '';
  const end = lr.endDate ? format(typeof lr.endDate === 'string' ? parseISO(lr.endDate) : lr.endDate, 'MMM d, yyyy') : '';
  const days = lr.daysRequested ?? 0;
  const half = lr.isHalfDay ? ` (${lr.halfDaySlot || 'half'} day)` : '';
  const details = `${typeName} - ${start} to ${end} (${days} day(s)${half})`;
  const submittedDate = lr.createdAt ? format(typeof lr.createdAt === 'string' ? parseISO(lr.createdAt) : lr.createdAt, 'MMM d, yyyy HH:mm') : '';
  return {
    id: lr._id,
    _id: lr._id,
    typeKey: 'leave',
    requestType: 'leave',
    employee: name,
    details,
    submittedDate,
    status: lr.status || 'pending',
    reason: lr.reason,
    comments: lr.comments,
  };
}

function toUnlockDisplayItem(ur) {
  const name = ur.userId?.name || ur.userId?.email || 'User';
  const details = `Request edit for "${ur.categoryName}"`;
  const submittedDate = ur.createdAt ? format(typeof ur.createdAt === 'string' ? parseISO(ur.createdAt) : ur.createdAt, 'MMM d, yyyy HH:mm') : '';
  return {
    id: ur._id,
    _id: ur._id,
    typeKey: 'edit',
    requestType: 'unlock',
    employee: name,
    details,
    submittedDate,
    status: ur.status || 'pending',
    reason: ur.reason,
    comments: ur.adminComment,
  };
}

function toFieldDisplayItem(fr) {
  const name = fr.requestedByUserId?.email || 'User';
  const details = `New field: "${fr.field?.label || fr.field?.key || 'Field'}" in "${fr.categoryName}"`;
  const submittedDate = fr.createdAt ? format(typeof fr.createdAt === 'string' ? parseISO(fr.createdAt) : fr.createdAt, 'MMM d, yyyy HH:mm') : '';
  return {
    id: fr._id,
    _id: fr._id,
    typeKey: 'field',
    requestType: 'field',
    employee: name,
    details,
    submittedDate,
    status: fr.status === 'completed' ? 'approved' : fr.status || 'pending',
    reason: fr.field?.reason,
    comments: fr.adminComment,
  };
}

const REG_TYPE_LABELS = {
  missing_punch_in: 'Missing punch in',
  missing_punch_out: 'Missing punch out',
  missing_both: 'Missing both',
  late: 'Late arrival',
  early_exit: 'Early exit',
  wrong_times: 'Wrong times',
  other: 'Other',
};

function toRegularizationDisplayItem(r) {
  const name = r.userId?.name || r.userId?.email || 'User';
  const dateStr = r.date ? format(typeof r.date === 'string' ? parseISO(r.date) : r.date, 'MMM d, yyyy') : '';
  const typeLabel = REG_TYPE_LABELS[r.type] || r.type;
  const details = `${typeLabel} — ${dateStr}${r.reason ? ` · ${r.reason}` : ''}`;
  const submittedDate = r.createdAt ? format(typeof r.createdAt === 'string' ? parseISO(r.createdAt) : r.createdAt, 'MMM d, yyyy HH:mm') : '';
  return {
    id: r._id,
    _id: r._id,
    typeKey: 'regularization',
    requestType: 'regularization',
    employee: name,
    details,
    submittedDate,
    status: r.status || 'pending',
    reason: r.reason,
    comments: r.adminComments,
  };
}

export default function Approvals() {
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [unlockRequests, setUnlockRequests] = useState([]);
  const [fieldRequests, setFieldRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actioningId, setActioningId] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [activeTab, setActiveTab] = useState('pending');
  const [typeFilter, setTypeFilter] = useState('all');

  const [regularizationRequests, setRegularizationRequests] = useState([]);

  const fetchAllRequests = useCallback(async () => {
    setLoading(true);
    try {
      const [leaveRes, unlockRes, fieldRes, regRes] = await Promise.all([
        tenantApi.getLeaveRequests({}).catch(() => ({ leaveRequests: [] })),
        tenantApi.getUnlockRequests({}).catch(() => ({ requests: [] })),
        tenantApi.getFieldRequests({}).catch(() => ({ data: { requests: [] } })),
        tenantApi.getRegularizations({}).catch(() => ({ data: { requests: [] } })),
      ]);
      setLeaveRequests(leaveRes?.leaveRequests ?? []);
      setUnlockRequests(unlockRes?.requests ?? []);
      setFieldRequests(fieldRes?.data?.requests ?? []);
      setRegularizationRequests(regRes?.data?.requests ?? regRes?.requests ?? []);
    } catch (err) {
      console.error('Failed to fetch requests:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllRequests();
  }, [fetchAllRequests]);

  const leaveItems = leaveRequests.map(toLeaveDisplayItem);
  const unlockItems = unlockRequests.map(toUnlockDisplayItem);
  const fieldItems = fieldRequests.map(toFieldDisplayItem);
  const regItems = regularizationRequests.map(toRegularizationDisplayItem);
  const requests = [...leaveItems, ...unlockItems, ...fieldItems, ...regItems];

  const pending = requests.filter((r) => r.status === 'pending').length;
  const approved = requests.filter((r) => r.status === 'approved').length;
  const rejected = requests.filter((r) => r.status === 'rejected').length;

  let filteredRequests = activeTab === 'all'
    ? requests
    : requests.filter((r) => r.status === activeTab);

  if (typeFilter !== 'all') {
    filteredRequests = filteredRequests.filter((r) => r.typeKey === typeFilter);
  }

  const handleApprove = async (req) => {
    setActionError(null);
    if (!req._id || !req.requestType) return;
    setActioningId(req._id);
    try {
      if (req.requestType === 'leave') {
        await tenantApi.approveLeaveRequest(req._id, {});
      } else if (req.requestType === 'unlock') {
        await tenantApi.approveUnlockRequest(req._id);
      } else if (req.requestType === 'field') {
        await tenantApi.approveFieldRequest(req._id);
      } else if (req.requestType === 'regularization') {
        await tenantApi.approveRegularization(req._id, {});
      }
      await fetchAllRequests();
    } catch (err) {
      setActionError(err?.response?.data?.message || err?.message || 'Failed to approve request');
    } finally {
      setActioningId(null);
    }
  };

  const handleReject = async (req) => {
    setActionError(null);
    if (!req._id || !req.requestType) return;
    setActioningId(req._id);
    try {
      if (req.requestType === 'leave') {
        await tenantApi.rejectLeaveRequest(req._id, {});
      } else if (req.requestType === 'unlock') {
        await tenantApi.rejectUnlockRequest(req._id, '');
      } else if (req.requestType === 'field') {
        await tenantApi.rejectFieldRequest(req._id, '');
      } else if (req.requestType === 'regularization') {
        await tenantApi.rejectRegularization(req._id, {});
      }
      await fetchAllRequests();
    } catch (err) {
      setActionError(err?.response?.data?.message || err?.message || 'Failed to reject request');
    } finally {
      setActioningId(null);
    }
  };

  const getStatusConfig = (status) => {
    const configs = {
      pending: { label: 'Pending', class: 'bg-amber-100 text-amber-700 border-amber-200' },
      approved: { label: 'Approved', class: 'bg-green-100 text-green-700 border-green-200' },
      rejected: { label: 'Rejected', class: 'bg-red-100 text-red-700 border-red-200' },
      cancelled: { label: 'Cancelled', class: 'bg-muted text-muted-foreground' },
    };
    return configs[status] || configs.pending;
  };

  const typeCounts = {
    leave: requests.filter((r) => r.typeKey === 'leave').length,
    edit: requests.filter((r) => r.typeKey === 'edit').length,
    field: requests.filter((r) => r.typeKey === 'field').length,
    regularization: requests.filter((r) => r.typeKey === 'regularization').length,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Approvals Inbox</h1>
        <p className="text-muted-foreground mt-1">
          Review and manage leave, edit (unlock), field, and attendance regularization requests
        </p>
      </div>

      {actionError && (
        <Card className="p-4 border-destructive/50 bg-destructive/5">
          <p className="text-sm text-destructive">{actionError}</p>
        </Card>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Inbox size={20} className="text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total</p>
              <p className="text-xl font-bold text-foreground">{requests.length}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 bg-amber-50 border-amber-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 rounded-lg">
              <Clock size={20} className="text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-amber-700">Pending</p>
              <p className="text-xl font-bold text-amber-700">{pending}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 bg-green-50 border-green-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle size={20} className="text-green-600" />
            </div>
            <div>
              <p className="text-sm text-green-700">Approved</p>
              <p className="text-xl font-bold text-green-700">{approved}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 bg-red-50 border-red-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <XCircle size={20} className="text-red-600" />
            </div>
            <div>
              <p className="text-sm text-red-700">Rejected</p>
              <p className="text-xl font-bold text-red-700">{rejected}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Tabs: Status + Type filter */}
      <Card className="p-4">
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-2">Status</p>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList>
                <TabsTrigger value="all">All ({requests.length})</TabsTrigger>
                <TabsTrigger value="pending">Pending ({pending})</TabsTrigger>
                <TabsTrigger value="approved">Approved ({approved})</TabsTrigger>
                <TabsTrigger value="rejected">Rejected ({rejected})</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <Separator />
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-2">Request type</p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant={typeFilter === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setTypeFilter('all')}
              >
                All
              </Button>
              <Button
                variant={typeFilter === 'leave' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setTypeFilter('leave')}
              >
                Leave ({typeCounts.leave})
              </Button>
              <Button
                variant={typeFilter === 'edit' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setTypeFilter('edit')}
              >
                Edit ({typeCounts.edit})
              </Button>
              <Button
                variant={typeFilter === 'field' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setTypeFilter('field')}
              >
                Field ({typeCounts.field})
              </Button>
              <Button
                variant={typeFilter === 'regularization' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setTypeFilter('regularization')}
              >
                Regularization ({typeCounts.regularization})
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Request List */}
      <div className="space-y-3">
        {filteredRequests.length === 0 ? (
          <Card className="p-8 text-center">
            <Inbox size={32} className="mx-auto mb-3 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground">No requests found for the selected filters.</p>
          </Card>
        ) : (
          filteredRequests.map((request) => {
            const typeConfig = REQUEST_TYPES[request.typeKey] || REQUEST_TYPES.leave;
            const Icon = typeConfig.icon;
            const statusConfig = getStatusConfig(request.status);
            const isActioning = request.requestType && actioningId === request._id;
            return (
              <Card key={request.id || request._id} className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1">
                    <div className={`p-2.5 rounded-lg ${typeConfig.bgColor}`}>
                      <Icon size={20} className={typeConfig.color} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-semibold text-foreground">{typeConfig.label}</h3>
                        <Badge variant="outline" className={statusConfig.class}>
                          {statusConfig.label}
                        </Badge>
                      </div>
                      <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                        <User size={14} className="text-muted-foreground" />
                        {request.employee}
                      </p>
                      <p className="text-sm text-muted-foreground mt-0.5">{request.details}</p>
                      {request.reason && (
                        <p className="text-xs text-muted-foreground mt-1">Reason: {request.reason}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                        <Calendar size={12} />
                        Submitted: {request.submittedDate}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap justify-end">
                    {request.status === 'pending' && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1 text-green-600 border-green-300 hover:bg-green-50"
                          disabled={isActioning}
                          onClick={() => handleApprove(request)}
                        >
                          {isActioning ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                          disabled={isActioning}
                          onClick={() => handleReject(request)}
                        >
                          {isActioning ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Request types breakdown */}
      <Card className="p-5">
        <h3 className="text-lg font-semibold text-foreground mb-4">Request Types</h3>
        <div className="space-y-3">
          {[
            { key: 'leave', label: 'Leave Requests', count: typeCounts.leave, pct: requests.length ? Math.round((typeCounts.leave / requests.length) * 100) : 0 },
            { key: 'edit', label: 'Edit Requests (profile unlock)', count: typeCounts.edit, pct: requests.length ? Math.round((typeCounts.edit / requests.length) * 100) : 0 },
            { key: 'field', label: 'Field Requests', count: typeCounts.field, pct: requests.length ? Math.round((typeCounts.field / requests.length) * 100) : 0 },
            { key: 'regularization', label: 'Attendance Regularization', count: typeCounts.regularization, pct: requests.length ? Math.round((typeCounts.regularization / requests.length) * 100) : 0 },
          ].map((item) => (
            <div key={item.key}>
              <div className="flex justify-between mb-1.5">
                <p className="text-sm font-medium text-foreground">{item.label}</p>
                <span className="text-sm font-semibold text-foreground">{item.count}</span>
              </div>
              <div className="w-full h-2 bg-secondary rounded overflow-hidden">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${item.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
