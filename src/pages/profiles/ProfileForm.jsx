import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import * as tenantApi from '@/services/tenantApi';
import {
  Save,
  Lock,
  ArrowLeft,
  Unlock,
  Loader2,
  CheckCircle,
  AlertCircle,
  Info,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  Clock
} from 'lucide-react';

export default function ProfileForm() {
  const [searchParams] = useSearchParams();
  const categoryName = searchParams.get('category') || '';
  const [categories, setCategories] = useState([]);
  const [profile, setProfile] = useState(null);
  const [values, setValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [locking, setLocking] = useState(false);
  const [requestingUnlock, setRequestingUnlock] = useState(false);
  const [unlockRequested, setUnlockRequested] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const definition = categories.find((c) => c.categoryName === categoryName);
  const fields = (definition?.fields ?? []).filter(f => f.active !== false);
  const lockedCategories = profile?.lockedCategories ?? [];
  const isLocked = lockedCategories.includes(categoryName);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    Promise.all([
      tenantApi.getFormCategories({ status: 'active' }),
      tenantApi.getProfile('me'),
      tenantApi.getUnlockRequests({ status: 'pending' }),
    ])
      .then(([catRes, profileRes, unlockRes]) => {
        if (cancelled) return;
        setCategories(catRes?.categories ?? []);
        const p = profileRes?.profile ?? null;
        setProfile(p);
        const vals = p?.values ?? {};
        if (typeof vals === 'object' && !Array.isArray(vals)) setValues(vals);

        // Check for pending unlock request
        const pending = unlockRes?.requests ?? [];
        const hasPending = pending.some(r => r.categoryName === categoryName);
        if (hasPending) {
          setUnlockRequested(true);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'Failed to initialize form.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [categoryName]);

  useEffect(() => {
    if (!profile) return;
    const vals = profile.values ?? {};
    setValues(typeof vals === 'object' && !Array.isArray(vals) ? vals : {});
  }, [profile]);

  const handleChange = (key, value) => {
    if (isLocked) return;
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveDraft = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    try {
      await tenantApi.updateProfileValues(values);
      setMessage('Draft saved.');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(err?.message || 'Failed to save draft.');
    } finally {
      setSaving(false);
    }
  };

  const handleLock = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLocking(true);
    try {
      await tenantApi.updateProfileValues(values);
      await tenantApi.lockProfileCategory(categoryName);
      setMessage('Section verified and locked.');
      setProfile((prev) => ({
        ...prev,
        lockedCategories: [...(prev?.lockedCategories ?? []), categoryName],
      }));
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(err?.message || 'Submission failed. Please check required fields.');
    } finally {
      setLocking(false);
    }
  };

  const handleRequestUnlock = async () => {
    setError('');
    setMessage('');
    setRequestingUnlock(true);
    try {
      await tenantApi.createUnlockRequest({ categoryName, reason: `Request to edit ${categoryName}` });
      setMessage('Unlock request submitted.');
      setUnlockRequested(true);
      setTimeout(() => setMessage(''), 5000);
    } catch (err) {
      if (err?.message?.includes('pending')) {
        setUnlockRequested(true);
        setError('Request is already pending.');
      } else {
        setError(err?.message || 'Failed to submit unlock request.');
      }
    } finally {
      setRequestingUnlock(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <Loader2 className="animate-spin text-primary" size={32} />
        <p className="text-muted-foreground">Loading form...</p>
      </div>
    );
  }

  if (!categoryName || !definition) {
    return (
      <div className="space-y-6 text-center py-10">
        <p className="text-muted-foreground">Category not found.</p>
        <Link to="/profiles/hub">
          <Button variant="outline" className="gap-2">
            <ArrowLeft size={16} /> Back to Hub
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-start gap-4">
          <Link to="/profiles/hub">
            <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0 rounded-full hover:bg-muted">
              <ArrowLeft size={18} />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight">{categoryName}</h1>
            <p className="text-sm text-muted-foreground mt-1">Manage your {categoryName.toLowerCase()} details</p>
          </div>
        </div>
        <div className="ml-14 md:ml-0">
          {isLocked ? (
            <Badge variant="secondary" className="bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400 px-3 py-1.5 text-sm gap-1.5">
              <ShieldCheck size={14} /> Verified & Locked
            </Badge>
          ) : (
            <Badge variant="outline" className="border-orange-200 text-orange-600 bg-orange-50 dark:bg-orange-900/10 dark:text-orange-400 dark:border-orange-800 px-3 py-1.5 text-sm gap-1.5">
              <Info size={14} /> Draft Mode
            </Badge>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-destructive/10 text-destructive text-sm font-medium flex gap-2">
          <AlertCircle size={18} className="shrink-0" />
          {error}
        </div>
      )}

      {message && (
        <div className="p-4 rounded-lg bg-green-50 text-green-700 text-sm font-medium flex gap-2">
          <CheckCircle size={18} className="shrink-0" />
          {message}
        </div>
      )}

      {isLocked && (
        <Card className="bg-secondary/10 border-0 flex flex-col md:flex-row items-center justify-between p-4 gap-4">
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-background rounded-full shadow-sm">
              <Lock size={18} className="text-muted-foreground" />
            </div>
            <div>
              <p className="font-semibold text-foreground">Usage Locked</p>
              <p className="text-sm text-muted-foreground">This section has been submitted and is currently locked for editing.</p>
            </div>
          </div>
          {unlockRequested ? (
            <Badge variant="outline" className="gap-2 py-1.5 px-3 bg-background">
              <Clock size={14} /> Unlock Pending
            </Badge>
          ) : (
            <Button
              onClick={handleRequestUnlock}
              disabled={requestingUnlock}
              variant="outline"
              size="sm"
              className="gap-2 bg-background hover:bg-background/90"
            >
              {requestingUnlock ? <Loader2 size={14} className="animate-spin" /> : <Unlock size={14} />}
              Request Unlock
            </Button>
          )}
        </Card>
      )}


      <Card className="p-8 shadow-md border-border/50">
        <form className="space-y-6" onSubmit={e => e.preventDefault()}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
            {fields.map((field) => {
              const isFullWidth = field.type === 'textarea' || field.key.toLowerCase().includes('address') || field.key.toLowerCase().includes('reason');

              return (
                <div key={field.key} className={isFullWidth ? 'md:col-span-2' : ''}>

                  <Label className="mb-2 block text-sm font-medium">
                    {field.label}
                    {field.required && <span className="text-destructive ml-0.5">*</span>}
                  </Label>

                  {field.type === 'textarea' ? (
                    <textarea
                      value={values[field.key] ?? ''}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                      placeholder={`Enter ${field.label}...`}
                      rows={3}
                      readOnly={isLocked}
                      className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  ) : field.type === 'dropdown' ? (
                    <select
                      value={values[field.key] ?? ''}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                      disabled={isLocked}
                      className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">Select an option</option>
                      {(field.dropdownOptions || []).map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                      value={values[field.key] ?? ''}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                      placeholder={`Enter ${field.label}...`}
                      readOnly={isLocked}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {!isLocked && (
            <div className="flex items-center gap-3 pt-4 border-t">
              <Button
                onClick={handleSaveDraft}
                disabled={saving || locking}
                type="button"
                variant="outline"
                className="gap-2"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                Save Draft
              </Button>
              <Button
                onClick={handleLock}
                disabled={locking || saving}
                type="button"
                className="gap-2"
              >
                {locking ? <Loader2 size={16} className="animate-spin" /> : <Lock size={16} />}
                Submit & Lock
              </Button>
            </div>
          )}
        </form>
      </Card>
    </div>
  );
}
