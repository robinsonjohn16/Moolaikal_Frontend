import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as tenantApi from '@/services/tenantApi';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PlayCircle, Loader2, Calendar, Users, DollarSign, ArrowRight, FileCheck } from 'lucide-react';

function groupPayslipsByMonthYear(payslips) {
  const map = new Map();
  for (const p of payslips) {
    const key = `${p.year}-${String(p.month).padStart(2, '0')}`;
    if (!map.has(key)) {
      map.set(key, {
        year: p.year,
        month: p.month,
        key,
        payslips: [],
        draft: 0,
        generated: 0,
        totalNet: 0,
      });
    }
    const run = map.get(key);
    run.payslips.push(p);
    if (p.status === 'draft') run.draft++;
    else if (p.status === 'generated' || p.status === 'paid') run.generated++;
    if (p.status === 'generated' || p.status === 'paid') run.totalNet += p.netSalary ?? 0;
  }
  return Array.from(map.values()).sort((a, b) => b.key.localeCompare(a.key));
}

export default function PayrollRun() {
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRuns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await tenantApi.getPayslips({});
      const list = res?.data?.payslips ?? res?.payslips ?? [];
      setRuns(groupPayslipsByMonthYear(list));
    } catch (e) {
      console.error('Failed to load payroll runs', e);
      setRuns([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRuns();
  }, [fetchRuns]);

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const monthLabel = (m, y) => new Date(y, m - 1, 1).toLocaleString('default', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <PlayCircle className="h-7 w-7 text-primary" />
          Payroll Run
        </h1>
        <p className="text-muted-foreground mt-1">
          View past payroll runs and start a new run for the current month.
        </p>
      </div>

      {/* CTA: Run current month */}
      <Card className="p-6 border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-4 rounded-xl bg-primary/20">
              <PlayCircle className="h-10 w-10 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Run payroll for {monthLabel(currentMonth, currentYear)}</h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                Create or edit payslips, then generate final payslips for employees.
              </p>
            </div>
          </div>
          <Button asChild size="lg" className="gap-2">
            <Link to="/payroll/generate">
              <FileCheck size={18} />
              Open Generate Payroll
              <ArrowRight size={16} />
            </Link>
          </Button>
        </div>
      </Card>

      {/* Run history */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-3">Run history</h2>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
          </div>
        ) : runs.length === 0 ? (
          <Card className="p-8 text-center">
            <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No payroll runs yet.</p>
            <p className="text-sm text-muted-foreground mt-1">Start by generating payroll for a month.</p>
            <Button asChild className="mt-4">
              <Link to="/payroll/generate">Go to Generate Payroll</Link>
            </Button>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {runs.map((run) => {
              const label = monthLabel(run.month, run.year);
              const isCurrent = run.month === currentMonth && run.year === currentYear;
              const hasDraft = run.draft > 0;
              const hasGenerated = run.generated > 0;
              return (
                <Card key={run.key} className="p-5 hover:shadow-md transition">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-muted-foreground shrink-0" />
                      <span className="font-semibold text-foreground">{label}</span>
                      {isCurrent && (
                        <Badge variant="secondary" className="text-xs">Current</Badge>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Users size={14} />
                      <span>{run.payslips.length} employees</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <DollarSign size={14} />
                      <span>₹{run.totalNet.toLocaleString()} net</span>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {hasDraft && (
                      <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300">
                        {run.draft} draft
                      </Badge>
                    )}
                    {hasGenerated && (
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300">
                        {run.generated} generated
                      </Badge>
                    )}
                  </div>
                  <Button asChild variant="outline" size="sm" className="mt-4 w-full gap-2">
                    <Link to={`/payroll/generate?month=${run.month}&year=${run.year}`}>
                      Open
                      <ArrowRight size={14} />
                    </Link>
                  </Button>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
