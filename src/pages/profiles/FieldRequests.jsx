import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
} from '@/components/ui/dialog';
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { useAuth } from '@/context/AuthContext';
import * as tenantApi from '@/services/tenantApi';
import {
  Plus,
  FileText,
  Send,
  Loader2,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  FolderOpen,
  Search,
  CheckCircle2,
  RefreshCw,
  Ban,
  Type,
  ListFilter
} from 'lucide-react';
import { format } from 'date-fns';

const FIELD_TYPES = [
  { value: 'text', label: 'Text', icon: Type },
  { value: 'number', label: 'Number', icon: Type },
  { value: 'date', label: 'Date', icon: Clock },
  { value: 'dropdown', label: 'Dropdown', icon: ListFilter },
  { value: 'textarea', label: 'Textarea', icon: FileText },
];

export default function FieldRequests() {
  const { user } = useAuth();
  const isHrOrManager = ['hr', 'manager', 'admin'].includes(user?.role);

  const [activeTab, setActiveTab] = useState('all');
  const [categories, setCategories] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState({
    categoryName: '',
    key: '',
    label: '',
    type: 'text',
    required: false,
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [catRes, reqRes] = await Promise.all([
        tenantApi.getFormCategories({ status: 'active' }),
        tenantApi.getFieldRequests(),
      ]);
      setCategories(catRes?.categories ?? []);
      setRequests(reqRes?.requests ?? []);
    } catch (err) {
      setError(err?.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isHrOrManager) {
      loadData();
    }
  }, [isHrOrManager]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.categoryName.trim() || !form.key.trim() || !form.label.trim()) {
      setError('Category, field key and label are required.');
      return;
    }
    setSubmitting(true);
    try {
      await tenantApi.createFieldRequest({
        categoryName: form.categoryName.trim(),
        field: {
          key: form.key.trim(),
          label: form.label.trim(),
          type: form.type,
          required: form.required,
          reason: form.reason.trim() || undefined,
        },
      });
      setMessage('Request submitted successfully.');
      setForm({ categoryName: '', key: '', label: '', type: 'text', required: false, reason: '' });
      setShowDialog(false);

      // Refresh requests
      const data = await tenantApi.getFieldRequests();
      setRequests(data?.requests ?? []);

      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(err?.message || 'Failed to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  // Stats
  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const approvedCount = requests.filter((r) => r.status === 'approved').length;
  const rejectedCount = requests.filter((r) => r.status === 'rejected').length;

  // Filter
  const filteredRequests = requests.filter(req => {
    if (activeTab !== 'all' && req.status !== activeTab) return false;

    const term = searchQuery.toLowerCase();
    return (
      req.categoryName?.toLowerCase().includes(term) ||
      req.field?.label?.toLowerCase().includes(term) ||
      req.field?.key?.toLowerCase().includes(term)
    );
  });

  if (!isHrOrManager) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Ban size={48} className="text-destructive" />
        <p className="text-muted-foreground font-medium">Access Denied</p>
        <p className="text-sm text-muted-foreground">Only HR/Managers can view field requests</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Field Requests</h1>
          <p className="text-muted-foreground mt-1">Request new profile fields for admin approval</p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={loadData} variant="outline" size="sm" className="gap-2">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </Button>
          <Button onClick={() => setShowDialog(true)} className="gap-2 shadow-sm">
            <Plus size={16} /> New Request
          </Button>
        </div>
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
              <FileText size={20} className="text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{requests.length}</p>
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
            placeholder="Search by category or field name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full md:w-auto">
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
            <TabsTrigger value="rejected">Rejected</TabsTrigger>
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
              <FolderOpen size={32} className="opacity-40" />
            </div>
            <p className="font-semibold text-lg text-foreground">No field requests found</p>
            <p className="text-sm mt-1 text-muted-foreground max-w-sm">
              {searchQuery ? 'Try adjusting your search terms.' : 'Create a new request to get started.'}
            </p>
            {!searchQuery && (
              <Button variant="outline" className="mt-4 gap-2" onClick={() => setShowDialog(true)}>
                <Plus size={16} /> New Request
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30 border-b border-border/50">
                  <TableHead className="w-[200px] pl-6 py-3">Category</TableHead>
                  <TableHead>Field Details</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Requested On</TableHead>
                  <TableHead className="text-right pr-6">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-border/50">
                {filteredRequests.map((r) => (
                  <TableRow key={r._id} className="group hover:bg-muted/20 transition-colors">
                    <TableCell className="pl-6 py-4 font-medium text-foreground">
                      {r.categoryName}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm">{r.field?.label}</span>
                          {r.field?.required && <Badge variant="outline" className="text-[10px] h-5 px-1 border-destructive/20 text-destructive">Req</Badge>}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="font-mono bg-muted px-1 rounded">{r.field.key}</span>
                          <span>•</span>
                          <span className="capitalize">{r.field.type}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm text-foreground/80 line-clamp-2 max-w-[250px]" title={r.field?.reason}>
                        {r.field?.reason || <span className="text-muted-foreground/50 italic">No reason provided</span>}
                      </p>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock size={12} />
                        {r.createdAt ? format(new Date(r.createdAt), 'MMM d, yyyy') : '—'}
                      </div>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      {r.status === 'pending' ? (
                        <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 font-normal gap-1">
                          <Clock size={12} /> Pending
                        </Badge>
                      ) : r.status === 'approved' ? (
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

      {/* Request Form Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Send size={20} className="text-primary" /> Request New Field
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5 mt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={form.categoryName}
                  onValueChange={(v) => setForm((f) => ({ ...f, categoryName: v }))}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c._id} value={c.categoryName}>{c.categoryName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Field type</Label>
                <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FIELD_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        <div className="flex items-center gap-2">
                          {t.icon && <t.icon size={14} className="text-muted-foreground mr-1" />}
                          {t.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label>Field key</Label>
                <Input
                  value={form.key}
                  onChange={(e) => setForm((f) => ({ ...f, key: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') }))}
                  placeholder="e.g. account_number"
                />
                <p className="text-[10px] text-muted-foreground">Unique identifier, lowercase with underscores.</p>
              </div>
              <div className="space-y-2">
                <Label>Field label</Label>
                <Input
                  value={form.label}
                  onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                  placeholder="e.g. Account Number"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 py-1">
              <Checkbox
                id="required"
                checked={form.required}
                onCheckedChange={(checked) => setForm((f) => ({ ...f, required: checked }))}
              />
              <Label htmlFor="required" className="text-sm font-medium cursor-pointer">This field is mandatory</Label>
            </div>

            <div className="space-y-2">
              <Label>Reason for request</Label>
              <Textarea
                value={form.reason}
                onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                placeholder="Why do you need this field added?"
                rows={3}
                className="resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting} className="gap-2">
                {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                Submit Request
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
