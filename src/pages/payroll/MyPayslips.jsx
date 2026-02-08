import { useState, useEffect, useCallback } from 'react';
import * as tenantApi from '@/services/tenantApi';
import { useAuth } from '@/context/AuthContext';
import { numberToWordsInr } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Receipt, Loader2, MessageSquare, Printer, ArrowLeft, FileText, CalendarDays } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 6;

export default function MyPayslips() {
  const { organization } = useAuth();
  const [payslips, setPayslips] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedPayslip, setSelectedPayslip] = useState(null);
  const [pdfView, setPdfView] = useState(false);
  const [commentDialogOpen, setCommentDialogOpen] = useState(false);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(0);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [monthYearFilter, setMonthYearFilter] = useState(null);

  const fetchPayslips = useCallback(async () => {
    setLoading(true);
    try {
      const params = { status: 'generated', page, limit: PAGE_SIZE };
      if (monthYearFilter) {
        params.month = monthYearFilter.getMonth() + 1;
        params.year = monthYearFilter.getFullYear();
      }
      const res = await tenantApi.getPayslips(params);
      const data = res?.data ?? res;
      setPayslips(data?.payslips ?? []);
      setTotal(data?.total ?? 0);
      setPages(data?.pages ?? 1);
    } catch (e) {
      console.error('Failed to load payslips', e);
      setPayslips([]);
      setTotal(0);
      setPages(0);
    } finally {
      setLoading(false);
    }
  }, [page, monthYearFilter]);

  useEffect(() => {
    fetchPayslips();
  }, [fetchPayslips]);

  const handleView = (p) => {
    setSelectedPayslip(p);
    setComment(p.employeeComments || '');
    setPdfView(false);
  };

  const handleOpenCommentDialog = () => {
    setCommentDialogOpen(true);
  };

  const handleSubmitComment = async () => {
    if (!selectedPayslip) return;
    setSubmitting(true);
    try {
      await tenantApi.addPayslipComment(selectedPayslip._id, comment);
      setCommentDialogOpen(false);
      setSelectedPayslip({ ...selectedPayslip, employeeComments: comment });
      alert('Issue/comment submitted successfully');
    } catch (e) {
      alert(e?.response?.data?.message || e?.message || 'Failed to submit comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const renderPDFView = () => {
    if (!selectedPayslip) return null;
    const summary = selectedPayslip.attendanceSummary || {};
    const userName = selectedPayslip.userId?.name || selectedPayslip.userId?.email || 'Employee';
    const employeeId = selectedPayslip.userId?.employeeId || selectedPayslip.userId?._id?.slice(-6) || '—';
    const monthLabel = new Date(selectedPayslip.year, selectedPayslip.month - 1, 1).toLocaleString('default', { month: 'long', year: 'numeric' });
    const payDate = new Date(selectedPayslip.year, selectedPayslip.month - 1, 1);
    payDate.setMonth(payDate.getMonth() + 1);
    payDate.setDate(0);
    const payDateStr = payDate.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const paidDays = summary.present ?? 0;
    const lopDays = summary.absent ?? 0;
    const workingDays = summary.workingDays ?? 0;
    const leaveDays = summary.leave ?? 0;
    const holidayDays = summary.holiday ?? 0;
    const weeklyOffDays = summary.weekly_off ?? 0;
    const halfDays = summary.half_day ?? 0;
    const lateMinutes = summary.lateMinutes ?? 0;
    const overtimeMinutes = summary.overtimeMinutes ?? 0;
    const gross = selectedPayslip.grossSalary ?? 0;
    const deductions = selectedPayslip.totalDeductions ?? 0;
    const net = selectedPayslip.netSalary ?? 0;
    const amountWords = numberToWordsInr(net);
    const companyName = organization?.name || 'Company';

    return (
      <div className="payslip-pdf-container bg-white text-black max-w-2xl mx-auto shadow-lg" style={{ fontFamily: 'system-ui, sans-serif' }}>
        <style>{`
          @media print {
            body * { visibility: hidden; }
            .payslip-pdf-container, .payslip-pdf-container * { visibility: visible; }
            .payslip-pdf-container { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none; }
            .no-print { display: none !important; }
          }
          .payslip-pdf-container table { border-collapse: collapse; width: 100%; }
          .payslip-pdf-container th, .payslip-pdf-container td { border: 1px solid #e5e7eb; padding: 8px 10px; text-align: left; }
          .payslip-pdf-container .amount { text-align: right; }
        `}</style>

        {/* Company header */}
        <div className="px-8 pt-8 pb-4 border-b-2 border-slate-800">
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">{companyName}</h1>
          <p className="text-sm text-slate-600 mt-0.5">Payslip for the month</p>
          <p className="text-lg font-semibold text-slate-800 mt-1">{monthLabel}</p>
        </div>

        {/* Employee summary */}
        <div className="px-8 py-4 border-b border-slate-200">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Employee Summary</h2>
          <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Employee Name</span>
              <span className="font-medium text-slate-900">{userName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Employee ID</span>
              <span className="font-medium text-slate-900">{employeeId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Pay Period</span>
              <span className="font-medium text-slate-900">{monthLabel}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Pay Date</span>
              <span className="font-medium text-slate-900">{payDateStr}</span>
            </div>
          </div>
        </div>

        {/* Attendance & working days summary — full detail for PDF */}
        <div className="px-8 py-4 border-b border-slate-200">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Attendance & Working Days</h2>
          <table>
            <thead>
              <tr className="bg-slate-50">
                <th className="text-left text-xs font-semibold text-slate-600 py-2 px-2">Description</th>
                <th className="text-right text-xs font-semibold text-slate-600 py-2 px-2">Days / Value</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              <tr><td className="py-2 px-2 text-slate-700">Working Days (in month)</td><td className="amount py-2 px-2 font-medium">{workingDays}</td></tr>
              <tr><td className="py-2 px-2 text-slate-700">Present</td><td className="amount py-2 px-2 font-medium text-green-700">{paidDays}</td></tr>
              <tr><td className="py-2 px-2 text-slate-700">Absent (LOP)</td><td className="amount py-2 px-2 font-medium text-red-700">{lopDays}</td></tr>
              <tr><td className="py-2 px-2 text-slate-700">Leave</td><td className="amount py-2 px-2 font-medium text-amber-700">{leaveDays}</td></tr>
              <tr><td className="py-2 px-2 text-slate-700">Holiday</td><td className="amount py-2 px-2 font-medium">{holidayDays}</td></tr>
              <tr><td className="py-2 px-2 text-slate-700">Weekly Off</td><td className="amount py-2 px-2 font-medium">{weeklyOffDays}</td></tr>
              <tr><td className="py-2 px-2 text-slate-700">Half Day</td><td className="amount py-2 px-2 font-medium">{halfDays}</td></tr>
              <tr><td className="py-2 px-2 text-slate-700">Late (minutes)</td><td className="amount py-2 px-2 font-medium">{lateMinutes}</td></tr>
              <tr><td className="py-2 px-2 text-slate-700">Overtime (minutes)</td><td className="amount py-2 px-2 font-medium">{overtimeMinutes}</td></tr>
            </tbody>
          </table>
        </div>

        {/* Total net pay - prominent */}
        <div className="px-8 py-5 bg-slate-100 border-b border-slate-200">
          <p className="text-sm font-medium text-slate-600 mb-1">Total Net Pay</p>
          <p className="text-3xl font-bold text-slate-900">₹{net.toLocaleString('en-IN')}</p>
          <div className="flex gap-6 mt-3 text-sm flex-wrap">
            <span><strong>Paid Days</strong> {paidDays}</span>
            <span><strong>LOP Days</strong> {lopDays}</span>
            <span><strong>Working Days</strong> {workingDays}</span>
            <span><strong>Leave</strong> {leaveDays}</span>
          </div>
        </div>

        {/* Earnings & Deductions side by side */}
        <div className="px-8 py-4 grid grid-cols-2 gap-6 border-b border-slate-200">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Earnings</h3>
            <table>
              <thead>
                <tr className="bg-slate-50">
                  <th className="text-left text-xs font-semibold text-slate-600 py-2 px-2">Description</th>
                  <th className="amount text-xs font-semibold text-slate-600 py-2 px-2">Amount</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                <tr>
                  <td className="py-2 px-2 text-slate-700">Basic</td>
                  <td className="amount py-2 px-2 font-medium text-slate-900">₹{(selectedPayslip.basicSalary ?? 0).toLocaleString('en-IN')}</td>
                </tr>
                {(selectedPayslip.bonuses || []).map((b, i) => (
                  <tr key={i}>
                    <td className="py-2 px-2 text-slate-700">{b.name}</td>
                    <td className="amount py-2 px-2 font-medium text-slate-900">₹{(b.amount ?? 0).toLocaleString('en-IN')}</td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-semibold">
                  <td className="py-2 px-2 text-slate-800">Gross Earnings</td>
                  <td className="amount py-2 px-2 text-slate-900">₹{gross.toLocaleString('en-IN')}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Deductions</h3>
            <table>
              <thead>
                <tr className="bg-slate-50">
                  <th className="text-left text-xs font-semibold text-slate-600 py-2 px-2">Description</th>
                  <th className="amount text-xs font-semibold text-slate-600 py-2 px-2">Amount</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {(selectedPayslip.deductions || []).length === 0 ? (
                  <tr>
                    <td colSpan={2} className="py-2 px-2 text-slate-500">No deductions</td>
                  </tr>
                ) : (
                  (selectedPayslip.deductions || []).map((d, i) => (
                    <tr key={i}>
                      <td className="py-2 px-2 text-slate-700">{d.name}</td>
                      <td className="amount py-2 px-2 font-medium text-red-700">₹{(d.amount ?? 0).toLocaleString('en-IN')}</td>
                    </tr>
                  ))
                )}
                <tr className="bg-slate-50 font-semibold">
                  <td className="py-2 px-2 text-slate-800">Total Deductions</td>
                  <td className="amount py-2 px-2 text-red-700">₹{deductions.toLocaleString('en-IN')}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Total net payable */}
        <div className="px-8 py-4 border-b border-slate-200">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Total Net Payable</h3>
          <p className="text-sm text-slate-700">
            Gross Earnings − Total Deductions = <strong className="text-slate-900">₹{net.toLocaleString('en-IN')}</strong>
          </p>
        </div>

        {/* Amount in words */}
        <div className="px-8 py-4 bg-amber-50/80 border-b border-slate-200">
          <p className="text-sm text-slate-600"><strong>Amount in words:</strong></p>
          <p className="text-sm font-medium text-slate-800 mt-1">Indian Rupee {amountWords}</p>
        </div>

        {/* Footer */}
        <div className="px-8 py-4 text-center text-xs text-slate-500">
          <p>This is a system-generated document. No signature required.</p>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {pdfView ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3 no-print">
            <Button variant="outline" size="sm" onClick={() => setPdfView(false)} className="gap-2">
              <ArrowLeft size={16} />
              Back
            </Button>
            <Button size="sm" onClick={handlePrint} className="gap-2">
              <Printer size={16} />
              Print / Save as PDF
            </Button>
            <Button variant="outline" size="sm" onClick={handleOpenCommentDialog} className="gap-2">
              <MessageSquare size={16} />
              Report Issue
            </Button>
          </div>
          {renderPDFView()}
        </div>
      ) : selectedPayslip ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => setSelectedPayslip(null)} className="gap-2">
              <ArrowLeft size={16} />
              Back to list
            </Button>
            <Button size="sm" onClick={() => setPdfView(true)} className="gap-2">
              <FileText size={16} />
              View PDF / Print
            </Button>
            <Button variant="outline" size="sm" onClick={handleOpenCommentDialog} className="gap-2">
              <MessageSquare size={16} />
              Report Issue
            </Button>
          </div>

          <Card className="p-6 space-y-4">
            <div>
              <h2 className="text-xl font-bold text-foreground">
                Payslip -{' '}
                {new Date(selectedPayslip.year, selectedPayslip.month - 1, 1).toLocaleString('default', {
                  month: 'long',
                  year: 'numeric',
                })}
              </h2>
              <p className="text-sm text-muted-foreground">Status: {selectedPayslip.status}</p>
            </div>

            {/* Attendance summary */}
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-2">Attendance Summary</h3>
              <div className="grid grid-cols-4 gap-3">
                <div className="text-center p-3 bg-muted/30 rounded">
                  <p className="text-xs text-muted-foreground">Working</p>
                  <p className="text-lg font-bold">{selectedPayslip.attendanceSummary?.workingDays ?? 0}</p>
                </div>
                <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded">
                  <p className="text-xs text-green-700 dark:text-green-300">Present</p>
                  <p className="text-lg font-bold text-green-700 dark:text-green-300">
                    {selectedPayslip.attendanceSummary?.present ?? 0}
                  </p>
                </div>
                <div className="text-center p-3 bg-red-50 dark:bg-red-900/20 rounded">
                  <p className="text-xs text-red-700 dark:text-red-300">Absent</p>
                  <p className="text-lg font-bold text-red-700 dark:text-red-300">
                    {selectedPayslip.attendanceSummary?.absent ?? 0}
                  </p>
                </div>
                <div className="text-center p-3 bg-amber-50 dark:bg-amber-900/20 rounded">
                  <p className="text-xs text-amber-700 dark:text-amber-300">Leave</p>
                  <p className="text-lg font-bold text-amber-700 dark:text-amber-300">
                    {selectedPayslip.attendanceSummary?.leave ?? 0}
                  </p>
                </div>
              </div>
            </div>

            {/* Earnings and deductions */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-2">Earnings</h3>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Basic Salary</span>
                    <span className="font-semibold">₹{selectedPayslip.basicSalary?.toLocaleString()}</span>
                  </div>
                  {(selectedPayslip.bonuses || []).map((b, i) => (
                    <div key={i} className="flex justify-between text-sm">
                      <span className="text-muted-foreground">{b.name}</span>
                      <span className="font-semibold text-green-600">+₹{b.amount?.toLocaleString()}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-sm font-bold border-t pt-1 mt-1">
                    <span>Gross</span>
                    <span>₹{selectedPayslip.grossSalary?.toLocaleString()}</span>
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-2">Deductions</h3>
                {(selectedPayslip.deductions || []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">No deductions</p>
                ) : (
                  <div className="space-y-1">
                    {selectedPayslip.deductions.map((d, i) => (
                      <div key={i} className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{d.name}</span>
                        <span className="font-semibold text-red-600">-₹{d.amount?.toLocaleString()}</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-sm font-bold border-t pt-1 mt-1">
                      <span>Total</span>
                      <span className="text-red-600">-₹{selectedPayslip.totalDeductions?.toLocaleString()}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Net pay */}
            <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg">
              <div className="flex justify-between items-center">
                <span className="text-lg font-bold text-foreground">Net Salary</span>
                <span className="text-2xl font-bold text-foreground">
                  ₹{selectedPayslip.netSalary?.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Employee comment */}
            {selectedPayslip.employeeComments && (
              <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded">
                <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-300 mb-1">Your reported issue</h3>
                <p className="text-sm text-amber-800 dark:text-amber-200">{selectedPayslip.employeeComments}</p>
              </div>
            )}
          </Card>
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
                <Receipt className="h-7 w-7 text-primary" />
                My Payslips
              </h1>
              <p className="text-muted-foreground mt-1">View your generated payslips and report any discrepancies.</p>
            </div>
            <div className="flex items-center gap-2">
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className={cn('gap-2', monthYearFilter && 'border-primary text-primary')}>
                    <CalendarDays size={16} />
                    {monthYearFilter ? format(monthYearFilter, 'MMM yyyy') : 'Filter by month'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar
                    mode="single"
                    selected={monthYearFilter ?? undefined}
                    onSelect={(d) => {
                      if (d) {
                        setMonthYearFilter(d);
                        setPage(1);
                        setCalendarOpen(false);
                      }
                    }}
                    captionLayout="dropdown"
                    startMonth={new Date(2020, 0)}
                    endMonth={new Date(new Date().getFullYear() + 1, 11)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              {monthYearFilter && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setMonthYearFilter(null);
                    setPage(1);
                  }}
                >
                  Clear
                </Button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
            </div>
          ) : payslips.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">
                {monthYearFilter ? `No payslips for ${format(monthYearFilter, 'MMMM yyyy')}.` : 'No payslips generated yet.'}
              </p>
            </Card>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {payslips.map((p) => {
                  const month = new Date(p.year, p.month - 1, 1).toLocaleString('default', {
                    month: 'long',
                    year: 'numeric',
                  });
                  return (
                    <Card
                      key={p._id}
                      className="p-5 space-y-3 hover:shadow-lg transition cursor-pointer"
                      onClick={() => handleView(p)}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="text-lg font-bold text-foreground">{month}</h3>
                          <p className="text-xs text-muted-foreground">ID: {p._id.slice(-8)}</p>
                        </div>
                        <Receipt className="h-8 w-8 text-primary/60" />
                      </div>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Gross</span>
                          <span className="font-semibold">₹{p.grossSalary?.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Deductions</span>
                          <span className="font-semibold text-red-600">-₹{p.totalDeductions?.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-base font-bold border-t pt-1 mt-1">
                          <span>Net</span>
                          <span className="text-primary">₹{p.netSalary?.toLocaleString()}</span>
                        </div>
                      </div>
                      <Button variant="outline" size="sm" className="w-full gap-2" onClick={() => handleView(p)}>
                        <FileText size={16} />
                        View
                      </Button>
                    </Card>
                  );
                })}
              </div>
              {pages > 1 && (
                <div className="flex items-center justify-between pt-4">
                  <p className="text-sm text-muted-foreground">
                    Showing page {page} of {pages} ({total} total)
                  </p>
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          href="#"
                          onClick={(e) => {
                            e.preventDefault();
                            if (page > 1) setPage((p) => p - 1);
                          }}
                          className={cn(page <= 1 && 'pointer-events-none opacity-50')}
                        />
                      </PaginationItem>
                      {Array.from({ length: Math.min(5, pages) }, (_, i) => {
                        let pn;
                        if (pages <= 5) pn = i + 1;
                        else if (page <= 3) pn = i + 1;
                        else if (page >= pages - 2) pn = pages - 4 + i;
                        else pn = page - 2 + i;
                        return (
                          <PaginationItem key={pn}>
                            <PaginationLink
                              href="#"
                              onClick={(e) => {
                                e.preventDefault();
                                setPage(pn);
                              }}
                              isActive={page === pn}
                            >
                              {pn}
                            </PaginationLink>
                          </PaginationItem>
                        );
                      })}
                      <PaginationItem>
                        <PaginationNext
                          href="#"
                          onClick={(e) => {
                            e.preventDefault();
                            if (page < pages) setPage((p) => p + 1);
                          }}
                          className={cn(page >= pages && 'pointer-events-none opacity-50')}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Comment dialog */}
      <Dialog open={commentDialogOpen} onOpenChange={setCommentDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Report an issue</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Label>Describe your concern or discrepancy</Label>
            <Textarea
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="e.g. Attendance mismatch, incorrect deduction, etc."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCommentDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmitComment} disabled={submitting} className="gap-2">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
