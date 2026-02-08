import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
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
import { DollarSign, Loader2, CheckCircle2, PlusCircle, Trash2, RefreshCw, FileCheck } from 'lucide-react';

export default function PayrollGenerate() {
  const [searchParams] = useSearchParams();
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  const urlMonth = searchParams.get('month');
  const urlYear = searchParams.get('year');
  const initialMonth = urlMonth ? parseInt(urlMonth, 10) : currentMonth;
  const initialYear = urlYear ? parseInt(urlYear, 10) : currentYear;

  const [selectedMonth, setSelectedMonth] = useState(
    initialMonth >= 1 && initialMonth <= 12 ? initialMonth : currentMonth
  );
  const [selectedYear, setSelectedYear] = useState(
    initialYear >= 2000 && initialYear <= 2100 ? initialYear : currentYear
  );
  const [payslips, setPayslips] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ basicSalary: 0, deductions: [], bonuses: [] });
  const [generatingId, setGeneratingId] = useState(null);

  const fetchPayslips = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await tenantApi.getPayslips({ month: selectedMonth, year: selectedYear });
      setPayslips(res?.data?.payslips ?? res?.payslips ?? []);
    } catch (e) {
      setError(e?.message ?? 'Failed to load payslips');
      setPayslips([]);
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    fetchPayslips();
  }, [fetchPayslips]);

  const handleBulkCreate = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await tenantApi.bulkCreatePayslips({ month: selectedMonth, year: selectedYear });
      setError(null);
      await fetchPayslips();
      alert(`Created ${res?.data?.created ?? res?.created ?? 0} payslips, skipped ${res?.data?.skipped ?? res?.skipped ?? 0}`);
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || 'Failed to bulk create');
    } finally {
      setLoading(false);
    }
  };

  const handleEditOpen = (payslip) => {
    setEditingId(payslip._id);
    setEditForm({
      basicSalary: payslip.basicSalary ?? 0,
      deductions: [...(payslip.deductions || [])],
      bonuses: [...(payslip.bonuses || [])],
    });
  };

  const handleEditClose = () => {
    setEditingId(null);
    setEditForm({ basicSalary: 0, deductions: [], bonuses: [] });
  };

  const handleSaveEdit = async () => {
    if (!editingId) return;
    try {
      await tenantApi.updatePayslip(editingId, editForm);
      setEditingId(null);
      await fetchPayslips();
    } catch (e) {
      alert(e?.response?.data?.message || e?.message || 'Failed to update');
    }
  };

  const handleGenerate = async (id) => {
    setGeneratingId(id);
    try {
      await tenantApi.generatePayslip(id);
      await fetchPayslips();
    } catch (e) {
      alert(e?.response?.data?.message || e?.message || 'Failed to generate');
    } finally {
      setGeneratingId(null);
    }
  };

  const summary = useMemo(() => {
    const total = payslips.length;
    const draft = payslips.filter((p) => p.status === 'draft').length;
    const generated = payslips.filter((p) => p.status === 'generated').length;
    const paid = payslips.filter((p) => p.status === 'paid').length;
    const totalNet = payslips.filter((p) => p.status === 'generated' || p.status === 'paid').reduce((sum, p) => sum + (p.netSalary ?? 0), 0);
    return { total, draft, generated, paid, totalNet };
  }, [payslips]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <DollarSign className="h-7 w-7 text-primary" />
          Payroll Generate
        </h1>
        <p className="text-muted-foreground mt-1">
          Create and manage payslips for all employees. Edit deductions/bonuses and generate final payslips.
        </p>
      </div>

      {error && (
        <Card className="p-4 border-destructive/50 bg-destructive/5">
          <p className="text-sm text-destructive">{error}</p>
        </Card>
      )}

      {/* Month / Year + Actions */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Label className="text-sm">Month</Label>
            <Select value={String(selectedMonth)} onValueChange={(v) => setSelectedMonth(Number(v))}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <SelectItem key={m} value={String(m)}>
                    {new Date(2025, m - 1, 1).toLocaleString('default', { month: 'long' })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-sm">Year</Label>
            <Select value={String(selectedYear)} onValueChange={(v) => setSelectedYear(Number(v))}>
              <SelectTrigger className="w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={fetchPayslips} variant="outline" size="sm" className="gap-2" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw size={16} />}
            Refresh
          </Button>
          <Button onClick={handleBulkCreate} size="sm" className="gap-2" disabled={loading}>
            <PlusCircle size={16} />
            Create for all employees
          </Button>
        </div>
      </Card>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Total</p>
          <p className="text-2xl font-bold text-foreground">{summary.total}</p>
        </Card>
        <Card className="p-4 bg-amber-50 border-amber-200">
          <p className="text-xs text-amber-700">Draft</p>
          <p className="text-2xl font-bold text-amber-700">{summary.draft}</p>
        </Card>
        <Card className="p-4 bg-green-50 border-green-200">
          <p className="text-xs text-green-700">Generated</p>
          <p className="text-2xl font-bold text-green-700">{summary.generated}</p>
        </Card>
        <Card className="p-4 bg-blue-50 border-blue-200">
          <p className="text-xs text-blue-700">Paid</p>
          <p className="text-2xl font-bold text-blue-700">{summary.paid}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Total net</p>
          <p className="text-xl font-bold text-foreground">₹{summary.totalNet.toLocaleString()}</p>
        </Card>
      </div>

      {/* Excel-like table */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
        </div>
      ) : payslips.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">No payslips for this month. Click "Create for all employees" above.</p>
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead className="bg-muted/50 border-b-2 border-border">
              <tr>
                <th className="p-3 text-left font-semibold text-foreground min-w-[140px]">Employee</th>
                <th className="p-3 text-right font-semibold text-foreground">Basic</th>
                <th className="p-3 text-center font-semibold text-foreground">Working</th>
                <th className="p-3 text-center font-semibold text-foreground">Present</th>
                <th className="p-3 text-center font-semibold text-foreground">Absent</th>
                <th className="p-3 text-center font-semibold text-foreground">Leave</th>
                <th className="p-3 text-right font-semibold text-foreground">Deductions</th>
                <th className="p-3 text-right font-semibold text-foreground">Bonuses</th>
                <th className="p-3 text-right font-semibold text-foreground">Gross</th>
                <th className="p-3 text-right font-semibold text-foreground">Net</th>
                <th className="p-3 text-center font-semibold text-foreground">Status</th>
                <th className="p-3 text-center font-semibold text-foreground min-w-[120px]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {payslips.map((p) => {
                const name = p.userId?.name || p.userId?.email || 'User';
                const summary = p.attendanceSummary || {};
                const isDraft = p.status === 'draft';
                const isGenerating = generatingId === p._id;
                return (
                  <tr key={p._id} className="border-b border-border hover:bg-muted/30">
                    <td className="p-3 font-medium text-foreground">{name}</td>
                    <td className="p-3 text-right tabular-nums">₹{p.basicSalary?.toLocaleString() ?? 0}</td>
                    <td className="p-3 text-center tabular-nums">{summary.workingDays ?? 0}</td>
                    <td className="p-3 text-center tabular-nums text-green-600">{summary.present ?? 0}</td>
                    <td className="p-3 text-center tabular-nums text-red-600">{summary.absent ?? 0}</td>
                    <td className="p-3 text-center tabular-nums text-amber-600">{summary.leave ?? 0}</td>
                    <td className="p-3 text-right tabular-nums text-red-600">
                      ₹{p.totalDeductions?.toLocaleString() ?? 0}
                    </td>
                    <td className="p-3 text-right tabular-nums text-green-600">
                      ₹{((p.bonuses || []).reduce((s, b) => s + (b.amount || 0), 0)).toLocaleString()}
                    </td>
                    <td className="p-3 text-right tabular-nums font-semibold">
                      ₹{p.grossSalary?.toLocaleString() ?? 0}
                    </td>
                    <td className="p-3 text-right tabular-nums font-bold text-foreground">
                      ₹{p.netSalary?.toLocaleString() ?? 0}
                    </td>
                    <td className="p-3 text-center">
                      <span
                        className={
                          p.status === 'generated' || p.status === 'paid'
                            ? 'text-xs px-2 py-1 rounded bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-200'
                            : 'text-xs px-2 py-1 rounded bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200'
                        }
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {isDraft && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-1 text-xs"
                            onClick={() => handleEditOpen(p)}
                          >
                            Edit
                          </Button>
                        )}
                        {isDraft && (
                          <Button
                            size="sm"
                            className="gap-1 text-xs"
                            disabled={isGenerating}
                            onClick={() => handleGenerate(p._id)}
                          >
                            {isGenerating ? <Loader2 className="h-3 w-3 animate-spin" /> : <FileCheck size={14} />}
                            Generate
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {/* Edit dialog */}
      <Dialog open={!!editingId} onOpenChange={(open) => !open && handleEditClose()}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit payslip</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid gap-2">
              <Label>Basic salary (₹)</Label>
              <Input
                type="number"
                value={editForm.basicSalary}
                onChange={(e) => setEditForm((p) => ({ ...p, basicSalary: Number(e.target.value) || 0 }))}
              />
            </div>
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label>Deductions</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setEditForm((p) => ({
                      ...p,
                      deductions: [...p.deductions, { name: '', amount: 0 }],
                    }))
                  }
                  className="gap-1 text-xs"
                >
                  <PlusCircle size={14} />
                  Add
                </Button>
              </div>
              {editForm.deductions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No deductions</p>
              ) : (
                <div className="space-y-2">
                  {editForm.deductions.map((d, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Input
                        placeholder="Name"
                        value={d.name}
                        onChange={(e) =>
                          setEditForm((p) => ({
                            ...p,
                            deductions: p.deductions.map((x, idx) =>
                              idx === i ? { ...x, name: e.target.value } : x
                            ),
                          }))
                        }
                        className="flex-1"
                      />
                      <Input
                        type="number"
                        placeholder="Amount"
                        value={d.amount}
                        onChange={(e) =>
                          setEditForm((p) => ({
                            ...p,
                            deductions: p.deductions.map((x, idx) =>
                              idx === i ? { ...x, amount: Number(e.target.value) || 0 } : x
                            ),
                          }))
                        }
                        className="w-32"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setEditForm((p) => ({
                            ...p,
                            deductions: p.deductions.filter((_, idx) => idx !== i),
                          }))
                        }
                      >
                        <Trash2 size={16} className="text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label>Bonuses</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setEditForm((p) => ({
                      ...p,
                      bonuses: [...p.bonuses, { name: '', amount: 0 }],
                    }))
                  }
                  className="gap-1 text-xs"
                >
                  <PlusCircle size={14} />
                  Add
                </Button>
              </div>
              {editForm.bonuses.length === 0 ? (
                <p className="text-sm text-muted-foreground">No bonuses</p>
              ) : (
                <div className="space-y-2">
                  {editForm.bonuses.map((b, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Input
                        placeholder="Name"
                        value={b.name}
                        onChange={(e) =>
                          setEditForm((p) => ({
                            ...p,
                            bonuses: p.bonuses.map((x, idx) =>
                              idx === i ? { ...x, name: e.target.value } : x
                            ),
                          }))
                        }
                        className="flex-1"
                      />
                      <Input
                        type="number"
                        placeholder="Amount"
                        value={b.amount}
                        onChange={(e) =>
                          setEditForm((p) => ({
                            ...p,
                            bonuses: p.bonuses.map((x, idx) =>
                              idx === i ? { ...x, amount: Number(e.target.value) || 0 } : x
                            ),
                          }))
                        }
                        className="w-32"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setEditForm((p) => ({
                            ...p,
                            bonuses: p.bonuses.filter((_, idx) => idx !== i),
                          }))
                        }
                      >
                        <Trash2 size={16} className="text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleEditClose}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} className="gap-2">
              <CheckCircle2 size={16} />
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
