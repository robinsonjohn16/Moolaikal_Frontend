import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/AuthContext';
import * as tenantApi from '@/services/tenantApi';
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
  Tabs,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  CheckCircle,
  Loader2,
  FileText,
  Clock,
  AlertCircle,
  Unlock,
  Check,
  X,
  Search,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Ban
} from 'lucide-react';
import { format } from 'date-fns';

export default function UnlockRequests() {
  const { user } = useAuth();
  const isHrOrManager = ['hr', 'manager', 'admin'].includes(user?.role);

  const [activeTab, setActiveTab] = useState('pending');
  const [allRequests, setAllRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [rejectDialog, setRejectDialog] = useState({ open: false, requestId: null });
  const [rejectReason, setRejectReason] = useState('');

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const fetchRequests = async () => {
    setLoading(true);
    setError('');
    try {
      // Fetch all requests to populate stats correctly
      const res = await tenantApi.getUnlockRequests({});
      setAllRequests(res?.requests ?? []);
    } catch (err) {
      setError(err?.message || 'Failed to load requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isHrOrManager) {
      fetchRequests();
    }
  }, [isHrOrManager]);

  const handleApprove = async (requestId) => {
    setProcessingId(requestId);
    setError('');
    setMessage('');
    try {
      await tenantApi.approveUnlockRequest(requestId);
      setMessage('Request approved successfully.');
      // Refresh data
      await fetchRequests();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(err?.message || 'Failed to approve request.');
    } finally {
      setProcessingId(null);
    }
  };

  const openRejectDialog = (requestId) => {
    setRejectDialog({ open: true, requestId });
    setRejectReason('');
  };

  const handleConfirmReject = async () => {
    if (!rejectDialog.requestId) return;

    setProcessingId(rejectDialog.requestId);
    setRejectDialog({ open: false, requestId: null });
    setError('');
    setMessage('');

    try {
      await tenantApi.rejectUnlockRequest(rejectDialog.requestId, rejectReason);
      setMessage('Request rejected.');
      await fetchRequests();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(err?.message || 'Failed to reject request.');
    } finally {
      setProcessingId(null);
    }
  };

  // Stats calculation
  const pendingCount = allRequests.filter(r => r.status === 'pending').length;
  const approvedCount = allRequests.filter(r => r.status === 'approved').length;
  const rejectedCount = allRequests.filter(r => r.status === 'rejected').length;

  // Filter requests
  const filteredRequests = allRequests.filter(req => {
    // Tab filter
    if (activeTab !== 'all' && req.status !== activeTab) return false;

    // Search filter
    const term = searchQuery.toLowerCase();
    return (
      req.userId?.name?.toLowerCase().includes(term) ||
      req.userId?.email?.toLowerCase().includes(term) ||
      req.categoryName?.toLowerCase().includes(term)
    );
  });

  if (!isHrOrManager) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Ban size={48} className="text-destructive" />
        <p className="text-muted-foreground font-medium">Access Denied</p>
        <p className="text-sm text-muted-foreground">Only HR/Managers can view unlock requests</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Unlock Requests</h1>
          <p className="text-muted-foreground mt-1">Review and manage employee requests to edit locked profile sections</p>
        </div>
        <Button onClick={fetchRequests} variant="outline" size="sm" className="gap-2">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </Button>
      </div>

      {message && (
        <div className="p-4 rounded-lg bg-green-50 text-green-700 border border-green-200 flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <CheckCircle size={18} />
          <span className="text-sm font-medium">{message}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-lg bg-destructive/10 text-destructive border border-destructive/20 flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <AlertCircle size={18} />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-5 border-border/50 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary/10 rounded-lg">
              <Unlock size={20} className="text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{allRequests.length}</p>
              <p className="text-xs text-muted-foreground">Total Requests</p>
            </div>
          </div>
        </Card>

        <Card className="p-5 border-border/50 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 rounded-lg">
              <Clock size={20} className="text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{pendingCount}</p>
              <p className="text-xs text-muted-foreground">Pending</p>
            </div>
          </div>
        </Card>

        <Card className="p-5 border-border/50 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-green-50 rounded-lg">
              <CheckCircle2 size={20} className="text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{approvedCount}</p>
              <p className="text-xs text-muted-foreground">Approved</p>
            </div>
          </div>
        </Card>

        <Card className="p-5 border-border/50 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-red-50 rounded-lg">
              <XCircle size={20} className="text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{rejectedCount}</p>
              <p className="text-xs text-muted-foreground">Rejected</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Filters & Tabs */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <Input
            placeholder="Search by employee, email or section..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full md:w-auto">
          <TabsList>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
            <TabsTrigger value="rejected">Rejected</TabsTrigger>
            <TabsTrigger value="all">All</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Table */}
      <Card className="overflow-hidden border-border/50 shadow-sm min-h-[400px]">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 size={32} className="animate-spin text-primary mb-3" />
            <p className="text-muted-foreground">Loading requests...</p>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
              <Unlock size={32} className="opacity-40" />
            </div>
            <p className="font-semibold text-lg text-foreground">No requests found</p>
            <p className="text-sm mt-1 text-muted-foreground max-w-sm">
              {searchQuery ? 'Try adjusting your search terms.' : 'There are no requests matching this status.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30 border-b border-border/50">
                  <TableHead className="w-[300px] pl-6 py-3">Employee</TableHead>
                  <TableHead>Section Logic</TableHead>
                  <TableHead>Reason / Comment</TableHead>
                  <TableHead>Requested On</TableHead>
                  <TableHead className="text-right pr-6">Status / Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-border/50">
                {filteredRequests.map((req) => (
                  <TableRow key={req._id} className="group hover:bg-muted/20 transition-colors">
                    <TableCell className="pl-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary text-sm font-bold border border-primary/20 shrink-0">
                          {req.userId?.name?.charAt(0) || 'U'}
                        </div>
                        <div>
                          <p className="font-medium text-foreground text-sm">{req.userId?.name || 'Unknown User'}</p>
                          <p className="text-xs text-muted-foreground">{req.userId?.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-normal gap-1.5 py-1">
                        <FileText size={12} className="text-primary" />
                        {req.categoryName}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-[300px]">
                        <p className="text-sm text-foreground/90 line-clamp-2" title={req.reason}>
                          {req.reason}
                        </p>
                        {req.adminComment && (
                          <p className="text-xs text-muted-foreground mt-1 pt-1 border-t border-border/50 italic truncate">
                            Rep: {req.adminComment}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock size={12} />
                        {req.createdAt ? format(new Date(req.createdAt), 'MMM d, yyyy') : '—'}
                      </div>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      {req.status === 'pending' ? (
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full"
                            onClick={() => openRejectDialog(req._id)}
                            disabled={!!processingId}
                            title="Reject"
                          >
                            <X size={16} />
                          </Button>
                          <Button
                            size="sm"
                            className="h-8 gap-1 bg-green-600 hover:bg-green-700 text-white shadow-sm"
                            onClick={() => handleApprove(req._id)}
                            disabled={processingId === req._id}
                          >
                            {processingId === req._id ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                            Approve
                          </Button>
                        </div>
                      ) : req.status === 'approved' ? (
                        <Badge variant="secondary" className="bg-green-50 text-green-700 font-normal gap-1">
                          <CheckCircle2 size={12} /> Approved
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-red-50 text-red-700 font-normal gap-1">
                          <XCircle size={12} /> Rejected
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {/* Reject Dialog */}
      <Dialog open={rejectDialog.open} onOpenChange={(open) => !open && setRejectDialog({ open: false, requestId: null })}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Request</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Please provide a reason for rejecting this request.
            </p>
            <textarea
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 h-24 resize-none"
              placeholder="Reason for rejection..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRejectDialog({ open: false, requestId: null })}
              disabled={!!processingId}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmReject}
              disabled={!!processingId || !rejectReason.trim()}
            >
              {processingId ? <Loader2 size={14} className="animate-spin mr-2" /> : null}
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
