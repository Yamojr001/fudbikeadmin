'use client';

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface CampusZoneItem {
  id: string;
  code: string;
  name: string;
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  polygon?: LatLngPoint[] | null;
  shapeType?: 'POLYGON' | 'CIRCLE';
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

export type MapDrawMode = 'marker' | 'circle' | 'polygon';

const FUD_CENTER: [number, number] = [11.707, 9.367];

function haversineMeters(a: LatLngPoint, b: LatLngPoint): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** Projects an east-side edge handle coordinate at `radiusMeters` from `center`. */
function offsetEastMeters(center: LatLngPoint, radiusMeters: number): LatLngPoint {
  const metersPerDegLng = 111_320 * Math.cos((center.lat * Math.PI) / 180);
  const dLng = metersPerDegLng > 0 ? radiusMeters / metersPerDegLng : 0.001;
  return {
    lat: center.lat,
    lng: Number((center.lng + dLng).toFixed(7)),
  };
}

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

function createCircleCenterIcon() {
  return L.divIcon({
    className: 'fud-circle-center',
    html: `<div style="width:20px;height:20px;border-radius:50%;background:#F5B301;border:2.5px solid #10201A;box-shadow:0 2px 5px rgba(16,32,26,0.4);"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

function createRadiusHandleIcon() {
  return L.divIcon({
    className: 'fud-radius-handle',
    html: `<div style="width:18px;height:18px;border-radius:4px;background:#FFFFFF;border:2.5px solid #0F6B3E;box-shadow:0 2px 5px rgba(16,32,26,0.35);cursor:ew-resize;"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function createVertexIcon(index: number) {
  return L.divIcon({
    className: 'fud-polygon-vertex',
    html: `<div style="width:22px;height:22px;border-radius:4px;background:#F5B301;color:#10201A;border:2px solid #10201A;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(16,32,26,0.4);">${index + 1}</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

export default function CampusPlacesMapEditor({
  zones,
  places,
  selectedPlaceId,
  selectedZoneId,
  drawMode,
  draftCoords,
  draftCircleCenter,
  draftCircleRadius,
  draftPolygon,
  canEdit,
  focusTarget,
  onDrawModeChange,
  onSelectPlace,
  onSelectZone,
  onPickCoordinates,
  onCircleChange,
  onPolygonChange,
}: {
  zones: CampusZoneItem[];
  places: CampusPlaceItem[];
  selectedPlaceId: string | null;
  selectedZoneId: string | null;
  drawMode: MapDrawMode;
  draftCoords: LatLngPoint;
  draftCircleCenter: LatLngPoint;
  draftCircleRadius: number;
  draftPolygon: LatLngPoint[];
  canEdit: boolean;
  focusTarget?: { lat: number; lng: number; zoom?: number; nonce: number } | null;
  onDrawModeChange: (mode: MapDrawMode) => void;
  onSelectPlace: (place: CampusPlaceItem) => void;
  onSelectZone: (zone: CampusZoneItem) => void;
  onPickCoordinates: (lat: number, lng: number) => void;
  onCircleChange: (center: LatLngPoint, radiusMeters: number) => void;
  onPolygonChange: (points: LatLngPoint[]) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const labelLayerRef = useRef<L.LayerGroup | null>(null);
  const zonesLayerRef = useRef<L.LayerGroup | null>(null);
  const placesLayerRef = useRef<L.LayerGroup | null>(null);
  const draftLayerRef = useRef<L.LayerGroup | null>(null);

  const drawModeRef = useRef(drawMode);
  const canEditRef = useRef(canEdit);
  const onPickRef = useRef(onPickCoordinates);
  const onSelectPlaceRef = useRef(onSelectPlace);
  const onSelectZoneRef = useRef(onSelectZone);
  const onCircleChangeRef = useRef(onCircleChange);
  const onPolygonChangeRef = useRef(onPolygonChange);
  const draftCircleRadiusRef = useRef(draftCircleRadius);
  const draftPolygonRef = useRef(draftPolygon);

  useEffect(() => {
    drawModeRef.current = drawMode;
    canEditRef.current = canEdit;
    onPickRef.current = onPickCoordinates;
    onSelectPlaceRef.current = onSelectPlace;
    onSelectZoneRef.current = onSelectZone;
    onCircleChangeRef.current = onCircleChange;
    onPolygonChangeRef.current = onPolygonChange;
    draftCircleRadiusRef.current = draftCircleRadius;
    draftPolygonRef.current = draftPolygon;
  }, [
    drawMode,
    canEdit,
    onPickCoordinates,
    onSelectPlace,
    onSelectZone,
    onCircleChange,
    onPolygonChange,
    draftCircleRadius,
    draftPolygon,
  ]);

  const [layerMode, setLayerMode] = useState<'satellite' | 'street'>('satellite');

  // Initialize Leaflet map once — minZoom 10 supports FUD campus AND all off-campus Dutse areas
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: FUD_CENTER,
      zoom: 15,
      maxZoom: 20,
      minZoom: 10,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    zonesLayerRef.current = L.layerGroup().addTo(map);
    placesLayerRef.current = L.layerGroup().addTo(map);
    draftLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (event: L.LeafletMouseEvent) => {
      if (!canEditRef.current) return;
      const lat = Number(event.latlng.lat.toFixed(7));
      const lng = Number(event.latlng.lng.toFixed(7));
      const mode = drawModeRef.current;

      if (mode === 'marker') {
        onPickRef.current(lat, lng);
      } else if (mode === 'circle') {
        onCircleChangeRef.current({ lat, lng }, draftCircleRadiusRef.current);
      } else if (mode === 'polygon') {
        onPolygonChangeRef.current([...draftPolygonRef.current, { lat, lng }]);
      }
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      labelLayerRef.current = null;
      zonesLayerRef.current = null;
      placesLayerRef.current = null;
      draftLayerRef.current = null;
    };
  }, []);

  // Recenter smoothly when Admin focuses on an edited zone/place or jumps to FUD Campus
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusTarget) return;
    map.setView([focusTarget.lat, focusTarget.lng], focusTarget.zoom ?? Math.max(map.getZoom(), 15), {
      animate: true,
    });
  }, [focusTarget]);

  // Switch between Satellite (Esri World Imagery) and Street (OpenStreetMap)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    if (labelLayerRef.current) {
      map.removeLayer(labelLayerRef.current);
      labelLayerRef.current = null;
    }

    const url =
      layerMode === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

    const attribution =
      layerMode === 'satellite'
        ? 'Esri World Imagery & Labels'
        : '&copy; OpenStreetMap contributors';

    tileLayerRef.current = L.tileLayer(url, {
      attribution,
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

  // Render saved zone boundaries (both Polygon and Circle zones!)
  useEffect(() => {
    const group = zonesLayerRef.current;
    if (!group) return;
    group.clearLayers();

    for (const zone of zones) {
      // Hide archived zones unless currently selected for inspection/editing
      if (!zone.isActive && zone.id !== selectedZoneId) {
        continue;
      }
      // Hide the saved copy of a zone currently being reshaped in circle/polygon edit mode
      if (zone.id === selectedZoneId && (drawMode === 'circle' || drawMode === 'polygon')) {
        continue;
      }

      const isSelected = zone.id === selectedZoneId;
      const strokeColor = isSelected ? '#F5B301' : zone.isActive ? '#0F6B3E' : '#83958C';
      const hasPolygon = Array.isArray(zone.polygon) && zone.polygon.length >= 3;

      const shape: L.Path = hasPolygon
        ? L.polygon(
            zone.polygon!.map((pt) => [pt.lat, pt.lng] as [number, number]),
            {
              color: strokeColor,
              weight: isSelected ? 2.5 : 1.75,
              dashArray: zone.isActive ? undefined : '4 4',
              fillColor: strokeColor,
              fillOpacity: isSelected ? 0.16 : 0.1,
            },
          )
        : L.circle([zone.centerLat, zone.centerLng], {
            radius: zone.radiusMeters,
            color: strokeColor,
            weight: isSelected ? 2.5 : 1.5,
            dashArray: zone.isActive ? undefined : '4 4',
            fillColor: strokeColor,
            fillOpacity: isSelected ? 0.16 : 0.08,
          });

      const shapeLabel = hasPolygon
        ? `Polygon · ${zone.polygon!.length} pts`
        : `Circle · ${zone.radiusMeters}m`;
      shape.bindTooltip(`${zone.name} (${zone.code}) — ${shapeLabel}`, {
        direction: 'center',
        sticky: false,
      });

      shape.on('click', (e) => {
        // In polygon/circle drawing mode, let clicks pass through onto the map unless editing inactive shapes
        if (canEditRef.current && drawModeRef.current === 'polygon') return;
        if (canEditRef.current && drawModeRef.current === 'circle') return;
        if (canEditRef.current && drawModeRef.current === 'marker') return;
        L.DomEvent.stopPropagation(e);
        onSelectZoneRef.current(zone);
      });

      shape.addTo(group);
    }
  }, [zones, selectedZoneId, drawMode]);

  // Render place marker pins
  useEffect(() => {
    const group = placesLayerRef.current;
    if (!group) return;
    group.clearLayers();

    for (const place of places) {
      if (!place.isActive && place.id !== selectedPlaceId) {
        continue;
      }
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
        if (drawModeRef.current === 'polygon' || drawModeRef.current === 'circle') {
          return;
        }
        L.DomEvent.stopPropagation(e);
        onSelectPlaceRef.current(place);
      });

      marker.addTo(group);
    }
  }, [places, selectedPlaceId]);

  // Render active interactive drawing overlay (Marker pin OR Circle + Radius handle OR Polygon + Vertex handles)
  useEffect(() => {
    const group = draftLayerRef.current;
    if (!group) return;
    group.clearLayers();

    if (drawMode === 'marker') {
      const marker = L.marker([draftCoords.lat, draftCoords.lng], {
        icon: createDraftPinIcon(),
        draggable: canEdit,
        zIndexOffset: 900,
      }).addTo(group);

      marker.bindTooltip(
        canEdit ? 'Drag pin or click map to set exact 7-decimal coordinates' : 'Selected coordinates',
        { direction: 'top', offset: [0, -12] },
      );

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onPickRef.current(Number(pos.lat.toFixed(7)), Number(pos.lng.toFixed(7)));
      });
      return;
    }

    if (drawMode === 'circle') {
      const clampedRadius = Math.max(20, Math.min(15_000, Math.round(draftCircleRadius || 180)));

      L.circle([draftCircleCenter.lat, draftCircleCenter.lng], {
        radius: clampedRadius,
        color: '#F5B301',
        weight: 2.5,
        dashArray: '6 4',
        fillColor: '#F5B301',
        fillOpacity: 0.18,
      })
        .bindTooltip(`Draft Circle Zone · Radius ${clampedRadius}m`, { direction: 'center' })
        .addTo(group);

      const centerMarker = L.marker([draftCircleCenter.lat, draftCircleCenter.lng], {
        icon: createCircleCenterIcon(),
        draggable: canEdit,
        zIndexOffset: 950,
      }).addTo(group);

      centerMarker.bindTooltip('Drag center or click map to reposition circle zone', {
        direction: 'top',
        offset: [0, -10],
      });

      centerMarker.on('dragend', () => {
        const pos = centerMarker.getLatLng();
        onCircleChangeRef.current(
          { lat: Number(pos.lat.toFixed(7)), lng: Number(pos.lng.toFixed(7)) },
          clampedRadius,
        );
      });

      if (canEdit) {
        const edgePt = offsetEastMeters(draftCircleCenter, clampedRadius);
        const radiusHandle = L.marker([edgePt.lat, edgePt.lng], {
          icon: createRadiusHandleIcon(),
          draggable: true,
          zIndexOffset: 960,
        }).addTo(group);

        radiusHandle.bindTooltip(`Drag edge handle to resize (${clampedRadius}m)`, {
          direction: 'right',
          offset: [10, 0],
        });

        radiusHandle.on('dragend', () => {
          const pos = radiusHandle.getLatLng();
          const newDist = Math.round(
            haversineMeters(draftCircleCenter, { lat: pos.lat, lng: pos.lng }),
          );
          const bounded = Math.max(20, Math.min(15_000, newDist));
          onCircleChangeRef.current(draftCircleCenter, bounded);
        });
      }
      return;
    }

    if (drawMode === 'polygon') {
      if (draftPolygon.length >= 3) {
        L.polygon(
          draftPolygon.map((pt) => [pt.lat, pt.lng] as [number, number]),
          {
            color: '#F5B301',
            weight: 2.5,
            dashArray: '6 4',
            fillColor: '#F5B301',
            fillOpacity: 0.2,
          },
        ).addTo(group);
      } else if (draftPolygon.length === 2) {
        L.polyline(
          draftPolygon.map((pt) => [pt.lat, pt.lng] as [number, number]),
          {
            color: '#F5B301',
            weight: 2.5,
            dashArray: '6 4',
          },
        ).addTo(group);
      }

      draftPolygon.forEach((pt, idx) => {
        const vertexMarker = L.marker([pt.lat, pt.lng], {
          icon: createVertexIcon(idx),
          draggable: canEdit,
          zIndexOffset: 950 + idx,
        }).addTo(group);

        vertexMarker.bindTooltip(
          canEdit
            ? `Point ${idx + 1} — drag to move, right-click to remove`
            : `Point ${idx + 1}`,
          { direction: 'top', offset: [0, -10] },
        );

        vertexMarker.on('dragend', () => {
          const pos = vertexMarker.getLatLng();
          const next = [...draftPolygonRef.current];
          next[idx] = {
            lat: Number(pos.lat.toFixed(7)),
            lng: Number(pos.lng.toFixed(7)),
          };
          onPolygonChangeRef.current(next);
        });

        vertexMarker.on('contextmenu', (e) => {
          L.DomEvent.stopPropagation(e);
          if (!canEditRef.current) return;
          const next = draftPolygonRef.current.filter((_, i) => i !== idx);
          onPolygonChangeRef.current(next);
        });
      });
    }
  }, [drawMode, draftCoords, draftCircleCenter, draftCircleRadius, draftPolygon, canEdit]);

  const activeCoords =
    drawMode === 'marker'
      ? draftCoords
      : drawMode === 'circle'
        ? draftCircleCenter
        : draftPolygon[draftPolygon.length - 1] ?? draftCoords;

  return (
    <div className="relative w-full h-[520px] rounded-md overflow-hidden border border-outline-variant bg-surface-variant">
      <div ref={containerRef} className="w-full h-full" />

      {/* Top-left Map Marking Tool Selector (Marker / Circle / Polygon) */}
      {canEdit && (
        <div
          className="absolute top-3 left-14 z-[400] flex flex-wrap items-center gap-1 bg-surface border border-outline-variant rounded-md p-1 shadow-sm"
          role="toolbar"
          aria-label="Map drawing tools"
        >
          <button
            type="button"
            onClick={() => onDrawModeChange('marker')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-sm transition-colors ${
              drawMode === 'marker'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-variant'
            }`}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 21s7-6.2 7-11.5A7 7 0 1 0 5 9.5C5 14.8 12 21 12 21Z"
                stroke="currentColor"
                strokeWidth="2"
              />
              <circle cx="12" cy="9.5" r="2.2" fill="currentColor" />
            </svg>
            Place Marker
          </button>

          <button
            type="button"
            onClick={() => onDrawModeChange('circle')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-sm transition-colors ${
              drawMode === 'circle'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-variant'
            }`}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2" />
              <circle cx="12" cy="12" r="2" fill="currentColor" />
            </svg>
            Circle Zone
          </button>

          <button
            type="button"
            onClick={() => onDrawModeChange('polygon')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-sm transition-colors ${
              drawMode === 'polygon'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-variant'
            }`}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <polygon
                points="5,8 13,4 20,10 16,19 7,18"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
              />
              <circle cx="5" cy="8" r="1.8" fill="currentColor" />
              <circle cx="13" cy="4" r="1.8" fill="currentColor" />
              <circle cx="20" cy="10" r="1.8" fill="currentColor" />
              <circle cx="16" cy="19" r="1.8" fill="currentColor" />
              <circle cx="7" cy="18" r="1.8" fill="currentColor" />
            </svg>
            Polygon Zone
          </button>
        </div>
      )}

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
          {activeCoords.lat.toFixed(7)}, {activeCoords.lng.toFixed(7)}
        </span>
        <span className="text-on-surface-variant">|</span>
        <span className="flex items-center gap-1.5 text-on-surface-variant">
          <span className="inline-block w-2.5 h-2.5 rounded-[2px] bg-primary" />
          Place / Saved Zone
        </span>
        <span className="flex items-center gap-1.5 text-on-surface-variant">
          <span className="inline-block w-2.5 h-2.5 rounded-[2px] bg-accent border border-on-background" />
          {drawMode === 'marker'
            ? 'Draft Pin'
            : drawMode === 'circle'
              ? `Draft Circle (${draftCircleRadius}m)`
              : `Draft Polygon (${draftPolygon.length} pts)`}
        </span>
      </div>
    </div>
  );
}
