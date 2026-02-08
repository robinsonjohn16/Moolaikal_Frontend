import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import * as tenantApi from '@/services/tenantApi';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Clock,
  MapPin,
  Camera,
  AlertCircle,
  CheckCircle2,
  Loader2,
  LogIn,
  LogOut,
  ShieldCheck,
  Calendar,
  FileEdit,
} from 'lucide-react';
import { format } from 'date-fns';

export default function Punch() {
  const [punchStatus, setPunchStatus] = useState({ isPunchedIn: false, lastPunch: null, attendance: null });
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);
  const [error, setError] = useState(null);
  const [liveTime, setLiveTime] = useState(() => new Date());

  const [geo, setGeo] = useState(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState(null);
  const [selfieDataUrl, setSelfieDataUrl] = useState(null);
  const fileInputRef = useRef(null);

  const fetchPolicyAndStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [policyRes, statusRes] = await Promise.all([
        tenantApi.getPunchPolicy(),
        tenantApi.getPunchStatus(),
      ]);
      setPolicy(policyRes ?? null);
      setPunchStatus({
        isPunchedIn: statusRes?.isPunchedIn ?? false,
        lastPunch: statusRes?.lastPunch ?? null,
        attendance: statusRes?.attendance ?? null,
      });
    } catch (e) {
      setError(e?.message ?? 'Failed to load');
      setPolicy(null);
      setPunchStatus({ isPunchedIn: false, lastPunch: null, attendance: null });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPolicyAndStatus();
    const t = setInterval(() => fetchPolicyAndStatus(), 60000);
    return () => clearInterval(t);
  }, [fetchPolicyAndStatus]);

  useEffect(() => {
    const tick = setInterval(() => setLiveTime(new Date()), 1000);
    return () => clearInterval(tick);
  }, []);

  const getLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoError('Location is not supported by your browser');
      return;
    }
    setGeoError(null);
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeo({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy ?? null,
        });
        setGeoLoading(false);
      },
      (err) => {
        setGeoError(err.message || 'Unable to get location');
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }, []);

  const handleSelfieFile = (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setSelfieDataUrl(reader.result);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const requireSelfie = policy?.requireSelfie ?? false;
  const requireGeofence = policy?.requireGeofence ?? false;
  const canPunchIn =
    !punchStatus.isPunchedIn &&
    (requireSelfie ? !!selfieDataUrl : true);

  const getFreshLocation = () =>
    new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Location not supported'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy ?? null,
          }),
        (err) => reject(err),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    });

  const handlePunch = async () => {
    setError(null);
    setSuccessMessage(null);
    setActionLoading(true);
    try {
      if (punchStatus.isPunchedIn) {
        await tenantApi.punchOut({ source: 'web' });
        setSuccessMessage('Punched out successfully');
      } else {
        const body = { source: 'web' };
        if (requireGeofence) {
          try {
            const freshGeo = await getFreshLocation();
            body.geo = freshGeo;
            setGeo(freshGeo);
            setGeoError(null);
          } catch (err) {
            setGeoError(err?.message || 'Could not get location');
            setActionLoading(false);
            return;
          }
        } else if (geo) {
          body.geo = geo;
        }
        if (requireSelfie && selfieDataUrl) body.selfieUrl = selfieDataUrl;
        await tenantApi.punchIn(body);
        setSuccessMessage('Punched in successfully');
        setSelfieDataUrl(null);
        setGeo(null);
        setGeoError(null);
      }
      await fetchPolicyAndStatus();
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err) {
      setError(err?.message ?? 'Punch failed');
    } finally {
      setActionLoading(false);
    }
  };

  const att = punchStatus.attendance;
  const blockPunch = policy?.blockPunch ?? false;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto px-4 pb-8">
      <div className="text-center sm:text-left">
        <h1 className="text-2xl font-bold text-foreground tracking-tight">Punch In / Out</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Record your attendance. Complete any requirements before punching in.
        </p>
      </div>

      {error && (
        <Card className="p-4 border-destructive/50 bg-destructive/5 rounded-xl">
          <p className="text-sm text-destructive flex items-center gap-2">
            <AlertCircle size={18} className="shrink-0" />
            {error}
          </p>
        </Card>
      )}

      {/* Left/Right grid layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left column: Hero + Requirements */}
        <div className="space-y-6">
          {/* Hero: live time + punch action */}
          <Card className="overflow-hidden rounded-2xl border-2 border-primary/15 bg-gradient-to-b from-primary/8 to-background shadow-sm">
            <div className="p-6 sm:p-8 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/15 mb-4">
                <Clock size={32} className="text-primary" strokeWidth={2} />
              </div>
              <p className="text-4xl sm:text-5xl font-bold tabular-nums text-foreground tracking-tight">
                {format(liveTime, 'HH:mm:ss')}
              </p>
              <p className="text-muted-foreground text-sm mt-2">{format(liveTime, 'EEEE, MMM d, yyyy')}</p>

              {blockPunch && (
                <div className="mt-5 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-200 text-sm">
                  Punch is not allowed today ({policy?.status ?? 'non-working day'}). You can still view today&apos;s summary.
                </div>
              )}

              {!blockPunch && (
                <>
                  {successMessage && (
                    <div className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-sm font-medium">
                      <CheckCircle2 size={18} className="shrink-0" />
                      {successMessage}
                    </div>
                  )}
                  <div className="mt-6">
                    <Button
                      onClick={handlePunch}
                      disabled={actionLoading || (punchStatus.isPunchedIn ? false : !canPunchIn)}
                      size="lg"
                      className={
                        punchStatus.isPunchedIn
                          ? 'min-w-[180px] h-12 rounded-xl bg-destructive hover:bg-destructive/90 text-white gap-2 font-semibold shadow-md'
                          : 'min-w-[180px] h-12 rounded-xl bg-primary hover:bg-primary/90 text-white gap-2 font-semibold shadow-md'
                      }
                    >
                      {actionLoading && <Loader2 className="h-5 w-5 animate-spin shrink-0" />}
                      {punchStatus.isPunchedIn ? (
                        <>
                          <LogOut size={20} className="shrink-0" />
                          Punch Out
                        </>
                      ) : (
                        <>
                          <LogIn size={20} className="shrink-0" />
                          Punch In
                        </>
                      )}
                    </Button>
                  </div>
                  {!punchStatus.isPunchedIn && !canPunchIn && requireSelfie && (
                    <p className="text-xs text-muted-foreground mt-3">Capture a selfie below to enable Punch In.</p>
                  )}
                </>
              )}
            </div>
          </Card>

          {/* Punch-in requirements (location / selfie) */}
          {!blockPunch && policy && (requireGeofence || requireSelfie) && (
            <Card className="p-5 rounded-xl border">
              <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                <ShieldCheck size={18} className="text-primary" />
                Punch-in requirements
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {requireGeofence && (
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2 text-sm text-foreground">
                      <MapPin size={16} />
                      Location
                      {geo && <CheckCircle2 size={14} className="text-emerald-600" />}
                    </Label>
                    {geo ? (
                      <p className="text-xs text-muted-foreground">
                        {geo.lat.toFixed(5)}, {geo.lng.toFixed(5)}
                        {geo.accuracy != null && ` (±${Math.round(geo.accuracy)}m)`}
                      </p>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={getLocation}
                          disabled={geoLoading}
                          className="gap-2 rounded-lg"
                        >
                          {geoLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin size={16} />}
                          {geoLoading ? 'Getting...' : 'Get location'}
                        </Button>
                        {policy?.geofence && (
                          <span className="text-xs text-muted-foreground">Within {policy.geofence.radiusMeters}m</span>
                        )}
                      </div>
                    )}
                    {geoError && <p className="text-xs text-destructive">{geoError}</p>}
                  </div>
                )}
                {requireSelfie && (
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2 text-sm text-foreground">
                      <Camera size={16} />
                      Selfie
                      {selfieDataUrl && <CheckCircle2 size={14} className="text-emerald-600" />}
                    </Label>
                    {selfieDataUrl ? (
                      <div className="flex items-center gap-3">
                        <img
                          src={selfieDataUrl}
                          alt="Selfie"
                          className="w-20 h-20 rounded-xl object-cover border border-border"
                        />
                        <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} className="rounded-lg">
                          Change
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          capture="user"
                          className="hidden"
                          onChange={handleSelfieFile}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                          className="gap-2 rounded-lg"
                        >
                          <Camera size={16} />
                          Capture selfie
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>

        {/* Right column: Today summary grid + Note */}
        <div className="space-y-6">
          {/* Today: status + summary in grid */}
          <Card className="p-5 rounded-xl border h-fit">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h3 className="text-sm font-semibold text-foreground">Today</h3>
              <span
                className={
                  punchStatus.isPunchedIn
                    ? 'text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'text-xs font-medium px-2.5 py-1 rounded-full bg-muted text-muted-foreground'
                }
              >
                {punchStatus.isPunchedIn ? 'Punched in' : 'Not punched in'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-muted/40">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Check-in</p>
                <p className="font-semibold text-foreground text-sm mt-0.5">
                  {att?.checkInTime ? format(new Date(att.checkInTime), 'HH:mm') : '—'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-muted/40">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Check-out</p>
                <p className="font-semibold text-foreground text-sm mt-0.5">
                  {att?.checkOutTime ? format(new Date(att.checkOutTime), 'HH:mm') : '—'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-muted/40">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Worked</p>
                <p className="font-semibold text-foreground text-sm mt-0.5">
                  {att?.totalWorkMinutes != null && att.totalWorkMinutes > 0
                    ? `${Math.floor(att.totalWorkMinutes / 60)}h ${att.totalWorkMinutes % 60}m`
                    : '—'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-muted/40">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Status</p>
                <p className="font-semibold text-sm mt-0.5">
                  {att?.lateMinutes > 0 ? (
                    <span className="text-amber-600 dark:text-amber-400">Late {att.lateMinutes}m</span>
                  ) : att?.checkInTime ? (
                    <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 size={12} /> On time
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </p>
              </div>
            </div>
            {punchStatus.lastPunch && (
              <p className="text-xs text-muted-foreground mt-3 pt-3 border-t border-border/50">
                Last: {format(new Date(punchStatus.lastPunch.timestampUTC), 'HH:mm')} — {punchStatus.lastPunch.type === 'check_in' ? 'In' : 'Out'}
              </p>
            )}
          </Card>

          <Card className="p-4 rounded-xl bg-muted/20 border border-border/50 flex items-start gap-3">
            <AlertCircle size={18} className="text-muted-foreground mt-0.5 shrink-0" />
            <div className="text-sm text-muted-foreground">
              <p className="font-medium text-foreground">Note</p>
              <p>
                Punch is blocked on leave, holiday, or non-working days. Complete location or selfie requirements before punching in.
              </p>
            </div>
          </Card>
        </div>
      </div>

      {/* Regularization CTA - full width */}
      <Card className="p-5 rounded-xl border-2 border-dashed border-primary/25 bg-primary/5 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-primary/15 shrink-0">
            <Calendar size={24} className="text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-foreground">Forgot to punch or need to correct a day?</p>
            <p className="text-sm text-muted-foreground mt-0.5">
              Request regularization for missing punch, late arrival, early exit, or wrong times. HR will review and approve.
            </p>
          </div>
          <Link to="/attendance/my-attendance" className="shrink-0">
            <Button variant="default" size="sm" className="gap-2 rounded-lg w-full sm:w-auto">
              <FileEdit size={16} />
              View calendar & request
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
