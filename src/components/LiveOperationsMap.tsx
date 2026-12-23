'use client';

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';

export interface OnlineBikerLive {
  bikerId: string;
  fullName: string;
  plateNumber: string;
  lat: number;
  lng: number;
  headingDeg: number;
  speedMps: number;
  accuracyMeters: number;
  motionState: string;
  onTrip: boolean;
  lastSeenAt: string;
}

export interface AnonymousUserDot {
  lat: number;
  lng: number;
  accuracyMeters: number;
  motionState: string;
  onTrip: boolean;
  lastSeenAt: string;
}

export interface DemandZonePoint {
  zoneId: string;
  code: string;
  name: string;
  lat: number;
  lng: number;
  radiusMeters?: number;
  polygon?: Array<{ lat: number; lng: number }> | null;
  ridesLastHour: number;
  demandLevel: 'HIGH' | 'BUSY' | 'NORMAL' | string;
}

const FUD_CENTER: [number, number] = [11.707, 9.367];

function createBikerIcon(onTrip: boolean, headingDeg: number, selected: boolean) {
  const bg = onTrip ? '#F5B301' : '#0F6B3E';
  const fg = onTrip ? '#10201A' : '#FFFFFF';
  const ring = selected ? '0 0 0 3px #10201A' : '0 1px 4px rgba(16,32,26,0.4)';
  return L.divIcon({
    className: 'fud-live-biker-pin',
    html: `<div style="width:26px;height:26px;border-radius:6px;background:${bg};color:${fg};border:2px solid #FFFFFF;box-shadow:${ring};display:flex;align-items:center;justify-content:center;transform:rotate(${Math.round(headingDeg)}deg);">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <path d="M12 3L19 20L12 16.5L5 20L12 3Z" fill="currentColor"/>
      </svg>
    </div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

export default function LiveOperationsMap({
  bikers,
  anonymousUsers = [],
  showAnonymousUsers = true,
  demandHeatmap,
  selectedBikerId,
  onSelectBiker,
}: {
  bikers: OnlineBikerLive[];
  anonymousUsers?: AnonymousUserDot[];
  showAnonymousUsers?: boolean;
  demandHeatmap: DemandZonePoint[];
  selectedBikerId: string | null;
  onSelectBiker: (biker: OnlineBikerLive) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const labelLayerRef = useRef<L.LayerGroup | null>(null);
  const demandLayerRef = useRef<L.LayerGroup | null>(null);
  const usersLayerRef = useRef<L.LayerGroup | null>(null);
  const bikersLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectBiker);

  useEffect(() => {
    onSelectRef.current = onSelectBiker;
  }, [onSelectBiker]);

  const [layerMode, setLayerMode] = useState<'satellite' | 'street'>('satellite');

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: FUD_CENTER,
      zoom: 15,
      maxZoom: 20,
      minZoom: 10,
      zoomControl: true,
    });

    demandLayerRef.current = L.layerGroup().addTo(map);
    usersLayerRef.current = L.layerGroup().addTo(map);
    bikersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      labelLayerRef.current = null;
      demandLayerRef.current = null;
      usersLayerRef.current = null;
      bikersLayerRef.current = null;
    };
  }, []);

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

  useEffect(() => {
    const group = demandLayerRef.current;
    if (!group) return;
    group.clearLayers();

    for (const zone of demandHeatmap) {
      const color =
        zone.demandLevel === 'HIGH'
          ? '#D64545'
          : zone.demandLevel === 'BUSY'
            ? '#E67E22'
            : '#0F6B3E';
      const radius =
        zone.radiusMeters ??
        (zone.demandLevel === 'HIGH' ? 190 : zone.demandLevel === 'BUSY' ? 145 : 100);
      const hasPolygon = Array.isArray(zone.polygon) && zone.polygon.length >= 3;

      const shape: L.Path = hasPolygon
        ? L.polygon(
            zone.polygon!.map((pt) => [pt.lat, pt.lng] as [number, number]),
            {
              color,
              weight: 1.5,
              fillColor: color,
              fillOpacity: zone.demandLevel === 'NORMAL' ? 0.08 : 0.18,
            },
          )
        : L.circle([zone.lat, zone.lng], {
            radius,
            color,
            weight: 1.5,
            fillColor: color,
            fillOpacity: zone.demandLevel === 'NORMAL' ? 0.08 : 0.18,
          });

      shape
        .bindTooltip(`${zone.name}: ${zone.ridesLastHour} rides/hr (${zone.demandLevel})`, {
          direction: 'center',
        })
        .addTo(group);
    }
  }, [demandHeatmap]);

  // Render active users strictly as anonymous blue dots — zero name, email, phone, or tooltip PII
  useEffect(() => {
    const group = usersLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!showAnonymousUsers) return;

    for (const userDot of anonymousUsers) {
      L.circleMarker([userDot.lat, userDot.lng], {
        radius: 5.5,
        color: '#FFFFFF',
        weight: 1.75,
        fillColor: userDot.onTrip ? '#0284C7' : '#2563EB',
        fillOpacity: 0.92,
        interactive: false,
      }).addTo(group);
    }
  }, [anonymousUsers, showAnonymousUsers]);

  useEffect(() => {
    const group = bikersLayerRef.current;
    if (!group) return;
    group.clearLayers();

    for (const biker of bikers) {
      const selected = biker.bikerId === selectedBikerId;
      const speedKmh = (biker.speedMps * 3.6).toFixed(1);
      const marker = L.marker([biker.lat, biker.lng], {
        icon: createBikerIcon(biker.onTrip, biker.headingDeg, selected),
        zIndexOffset: selected ? 600 : 200,
      });

      marker.bindTooltip(
        `${biker.plateNumber} · ${biker.fullName} · ${biker.onTrip ? 'On Trip' : 'Available'} (${speedKmh} km/h)`,
        { direction: 'top', offset: [0, -14] },
      );

      marker.on('click', () => {
        onSelectRef.current(biker);
      });

      marker.addTo(group);
    }
  }, [bikers, selectedBikerId]);

  return (
    <div className="relative w-full h-[480px] rounded-md overflow-hidden border border-outline-variant bg-surface-variant">
      <div ref={containerRef} className="w-full h-full" />

      <div className="absolute top-3 right-3 z-[400] flex items-center bg-surface border border-outline-variant rounded-md p-0.5 shadow-sm">
        <button
          type="button"
          onClick={() => setLayerMode('satellite')}
          className={`px-2.5 py-1 text-xs font-semibold rounded-sm transition-colors ${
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
          className={`px-2.5 py-1 text-xs font-semibold rounded-sm transition-colors ${
            layerMode === 'street'
              ? 'bg-primary text-on-primary'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          Street
        </button>
      </div>

      <div className="absolute bottom-3 left-3 z-[400] bg-surface/95 border border-outline-variant rounded-md px-3 py-2 text-xs text-on-surface-variant flex flex-wrap items-center gap-3 shadow-sm">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-[2px] bg-primary" />
          Available Biker
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-[2px] bg-accent border border-on-background" />
          On Active Trip
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#2563EB] border border-surface" />
          Active User (Anonymous Dot)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-danger/50 border border-danger" />
          High Demand Zone
        </span>
      </div>
    </div>
  );
}
