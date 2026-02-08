import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/AuthContext';
import * as adminApi from '@/services/adminApi';
import { Filter } from 'lucide-react';

export default function AdminAuditLog() {
  const { token } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [orgFilter, setOrgFilter] = useState('');
  const [page, setPage] = useState(1);
  const limit = 20;

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    adminApi
      .getAuditLogs({
        organizationId: orgFilter.trim() || undefined,
        page,
        limit,
      })
      .then((data) => setLogs(data?.logs ?? []))
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, [token, orgFilter, page]);

  const orgName = (log) => {
    const o = log.actor?.organizationId;
    if (typeof o === 'object' && o?.name) return o.name;
    if (log.actor?.organizationId) return String(log.actor.organizationId);
    return '—';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold text-foreground">Audit Log</h1>
        <p className="text-muted-foreground mt-2">
          Platform-wide audit history. Filter by organization ID if needed.
        </p>
      </div>
      <div className="flex gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Filter size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Filter by organization ID (Mongo ID)"
            value={orgFilter}
            onChange={(e) => setOrgFilter(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-secondary/50">
                <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Time</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Organization</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Action</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Actor</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Details</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                    Loading...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                    No audit entries.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log._id} className="border-b border-border hover:bg-secondary/30">
                    <td className="px-6 py-3 text-sm text-muted-foreground">
                      {log.timestamp ? new Date(log.timestamp).toLocaleString() : '—'}
                    </td>
                    <td className="px-6 py-3 text-sm text-foreground">{orgName(log)}</td>
                    <td className="px-6 py-3 text-sm font-medium text-foreground">
                      {log.action?.replace(/_/g, ' ')}
                    </td>
                    <td className="px-6 py-3 text-sm text-muted-foreground">
                      {log.actor?.email ?? '—'}
                    </td>
                    <td className="px-6 py-3 text-sm text-foreground">
                      {log.target?.description ?? log.module ?? '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {logs.length >= limit && (
          <div className="p-4 border-t border-border flex justify-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-3 py-1 rounded border border-input hover:bg-accent disabled:opacity-50"
            >
              Previous
            </button>
            <span className="px-3 py-1 text-sm text-muted-foreground">Page {page}</span>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 rounded border border-input hover:bg-accent"
            >
              Next
            </button>
          </div>
        )}
      </Card>
    </div>
  );
}
