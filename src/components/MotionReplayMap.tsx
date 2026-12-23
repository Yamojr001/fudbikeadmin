'use client';

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Pause, Play } from 'iconoir-react';
import { formatTimestamp } from '@/lib/format';

export interface MotionReplayPoint {
  id: string;
  userId: string;
  role: string;
  lat: number;
  lng: number;
  accuracyMeters: number;
  speedMps: number;
  headingDeg: number;
  distanceDeltaMeters: number;
  motionState: string;
  batteryPct: number | null;
  recordedAt: string;
}

function makeEndpointIcon(label: string, bg: string) {
  return L.divIcon({
    className: 'fud-replay-endpoint',
    html: `<div style="width:24px;height:24px;border-radius:4px;background:${bg};color:#FFFFFF;border:2px solid #FFFFFF;box-shadow:0 1px 4px rgba(16,32,26,0.45);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;">${label}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

function makeScrubberIcon() {
  return L.divIcon({
    className: 'fud-replay-cursor',
    html: `<div style="width:18px;height:18px;border-radius:50%;background:#F5B301;border:3px solid #10201A;box-shadow:0 2px 6px rgba(16,32,26,0.5);"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

export default function MotionReplayMap({
  pickup,
  dropoff,
  sosTrigger,
  motionReplay,
}: {
  pickup: { lat: number; lng: number; label: string };
  dropoff: { lat: number; lng: number; label: string };
  sosTrigger: { lat: number; lng: number } | null;
  motionReplay: MotionReplayPoint[];
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const labelLayerRef = useRef<L.LayerGroup | null>(null);
  const trailLayerRef = useRef<L.LayerGroup | null>(null);
  const cursorMarkerRef = useRef<L.Marker | null>(null);

  const [layerMode, setLayerMode] = useState<'satellite' | 'street'>('satellite');
  const [activeIndex, setActiveIndex] = useState<number>(
    motionReplay.length > 0 ? motionReplay.length - 1 : 0,
  );
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setActiveIndex(motionReplay.length > 0 ? motionReplay.length - 1 : 0);
    setPlaying(false);
  }, [motionReplay]);

  // Playback timer
  useEffect(() => {
    if (!playing || motionReplay.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        if (prev >= motionReplay.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [playing, motionReplay.length]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [pickup.lat, pickup.lng],
      zoom: 16,
      maxZoom: 20,
      minZoom: 10,
      zoomControl: true,
    });

    trailLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      labelLayerRef.current = null;
      trailLayerRef.current = null;
      cursorMarkerRef.current = null;
    };
  }, [pickup.lat, pickup.lng]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
    if (labelLayerRef.current) {
      map.removeLayer(labelLayerRef.current);
      labelLayerRef.current = null;
    }

    const url =
      layerMode === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

    tileLayerRef.current = L.tileLayer(url, {
      attribution:
        layerMode === 'satellite'
          ? 'Esri World Imagery & Labels'
          : '&copy; OpenStreetMap contributors',
      maxZoom: 20,
      maxNativeZoom: layerMode === 'satellite' ? 18 : 19,
    }).addTo(map);

    if (layerMode === 'satellite') {
      labelLayerRef.current = L.layerGroup([
        L.tileLayer(
          'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
          { maxZoom: 20, maxNativeZoom: 18, pane: 'overlayPane' },
        ),
        L.tileLayer(
          'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
          { maxZoom: 20, maxNativeZoom: 18, pane: 'overlayPane' },
        ),
      ]).addTo(map);
    }
  }, [layerMode]);

  // Draw pickup, dropoff, SOS beacon, polyline, and clickable motion breadcrumbs
  useEffect(() => {
    const map = mapRef.current;
    const group = trailLayerRef.current;
    if (!map || !group) return;
    group.clearLayers();
    cursorMarkerRef.current = null;

    const boundsPoints: Array<[number, number]> = [
      [pickup.lat, pickup.lng],
      [dropoff.lat, dropoff.lng],
    ];

    L.marker([pickup.lat, pickup.lng], { icon: makeEndpointIcon('P', '#0F6B3E') })
      .bindTooltip(`Pickup: ${pickup.label}`)
      .addTo(group);

    L.marker([dropoff.lat, dropoff.lng], { icon: makeEndpointIcon('D', '#10201A') })
      .bindTooltip(`Drop-off: ${dropoff.label}`)
      .addTo(group);

    if (sosTrigger) {
      boundsPoints.push([sosTrigger.lat, sosTrigger.lng]);
      L.marker([sosTrigger.lat, sosTrigger.lng], {
        icon: makeEndpointIcon('!', '#D64545'),
        zIndexOffset: 700,
      })
        .bindTooltip('SOS Trigger Location')
        .addTo(group);
    }

    if (motionReplay.length > 0) {
      const latlngs = motionReplay.map((pt) => [pt.lat, pt.lng] as [number, number]);
      boundsPoints.push(...latlngs);

      L.polyline(latlngs, {
        color: '#0F6B3E',
        weight: 4,
        opacity: 0.9,
      }).addTo(group);

      motionReplay.forEach((pt, idx) => {
        const dot = L.circleMarker([pt.lat, pt.lng], {
          radius: 4.5,
          color: '#FFFFFF',
          weight: 1.5,
          fillColor: pt.motionState === 'STATIONARY' ? '#E67E22' : '#0F6B3E',
          fillOpacity: 1,
        });
        dot.bindTooltip(
          `#${idx + 1} · ${(pt.speedMps * 3.6).toFixed(1)} km/h · ${pt.motionState} · +${pt.distanceDeltaMeters.toFixed(1)}m`,
        );
        dot.on('click', () => {
          setPlaying(false);
          setActiveIndex(idx);
        });
        dot.addTo(group);
      });
    }

    const bounds = L.latLngBounds(boundsPoints);
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 18 });
  }, [pickup, dropoff, sosTrigger, motionReplay]);

  // Update active replay cursor pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map || motionReplay.length === 0) return;
    const pt = motionReplay[Math.min(activeIndex, motionReplay.length - 1)];
    if (!pt) return;

    if (!cursorMarkerRef.current) {
      cursorMarkerRef.current = L.marker([pt.lat, pt.lng], {
        icon: makeScrubberIcon(),
        zIndexOffset: 900,
      }).addTo(map);
    } else {
      cursorMarkerRef.current.setLatLng([pt.lat, pt.lng]);
    }
  }, [activeIndex, motionReplay]);

  const currentPoint = motionReplay[activeIndex] ?? null;

  return (
    <div className="flex flex-col gap-3">
      <div className="relative w-full h-[380px] rounded-md overflow-hidden border border-outline-variant bg-surface-variant">
        <div ref={containerRef} className="w-full h-full" />

        <div className="absolute top-3 right-3 z-[400] flex items-center bg-surface border border-outline-variant rounded-md p-0.5 shadow-sm">
          <button
            type="button"
            onClick={() => setLayerMode('satellite')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-sm ${
              layerMode === 'satellite'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Satellite
          </button>
          <button
            type="button"
            onClick={() => setLayerMode('street')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-sm ${
              layerMode === 'street'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Street
          </button>
        </div>
      </div>

      {/* Motion Replay Timeline Scrubber */}
      {motionReplay.length > 0 ? (
        <div className="bg-background border border-outline-variant rounded-md p-3.5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (!playing && activeIndex >= motionReplay.length - 1) {
                  setActiveIndex(0);
                }
                setPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-on-primary rounded-sm text-xs font-semibold hover:bg-primary-dark"
            >
              {playing ? <Pause width={13} height={13} /> : <Play width={13} height={13} />}
              {playing ? 'Pause' : 'Replay Trail'}
            </button>
            <input
              type="range"
              min={0}
              max={Math.max(0, motionReplay.length - 1)}
              value={activeIndex}
              onChange={(e) => {
                setPlaying(false);
                setActiveIndex(Number(e.target.value));
              }}
              aria-label="Motion telemetry timeline scrubber"
              className="flex-1 accent-primary"
            />
            <span className="text-xs font-mono font-semibold tabular-nums text-on-surface">
              Sample {activeIndex + 1} / {motionReplay.length}
            </span>
          </div>

          {currentPoint && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
              <div className="bg-surface border border-outline-variant rounded-sm px-2.5 py-1.5">
                <span className="block text-muted">Timestamp</span>
                <span className="font-semibold text-on-surface tabular-nums">
                  {formatTimestamp(currentPoint.recordedAt)}
                </span>
              </div>
              <div className="bg-surface border border-outline-variant rounded-sm px-2.5 py-1.5">
                <span className="block text-muted">Coordinates (7dp)</span>
                <span className="font-mono font-semibold text-on-surface tabular-nums">
                  {currentPoint.lat.toFixed(5)}, {currentPoint.lng.toFixed(5)}
                </span>
              </div>
              <div className="bg-surface border border-outline-variant rounded-sm px-2.5 py-1.5">
                <span className="block text-muted">Speed / State</span>
                <span className="font-semibold text-on-surface tabular-nums">
                  {(currentPoint.speedMps * 3.6).toFixed(1)} km/h · {currentPoint.motionState}
                </span>
              </div>
              <div className="bg-surface border border-outline-variant rounded-sm px-2.5 py-1.5">
                <span className="block text-muted">Step Delta</span>
                <span className="font-semibold text-on-surface tabular-nums">
                  +{currentPoint.distanceDeltaMeters.toFixed(1)} m
                </span>
              </div>
              <div className="bg-surface border border-outline-variant rounded-sm px-2.5 py-1.5">
                <span className="block text-muted">GPS Accuracy</span>
                <span className="font-semibold text-on-surface tabular-nums">
                  ±{currentPoint.accuracyMeters.toFixed(1)} m
                </span>
              </div>
              <div className="bg-surface border border-outline-variant rounded-sm px-2.5 py-1.5">
                <span className="block text-muted">Heading / Role</span>
                <span className="font-semibold text-on-surface tabular-nums">
                  {Math.round(currentPoint.headingDeg)}° · {currentPoint.role}
                </span>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-background border border-outline-variant rounded-md px-4 py-3 text-xs text-on-surface-variant">
          No GPS motion breadcrumbs were recorded for this trip yet. Pickup, drop-off, and SOS
          trigger markers are plotted above.
        </div>
      )}
    </div>
  );
}
