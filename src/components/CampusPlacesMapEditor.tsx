'use client';

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';

export interface CampusZoneItem {
  id: string;
  code: string;
  name: string;
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  isActive: boolean;
  placesCount?: number;
}

export interface CampusPlaceItem {
  id: string;
  zoneId: string;
  zone?: { id: string; code: string; name: string };
  name: string;
  category: string;
  aliases: string[];
  lat: number;
  lng: number;
  isQuickPick: boolean;
  isActive: boolean;
}

const FUD_CENTER: [number, number] = [11.7104, 9.3826];

function createPlaceIcon(active: boolean, selected: boolean) {
  const fill = selected ? '#F5B301' : active ? '#0F6B3E' : '#83958C';
  const stroke = selected ? '#10201A' : '#FFFFFF';
  const size = selected ? 20 : 14;
  return L.divIcon({
    className: 'fud-place-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:4px;background:${fill};border:2px solid ${stroke};box-shadow:0 1px 3px rgba(16,32,26,0.35);"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function createDraftPinIcon() {
  return L.divIcon({
    className: 'fud-draft-pin',
    html: `<div style="position:relative;width:24px;height:24px;display:flex;align-items:center;justify-content:center;">
      <div style="width:18px;height:18px;border-radius:4px;background:#F5B301;border:2.5px solid #10201A;box-shadow:0 2px 6px rgba(16,32,26,0.45);"></div>
    </div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

export default function CampusPlacesMapEditor({
  zones,
  places,
  selectedPlaceId,
  draftCoords,
  canEdit,
  onSelectPlace,
  onPickCoordinates,
}: {
  zones: CampusZoneItem[];
  places: CampusPlaceItem[];
  selectedPlaceId: string | null;
  draftCoords: { lat: number; lng: number };
  canEdit: boolean;
  onSelectPlace: (place: CampusPlaceItem) => void;
  onPickCoordinates: (lat: number, lng: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const zonesLayerRef = useRef<L.LayerGroup | null>(null);
  const placesLayerRef = useRef<L.LayerGroup | null>(null);
  const draftMarkerRef = useRef<L.Marker | null>(null);

  const onPickRef = useRef(onPickCoordinates);
  const onSelectRef = useRef(onSelectPlace);
  const canEditRef = useRef(canEdit);

  useEffect(() => {
    onPickRef.current = onPickCoordinates;
    onSelectRef.current = onSelectPlace;
    canEditRef.current = canEdit;
  }, [onPickCoordinates, onSelectPlace, canEdit]);

  const [layerMode, setLayerMode] = useState<'satellite' | 'street'>('satellite');

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: FUD_CENTER,
      zoom: 16,
      maxZoom: 20,
      minZoom: 13,
      zoomControl: true,
    });

    zonesLayerRef.current = L.layerGroup().addTo(map);
    placesLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (event: L.LeafletMouseEvent) => {
      if (!canEditRef.current) return;
      const lat = Number(event.latlng.lat.toFixed(7));
      const lng = Number(event.latlng.lng.toFixed(7));
      onPickRef.current(lat, lng);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      zonesLayerRef.current = null;
      placesLayerRef.current = null;
      draftMarkerRef.current = null;
    };
  }, []);

  // Switch between Satellite (Esri World Imagery) and Street (OpenStreetMap)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const url =
      layerMode === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

    const attribution =
      layerMode === 'satellite'
        ? 'Esri World Imagery'
        : '&copy; OpenStreetMap contributors';

    tileLayerRef.current = L.tileLayer(url, {
      attribution,
      maxZoom: 20,
      maxNativeZoom: layerMode === 'satellite' ? 18 : 19,
    }).addTo(map);
  }, [layerMode]);

  // Render pricing zone boundaries
  useEffect(() => {
    const group = zonesLayerRef.current;
    if (!group) return;
    group.clearLayers();

    for (const zone of zones) {
      L.circle([zone.centerLat, zone.centerLng], {
        radius: zone.radiusMeters,
        color: zone.isActive ? '#0F6B3E' : '#83958C',
        weight: 1.5,
        dashArray: zone.isActive ? undefined : '4 4',
        fillColor: zone.isActive ? '#0F6B3E' : '#83958C',
        fillOpacity: 0.08,
      })
        .bindTooltip(`${zone.name} (${zone.code})`, { direction: 'center', sticky: false })
        .addTo(group);
    }
  }, [zones]);

  // Render campus place pins
  useEffect(() => {
    const group = placesLayerRef.current;
    if (!group) return;
    group.clearLayers();

    for (const place of places) {
      const isSelected = place.id === selectedPlaceId;
      const marker = L.marker([place.lat, place.lng], {
        icon: createPlaceIcon(place.isActive, isSelected),
        zIndexOffset: isSelected ? 400 : 100,
      });

      marker.bindTooltip(
        `${place.name} — ${place.zone?.name ?? place.zoneId}${place.isQuickPick ? ' (Quick Pick)' : ''}`,
        { direction: 'top', offset: [0, -8] },
      );

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectRef.current(place);
      });

      marker.addTo(group);
    }
  }, [places, selectedPlaceId]);

  // Render draggable draft pin for exact 7-decimal placement
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!draftMarkerRef.current) {
      const marker = L.marker([draftCoords.lat, draftCoords.lng], {
        icon: createDraftPinIcon(),
        draggable: canEdit,
        zIndexOffset: 900,
      }).addTo(map);

      marker.bindTooltip(
        canEdit ? 'Drag pin or click map to set exact 7-decimal location' : 'Selected coordinates',
        { direction: 'top', offset: [0, -12] },
      );

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onPickRef.current(Number(pos.lat.toFixed(7)), Number(pos.lng.toFixed(7)));
      });

      draftMarkerRef.current = marker;
    } else {
      draftMarkerRef.current.setLatLng([draftCoords.lat, draftCoords.lng]);
      if (canEdit) {
        draftMarkerRef.current.dragging?.enable();
      } else {
        draftMarkerRef.current.dragging?.disable();
      }
    }
  }, [draftCoords.lat, draftCoords.lng, canEdit]);

  return (
    <div className="relative w-full h-[460px] rounded-md overflow-hidden border border-outline-variant bg-surface-variant">
      <div ref={containerRef} className="w-full h-full" />

      {/* Top-right Street / Satellite switcher */}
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

      {/* Bottom-left coordinate HUD & legend */}
      <div className="absolute bottom-3 left-3 z-[400] bg-surface/95 border border-outline-variant rounded-md px-3 py-2 text-xs text-on-surface flex flex-wrap items-center gap-3 shadow-sm">
        <span className="font-mono font-semibold tabular-nums">
          {draftCoords.lat.toFixed(7)}, {draftCoords.lng.toFixed(7)}
        </span>
        <span className="text-on-surface-variant">|</span>
        <span className="flex items-center gap-1.5 text-on-surface-variant">
          <span className="inline-block w-2.5 h-2.5 rounded-[2px] bg-primary" />
          Active Place
        </span>
        <span className="flex items-center gap-1.5 text-on-surface-variant">
          <span className="inline-block w-2.5 h-2.5 rounded-[2px] bg-accent border border-on-background" />
          Draft Pin
        </span>
      </div>
    </div>
  );
}
