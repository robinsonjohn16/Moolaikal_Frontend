'use client';

import { useCallback, useEffect, useState } from 'react';
import { MapContainer, TileLayer, Circle, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { MapPin } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [12.9716, 77.5946]; // Bangalore
const DEFAULT_ZOOM = 14;
const MIN_RADIUS = 10;
const MAX_RADIUS = 2000;

const pinIcon = L.divIcon({
  html: `<span style="pointer-events: none; display: block; line-height: 0;">
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="28" height="40">
      <path fill="hsl(var(--primary))" stroke="white" stroke-width="2" d="M12 0C5.4 0 0 5.4 0 12c0 9 12 24 12 24s12-15 12-24C24 5.4 18.6 0 12 0z"/>
      <circle fill="white" cx="12" cy="12" r="5"/>
    </svg>
  </span>`,
  className: 'geofence-pin',
  iconSize: [28, 40],
  iconAnchor: [14, 40],
});

function LocationMarker({ center, radius, onCenterChange }) {
  const map = useMapEvents({
    click(e) {
      onCenterChange([e.latlng.lat, e.latlng.lng]);
    },
  });

  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);

  if (!center || center.length < 2) return null;
  return (
    <>
      <Circle
        center={center}
        radius={radius || 100}
        pathOptions={{
          color: 'hsl(var(--primary))',
          fillColor: 'hsl(var(--primary))',
          fillOpacity: 0.2,
          weight: 2,
        }}
      />
      <Marker position={center} icon={pinIcon} eventHandlers={{}} />
    </>
  );
}

export function GeofencePicker({
  lat,
  lng,
  radiusMeters = 100,
  onChange,
  disabled,
  className,
}) {
  const [center, setCenter] = useState(() => {
    if (lat != null && lng != null && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lng))) {
      return [Number(lat), Number(lng)];
    }
    return null;
  });
  const [radius, setRadius] = useState(radiusMeters || 100);

  useEffect(() => {
    if (lat != null && lng != null && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lng))) {
      setCenter([Number(lat), Number(lng)]);
    }
  }, [lat, lng]);
  useEffect(() => {
    const r = radiusMeters ?? 100;
    if (r >= MIN_RADIUS && r <= MAX_RADIUS) setRadius(r);
  }, [radiusMeters]);

  const handleCenterChange = useCallback(
    (newCenter) => {
      setCenter(newCenter);
      onChange?.({
        lat: newCenter[0],
        lng: newCenter[1],
        radiusMeters: radius,
      });
    },
    [onChange, radius]
  );

  const handleRadiusChange = (e) => {
    const v = Math.min(MAX_RADIUS, Math.max(MIN_RADIUS, Number(e.target.value) || MIN_RADIUS));
    setRadius(v);
    if (center) {
      onChange?.({
        lat: center[0],
        lng: center[1],
        radiusMeters: v,
      });
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newCenter = [pos.coords.latitude, pos.coords.longitude];
        setCenter(newCenter);
        onChange?.({
          lat: newCenter[0],
          lng: newCenter[1],
          radiusMeters: radius,
        });
      },
      () => {}
    );
  };

  const displayCenter = center || DEFAULT_CENTER;

  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <Label>Geofence location & radius</Label>
        <Button type="button" variant="outline" size="sm" onClick={useMyLocation} disabled={disabled}>
          <MapPin className="h-4 w-4 mr-1" />
          My location
        </Button>
      </div>
      <div className="rounded-md border overflow-hidden bg-muted/30" style={{ height: 220 }}>
        <MapContainer
          center={displayCenter}
          zoom={DEFAULT_ZOOM}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <LocationMarker
            center={center ? center : undefined}
            radius={radius}
            onCenterChange={handleCenterChange}
          />
        </MapContainer>
      </div>
      <div className="flex gap-4 mt-2 items-end">
        <div className="flex-1 space-y-1">
          <Label className="text-xs">Latitude</Label>
          <Input
            type="number"
            step="any"
            value={center ? center[0].toFixed(6) : ''}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (Number.isNaN(v)) return;
              const newCenter = center ? [v, center[1]] : [v, DEFAULT_CENTER[1]];
              setCenter(newCenter);
              onChange?.({ lat: newCenter[0], lng: newCenter[1], radiusMeters: radius });
            }}
            placeholder="e.g. 12.9716"
            disabled={disabled}
          />
        </div>
        <div className="flex-1 space-y-1">
          <Label className="text-xs">Longitude</Label>
          <Input
            type="number"
            step="any"
            value={center ? center[1].toFixed(6) : ''}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (Number.isNaN(v)) return;
              const newCenter = center ? [center[0], v] : [DEFAULT_CENTER[0], v];
              setCenter(newCenter);
              onChange?.({ lat: newCenter[0], lng: newCenter[1], radiusMeters: radius });
            }}
            placeholder="e.g. 77.5946"
            disabled={disabled}
          />
        </div>
        <div className="w-28 space-y-1">
          <Label className="text-xs">Radius (m)</Label>
          <Input
            type="number"
            min={MIN_RADIUS}
            max={MAX_RADIUS}
            value={radius}
            onChange={handleRadiusChange}
            disabled={disabled}
          />
        </div>
      </div>
      <p className="text-xs text-muted-foreground mt-1">Click on the map to set the geofence center.</p>
    </div>
  );
}
