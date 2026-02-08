import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import * as tenantApi from '@/services/tenantApi';
import {
  Edit3,
  ArrowLeft,
  FileText,
  CheckCircle,
  Loader2,
  Lock,
  AlertCircle,
} from 'lucide-react';

export default function RequestEdit() {
  const [searchParams] = useSearchParams();
  const categoryFromUrl = searchParams.get('category');

  const [categories, setCategories] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState(categoryFromUrl || '');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      tenantApi.getFormCategories({ status: 'active' }),
      tenantApi.getProfile('me'),
    ])
      .then(([catRes, profileRes]) => {
        if (cancelled) return;
        setCategories(catRes?.categories ?? []);
        setProfile(profileRes?.profile ?? null);
        if (categoryFromUrl && !selectedCategory) setSelectedCategory(categoryFromUrl);
      })
      .catch(() => {
        if (!cancelled) setError('Failed to load profile.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [categoryFromUrl]);

  const lockedSet = new Set(profile?.lockedCategories ?? []);
  const lockedCategories = categories.filter((c) => lockedSet.has(c.categoryName));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!selectedCategory.trim()) {
      setError('Please select a section to request edit access for.');
      return;
    }
    if (!reason.trim()) {
      setError('Please provide a reason for your request.');
      return;
    }
    setSubmitting(true);
    try {
      await tenantApi.createUnlockRequest({
        categoryName: selectedCategory,
        reason: reason.trim(),
      });
      setSubmitted(true);
    } catch (err) {
      if (err?.message?.includes('pending')) {
        setError('A request for this section is already pending.');
      } else {
        setError(err?.message || 'Failed to submit request. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Request Edit</h1>
          <p className="text-muted-foreground mt-1">Request edit access for a locked profile section</p>
        </div>
        <Card className="p-8 flex items-center justify-center gap-3 text-muted-foreground shadow-sm border-border/50">
          <Loader2 size={20} className="animate-spin" />
          Loading...
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Request Edit</h1>
        </div>
        <Card className="p-8 text-center max-w-md mx-auto shadow-sm border-border/50">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={32} className="text-green-600" />
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">Request Submitted</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Your request to edit <strong>{selectedCategory}</strong> has been submitted. HR will review and notify you once approved.
          </p>
          <Link to="/profiles/hub">
            <Button className="gap-2 shadow-sm">
              <ArrowLeft size={16} />
              Back to Profile Hub
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (lockedCategories.length === 0) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-3">
          <Link to="/profiles/hub">
            <Button variant="ghost" size="icon">
              <ArrowLeft size={20} />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-foreground tracking-tight">Request Edit</h1>
            <p className="text-muted-foreground mt-1">Request edit access for a locked profile section</p>
          </div>
        </div>
        <Card className="p-12 text-center shadow-sm border-border/50">
          <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center mx-auto mb-4">
            <Lock size={32} className="text-muted-foreground" />
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">No Locked Sections</h2>
          <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
            You don't have any locked profile sections. All sections are either incomplete or already editable.
          </p>
          <Link to="/profiles/hub">
            <Button variant="outline">Back to Profile Hub</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link to="/profiles/hub">
          <Button variant="ghost" size="icon">
            <ArrowLeft size={20} />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Request Edit</h1>
          <p className="text-muted-foreground mt-1">
            Request edit access for a locked profile section. HR will review your request.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-destructive/10 text-destructive border border-destructive/20 flex items-center gap-2">
          <AlertCircle size={18} />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 p-6 shadow-sm border-border/50">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Section to request edit for</Label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="">Select a section...</option>
                {lockedCategories.map((c) => (
                  <option key={c._id} value={c.categoryName}>
                    {c.categoryName}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">
                Only locked (completed) sections appear here.
              </p>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Reason <span className="text-destructive">*</span></Label>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Bank account changed, need to update address..."
                rows={4}
                className="resize-none"
              />
            </div>

            <div className="flex items-center gap-3 pt-4">
              <Button type="submit" disabled={submitting} className="gap-2 shadow-sm">
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Edit3 size={16} />
                    Submit Request
                  </>
                )}
              </Button>
              <Link to="/profiles/hub">
                <Button type="button" variant="outline">Cancel</Button>
              </Link>
            </div>
          </form>
        </Card>

        {/* Info Card */}
        <Card className="p-6 bg-muted/20 border-border/50 shadow-sm h-fit">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-background rounded-full shadow-sm">
              <FileText size={20} className="text-muted-foreground" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground mb-1">How it works</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Select the profile section you need to edit and submit a request. Your HR or manager will review and approve. Once approved, you can edit that section again from Profile Hub.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
