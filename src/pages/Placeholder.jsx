import { Card } from '@/components/ui/card';
import { Link } from 'react-router-dom';

export default function Placeholder({ title = 'Page' }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold text-foreground">{title}</h1>
        <p className="text-muted-foreground mt-2">This page is under construction.</p>
      </div>
      <Card className="p-12 text-center">
        <p className="text-muted-foreground mb-4">Content coming soon.</p>
        <Link to="/dashboard" className="text-primary hover:underline font-medium">
          Back to Dashboard
        </Link>
      </Card>
    </div>
  );
}
