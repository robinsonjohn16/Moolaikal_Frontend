import { useState, useEffect, useCallback } from 'react';
import * as tenantApi from '@/services/tenantApi';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Clock, UserX, Calendar, TrendingUp, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

export default function AttendanceDashboard() {
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [preprocessLoading, setPreprocessLoading] = useState(false);
  const [preprocessMessage, setPreprocessMessage] = useState(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await tenantApi.getAttendanceStats({ month, year });
      setStats(data);
    } catch (e) {
      setError(e?.message ?? 'Failed to load attendance stats');
      setStats(null);
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handlePreprocess = async () => {
    setPreprocessMessage(null);
    setPreprocessLoading(true);
    try {
      const startDate = format(new Date(year, month - 1, 1), 'yyyy-MM-dd');
      const endDate = format(new Date(year, month, 0), 'yyyy-MM-dd');
      const data = await tenantApi.preprocessAttendance({ startDate, endDate });
      setPreprocessMessage(`Created ${data?.created ?? 0} attendance row(s).`);
      await fetchStats();
    } catch (e) {
      setPreprocessMessage(e?.message ?? 'Preprocess failed');
    } finally {
      setPreprocessLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Attendance Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Late arrivals, absentee rate, overtime — operational overview
        </p>
      </div>

      {error && (
        <Card className="p-4 border-destructive/50 bg-destructive/5">
          <p className="text-sm text-destructive flex items-center gap-2">
            <AlertCircle size={18} />
            {error}
          </p>
        </Card>
      )}

      <Card className="p-4 flex flex-wrap items-end gap-4">
        <div className="flex items-center gap-2">
          <Label className="text-sm whitespace-nowrap">Month</Label>
          <Input
            type="number"
            min={1}
            max={12}
            value={month}
            onChange={(e) => setMonth(parseInt(e.target.value, 10) || 1)}
            className="w-20"
          />
        </div>
        <div className="flex items-center gap-2">
          <Label className="text-sm whitespace-nowrap">Year</Label>
          <Input
            type="number"
            min={2020}
            max={2030}
            value={year}
            onChange={(e) => setYear(parseInt(e.target.value, 10) || new Date().getFullYear())}
            className="w-24"
          />
        </div>
        <Button variant="outline" size="sm" onClick={fetchStats} disabled={loading}>
          Refresh
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={handlePreprocess}
          disabled={preprocessLoading}
          className="gap-2"
        >
          {preprocessLoading && <Loader2 className="h-4 w-4 animate-spin" />}
          Preprocess month
        </Button>
        {preprocessMessage && (
          <span className="text-sm text-muted-foreground">{preprocessMessage}</span>
        )}
      </Card>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                <Clock size={20} className="text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Late arrivals</p>
                <p className="text-2xl font-bold text-foreground">{stats.lateCount ?? 0}</p>
                <p className="text-xs text-muted-foreground">
                  {stats.totalLateMinutes ?? 0} min total
                </p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
                <UserX size={20} className="text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Absent</p>
                <p className="text-2xl font-bold text-foreground">{stats.absentCount ?? 0}</p>
                <p className="text-xs text-muted-foreground">
                  {stats.absenteeRate ?? 0}% absentee rate
                </p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <TrendingUp size={20} className="text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Overtime</p>
                <p className="text-2xl font-bold text-foreground">
                  {stats.totalOvertimeMinutes != null
                    ? `${Math.floor(stats.totalOvertimeMinutes / 60)}h ${stats.totalOvertimeMinutes % 60}m`
                    : '0'}
                </p>
                <p className="text-xs text-muted-foreground">Total OT (month)</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Calendar size={20} className="text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Present / Leave / Holiday</p>
                <p className="text-xl font-bold text-foreground">
                  {stats.presentCount ?? 0} / {stats.leaveCount ?? 0} / {stats.holidayCount ?? 0}
                </p>
                <p className="text-xs text-muted-foreground">
                  {stats.uniqueEmployees ?? 0} employees in month
                </p>
              </div>
            </div>
          </Card>
        </div>
      ) : (
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">No stats. Run preprocess for the month to populate attendance.</p>
        </Card>
      )}
    </div>
  );
}
