import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const corrections = [
  { id: 1, employee: 'John Doe', date: '2024-01-15', reason: 'Punch missed', status: 'pending' },
  { id: 2, employee: 'Jane Smith', date: '2024-01-14', reason: 'System error', status: 'approved' },
];

export default function AttendanceReview() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold text-foreground">Attendance Review</h1>
        <p className="text-muted-foreground mt-2">Review and approve attendance corrections</p>
      </div>
      <div className="grid grid-cols-3 gap-4">
        <Card className="p-4"><p className="text-sm text-muted-foreground">Pending</p><p className="text-3xl font-bold text-accent">12</p></Card>
        <Card className="p-4"><p className="text-sm text-muted-foreground">Approved</p><p className="text-3xl font-bold text-primary">24</p></Card>
        <Card className="p-4"><p className="text-sm text-muted-foreground">Rejected</p><p className="text-3xl font-bold text-destructive">3</p></Card>
      </div>
      <Card>
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Employee</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Date</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Reason</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Status</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Actions</th>
            </tr>
          </thead>
          <tbody>
            {corrections.map((c) => (
              <tr key={c.id} className="border-b border-border">
                <td className="px-6 py-3 text-sm">{c.employee}</td>
                <td className="px-6 py-3 text-sm">{c.date}</td>
                <td className="px-6 py-3 text-sm">{c.reason}</td>
                <td className="px-6 py-3 text-sm">{c.status}</td>
                <td className="px-6 py-3">{c.status === 'pending' && <Button size="sm" variant="outline">Approve</Button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
