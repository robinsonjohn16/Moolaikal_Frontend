import { useState, useEffect, useCallback } from 'react';
import * as tenantApi from '@/services/tenantApi';
import { Card } from '@/components/ui/card';
import { Loader2, Users, ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

function roleLabel(role) {
  const r = (role || '').toLowerCase();
  if (r === 'admin') return 'Admin';
  if (r === 'hr') return 'HR';
  if (r === 'manager') return 'Manager';
  if (r === 'employee') return 'Employee';
  return role || '—';
}

function NodeCard({ node, level }) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children && node.children.length > 0;
  const name = node.name || node.email || '—';
  const designation = node.designation || roleLabel(node.role) || '';

  return (
    <div className="inline-flex flex-col items-center">
      {/* Card */}
      <div className="relative flex flex-col items-center">
        <Card
          className={cn(
            'w-[200px] min-h-[72px] p-3 rounded-xl border-2 transition-shadow hover:shadow-md flex flex-col justify-center',
            level === 0 ? 'border-primary/30 bg-primary/5' : 'bg-card'
          )}
        >
          <p className="font-semibold text-foreground text-sm truncate text-center" title={name}>
            {name}
          </p>
          {designation && (
            <p className="text-xs text-muted-foreground text-center mt-0.5 truncate" title={designation}>
              {designation}
            </p>
          )}
          <p className="text-[10px] text-muted-foreground/80 text-center mt-0.5 uppercase tracking-wider">
            {roleLabel(node.role)}
          </p>
        </Card>
        {hasChildren && (
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="absolute -bottom-3 left-1/2 -translate-x-1/2 z-10 w-6 h-6 rounded-full bg-background border-2 border-border flex items-center justify-center hover:bg-muted transition-colors shadow-sm"
            aria-label={expanded ? 'Collapse' : 'Expand'}
          >
            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
        )}
      </div>

      {/* Vertical line + children in a row */}
      {hasChildren && expanded && (
        <div className="flex flex-col items-center w-full">
          <div className="w-px h-5 bg-border shrink-0" />
          <div className="flex flex-row flex-wrap justify-center gap-x-12 gap-y-8 pt-1">
            {node.children.map((child) => (
              <div key={child._id} className="flex flex-col items-center">
                <div className="w-px h-4 bg-border shrink-0" />
                <NodeCard node={child} level={level + 1} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrgChart() {
  const [hierarchy, setHierarchy] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHierarchy = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await tenantApi.getHierarchyTree();
      const data = res?.data ?? res;
      setHierarchy(data?.hierarchy ?? []);
    } catch (e) {
      setError(e?.message ?? 'Failed to load organization chart');
      setHierarchy([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHierarchy();
  }, [fetchHierarchy]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Organization Chart</h1>
          <p className="text-muted-foreground mt-1">View your organization&apos;s hierarchy</p>
        </div>
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Organization Chart</h1>
          <p className="text-muted-foreground mt-1">View your organization&apos;s hierarchy</p>
        </div>
        <Card className="p-8 text-center border-destructive/30 bg-destructive/5">
          <p className="text-destructive">{error}</p>
        </Card>
      </div>
    );
  }

  if (!hierarchy || hierarchy.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Organization Chart</h1>
          <p className="text-muted-foreground mt-1">View your organization&apos;s hierarchy</p>
        </div>
        <Card className="p-12 text-center">
          <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No hierarchy data. Assign reporting managers in User Management to build the chart.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Organization Chart</h1>
        <p className="text-muted-foreground mt-1">View your organization&apos;s hierarchy</p>
      </div>
      <div className="overflow-x-auto pb-8">
        <div className="flex flex-wrap justify-center gap-x-12 gap-y-10 min-w-max px-4">
          {hierarchy.map((root) => (
            <NodeCard key={root._id} node={root} level={0} />
          ))}
        </div>
      </div>
    </div>
  );
}
