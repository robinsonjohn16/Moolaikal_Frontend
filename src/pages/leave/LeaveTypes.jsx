import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import * as tenantApi from '@/services/tenantApi';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Loader2, Plus, Pencil, Tag } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function LeaveTypes() {
  const { user } = useAuth();
  const canManage = ['admin', 'hr'].includes(user?.role);

  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    code: '',
    isPaid: true,
    allowHalfDay: false,
    requiresApproval: true,
    isActive: true,
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const fetchTypes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await tenantApi.getLeaveTypes({});
      setTypes(res?.leaveTypes ?? []);
    } catch (e) {
      setError(e?.message || 'Failed to load leave types');
      setTypes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTypes();
  }, [fetchTypes]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      name: '',
      code: '',
      isPaid: true,
      allowHalfDay: false,
      requiresApproval: true,
      isActive: true,
    });
    setFormError(null);
    setDialogOpen(true);
  };

  const openEdit = (t) => {
    setEditingId(t._id);
    setForm({
      name: t.name || '',
      code: t.code || '',
      isPaid: t.isPaid !== false,
      allowHalfDay: !!t.allowHalfDay,
      requiresApproval: t.requiresApproval !== false,
      isActive: t.isActive !== false,
    });
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!form.name?.trim() || !form.code?.trim()) {
      setFormError('Name and code are required.');
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      if (editingId) {
        await tenantApi.updateLeaveType(editingId, {
          name: form.name.trim(),
          code: form.code.trim().toUpperCase(),
          isPaid: form.isPaid,
          allowHalfDay: form.allowHalfDay,
          requiresApproval: form.requiresApproval,
          isActive: form.isActive,
        });
      } else {
        await tenantApi.createLeaveType({
          name: form.name.trim(),
          code: form.code.trim().toUpperCase(),
          isPaid: form.isPaid,
          allowHalfDay: form.allowHalfDay,
          requiresApproval: form.requiresApproval,
        });
      }
      setDialogOpen(false);
      await fetchTypes();
    } catch (err) {
      setFormError(err?.message || 'Failed to save leave type');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Leave Types</h1>
          <p className="text-muted-foreground mt-1">Master data — created only by Admin/HR</p>
        </div>
        {canManage && (
          <Button onClick={openCreate} className="gap-2">
            <Plus size={18} />
            Add leave type
          </Button>
        )}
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
      ) : types.length === 0 ? (
        <Card className="p-8 text-center">
          <Tag size={40} className="mx-auto mb-3 text-muted-foreground opacity-50" />
          <p className="text-muted-foreground">
            No leave types yet. {canManage ? 'Add a leave type to get started.' : 'Contact HR to configure leave types.'}
          </p>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Paid</TableHead>
                <TableHead>Half day</TableHead>
                <TableHead>Requires approval</TableHead>
                <TableHead>Status</TableHead>
                {canManage && <TableHead className="w-24">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {types.map((t) => (
                <TableRow key={t._id}>
                  <TableCell className="font-medium">{t.name}</TableCell>
                  <TableCell>{t.code}</TableCell>
                  <TableCell>{t.isPaid !== false ? 'Yes' : 'No'}</TableCell>
                  <TableCell>{t.allowHalfDay ? 'Yes' : 'No'}</TableCell>
                  <TableCell>{t.requiresApproval !== false ? 'Yes' : 'No'}</TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        'text-xs font-medium px-2 py-1 rounded',
                        t.isActive !== false
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200'
                          : 'bg-muted text-muted-foreground'
                      )}
                    >
                      {t.isActive !== false ? 'Active' : 'Inactive'}
                    </span>
                  </TableCell>
                  {canManage && (
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => openEdit(t)}>
                        <Pencil size={16} />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit leave type' : 'Add leave type'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <p className="text-sm text-destructive">{formError}</p>
            )}
            <div className="space-y-2">
              <Label>Name *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. Casual Leave"
              />
            </div>
            <div className="space-y-2">
              <Label>Code *</Label>
              <Input
                value={form.code}
                onChange={(e) => setForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))}
                placeholder="e.g. CL"
              />
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="isPaid"
                checked={form.isPaid}
                onCheckedChange={(c) => setForm((prev) => ({ ...prev, isPaid: !!c }))}
              />
              <Label htmlFor="isPaid">Paid leave</Label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="allowHalfDay"
                checked={form.allowHalfDay}
                onCheckedChange={(c) => setForm((prev) => ({ ...prev, allowHalfDay: !!c }))}
              />
              <Label htmlFor="allowHalfDay">Allow half day</Label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="requiresApproval"
                checked={form.requiresApproval}
                onCheckedChange={(c) => setForm((prev) => ({ ...prev, requiresApproval: !!c }))}
              />
              <Label htmlFor="requiresApproval">Requires approval</Label>
            </div>
            {editingId && (
              <div className="flex items-center gap-2">
                <Checkbox
                  id="isActive"
                  checked={form.isActive}
                  onCheckedChange={(c) => setForm((prev) => ({ ...prev, isActive: !!c }))}
                />
                <Label htmlFor="isActive">Active (inactive = soft deleted)</Label>
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                {editingId ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
