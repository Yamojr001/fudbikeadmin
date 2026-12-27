'use client';

import dynamic from 'next/dynamic';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { EditPencil, Plus, Refresh, Search, Trash, Undo } from 'iconoir-react';
import { useAdminAuth } from '@/components/AdminAuthProvider';
import { AdminShell } from '@/components/AdminShell';
import type {
  CampusPlaceItem,
  CampusZoneItem,
  LatLngPoint,
  MapDrawMode,
} from '@/components/CampusPlacesMapEditor';
import { apiFetch } from '@/lib/api';
import { formatKoboToNaira } from '@/lib/format';

const CampusPlacesMapEditor = dynamic(
  () => import('@/components/CampusPlacesMapEditor'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[520px] rounded-md border border-outline-variant bg-surface-variant flex items-center justify-center text-sm text-on-surface-variant">
        Loading FUD campus &amp; off-campus map studio...
      </div>
    ),
  },
);

interface ZoneFareItem {
  id: string;
  originZoneId: string;
  destinationZoneId: string;
  originZone?: { id: string; code: string; name: string };
  destinationZone?: { id: string; code: string; name: string };
  fareKobo: number;
  tricycleFareKobo?: number;
  appFeeKobo: number;
  bikerNetWalletKobo: number;
  estMinutes: number;
}

const PLACE_CATEGORIES = [
  'FACULTY',
  'GATE',
  'HOSTEL',
  'LIBRARY',
  'ADMIN',
  'HEALTH',
  'COMMERCIAL',
  'OTHER',
] as const;

const FUD_DEFAULT_COORDS: LatLngPoint = { lat: 11.707, lng: 9.367 };

function estimatePolygonAreaSqMeters(points: LatLngPoint[]): number {
  if (points.length < 3) return 0;
  const meanLatRad =
    (points.reduce((acc, p) => acc + p.lat, 0) / points.length) * (Math.PI / 180);
  const metersPerDegLat = 111_132.954;
  const metersPerDegLng = 111_320 * Math.cos(meanLatRad);
  let area = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const x1 = points[j].lng * metersPerDegLng;
    const y1 = points[j].lat * metersPerDegLat;
    const x2 = points[i].lng * metersPerDegLng;
    const y2 = points[i].lat * metersPerDegLat;
    area += x1 * y2 - x2 * y1;
  }
  return Math.abs(area) / 2;
}

function formatAreaLabel(sqMeters: number): string {
  if (sqMeters <= 0) return '—';
  if (sqMeters >= 1_000_000) return `${(sqMeters / 1_000_000).toFixed(2)} km²`;
  if (sqMeters >= 10_000) return `${(sqMeters / 10_000).toFixed(2)} ha`;
  return `${Math.round(sqMeters).toLocaleString()} m²`;
}

function computePolygonCentroid(points: LatLngPoint[]): LatLngPoint {
  if (points.length === 0) return FUD_DEFAULT_COORDS;
  const sum = points.reduce(
    (acc, p) => ({ lat: acc.lat + p.lat, lng: acc.lng + p.lng }),
    { lat: 0, lng: 0 },
  );
  return {
    lat: Number((sum.lat / points.length).toFixed(7)),
    lng: Number((sum.lng / points.length).toFixed(7)),
  };
}

export default function CampusPlacesAndFaresPage() {
  const { user } = useAdminAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const [zones, setZones] = useState<CampusZoneItem[]>([]);
  const [places, setPlaces] = useState<CampusPlaceItem[]>([]);
  const [fares, setFares] = useState<ZoneFareItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Active map tool: place pin marker vs circle zone vs polygon zone
  const [drawMode, setDrawMode] = useState<MapDrawMode>('marker');
  const [focusTarget, setFocusTarget] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
    nonce: number;
  } | null>(null);

  // Place marker editor state
  const [editingPlaceId, setEditingPlaceId] = useState<string | null>(null);
  const [placeName, setPlaceName] = useState('');
  const [placeZoneId, setPlaceZoneId] = useState('');
  const [placeCategory, setPlaceCategory] =
    useState<(typeof PLACE_CATEGORIES)[number]>('FACULTY');
  const [placeAliases, setPlaceAliases] = useState('');
  const [placeLat, setPlaceLat] = useState(FUD_DEFAULT_COORDS.lat.toFixed(7));
  const [placeLng, setPlaceLng] = useState(FUD_DEFAULT_COORDS.lng.toFixed(7));
  const [placeQuickPick, setPlaceQuickPick] = useState(true);
  const [savingPlace, setSavingPlace] = useState(false);

  // Zone shape editor state (supports both Circle and Polygon for Campus & Off-Campus zones)
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [zoneCode, setZoneCode] = useState('');
  const [zoneName, setZoneName] = useState('');
  const [zoneCenterLat, setZoneCenterLat] = useState(FUD_DEFAULT_COORDS.lat.toFixed(7));
  const [zoneCenterLng, setZoneCenterLng] = useState(FUD_DEFAULT_COORDS.lng.toFixed(7));
  const [zoneRadius, setZoneRadius] = useState('250');
  const [zonePolygon, setZonePolygon] = useState<LatLngPoint[]>([]);
  const [zoneActive, setZoneActive] = useState(true);
  const [savingZone, setSavingZone] = useState(false);

  // Place filter
  const [searchQuery, setSearchQuery] = useState('');

  // Editable fare matrix state
  const [fareDrafts, setFareDrafts] = useState<
    Record<string, { fareNaira: string; tricycleFareNaira: string; estMinutes: string; dirty: boolean }>
  >({});
  const [symmetricFares, setSymmetricFares] = useState(true);
  const [savingFares, setSavingFares] = useState(false);

  // Add new fare route pair
  const [newOriginZoneId, setNewOriginZoneId] = useState('');
  const [newDestZoneId, setNewDestZoneId] = useState('');
  const [newFareNaira, setNewFareNaira] = useState('200');
  const [newTricycleFareNaira, setNewTricycleFareNaira] = useState('150');
  const [newEstMinutes, setNewEstMinutes] = useState('5');

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [zonesData, placesData, faresData] = await Promise.all([
        apiFetch<CampusZoneItem[]>('/admin/zones'),
        apiFetch<CampusPlaceItem[]>('/admin/places'),
        apiFetch<ZoneFareItem[]>('/admin/fares'),
      ]);
      setZones(zonesData);
      setPlaces(placesData);
      setFares(faresData);

      setPlaceZoneId((prev) => prev || zonesData[0]?.id || '');
      setNewOriginZoneId((prev) => prev || zonesData[0]?.id || '');
      setNewDestZoneId((prev) => prev || zonesData[1]?.id || '');

      const nextDrafts: Record<
        string,
        { fareNaira: string; tricycleFareNaira: string; estMinutes: string; dirty: boolean }
      > = {};
      for (const f of faresData) {
        const triKobo = f.tricycleFareKobo ?? f.fareKobo;
        nextDrafts[f.id] = {
          fareNaira: String(Math.round(f.fareKobo / 100)),
          tricycleFareNaira: String(Math.round(triKobo / 100)),
          estMinutes: String(f.estMinutes),
          dirty: false,
        };
      }
      setFareDrafts(nextDrafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load map catalog');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const draftCoords = useMemo<LatLngPoint>(() => {
    const lat = Number.parseFloat(placeLat);
    const lng = Number.parseFloat(placeLng);
    return {
      lat: Number.isFinite(lat) ? lat : FUD_DEFAULT_COORDS.lat,
      lng: Number.isFinite(lng) ? lng : FUD_DEFAULT_COORDS.lng,
    };
  }, [placeLat, placeLng]);

  const draftCircleCenter = useMemo<LatLngPoint>(() => {
    const lat = Number.parseFloat(zoneCenterLat);
    const lng = Number.parseFloat(zoneCenterLng);
    return {
      lat: Number.isFinite(lat) ? lat : FUD_DEFAULT_COORDS.lat,
      lng: Number.isFinite(lng) ? lng : FUD_DEFAULT_COORDS.lng,
    };
  }, [zoneCenterLat, zoneCenterLng]);

  const draftCircleRadiusNum = useMemo(() => {
    const parsed = Number.parseInt(zoneRadius, 10);
    if (!Number.isFinite(parsed)) return 250;
    return Math.max(20, Math.min(15_000, parsed));
  }, [zoneRadius]);

  const draftPolygonArea = useMemo(
    () => estimatePolygonAreaSqMeters(zonePolygon),
    [zonePolygon],
  );

  function focusMap(lat: number, lng: number, zoom?: number) {
    setFocusTarget({ lat, lng, zoom, nonce: Date.now() });
  }

  function resetPlaceForm() {
    setEditingPlaceId(null);
    setPlaceName('');
    setPlaceZoneId(zones[0]?.id ?? '');
    setPlaceCategory('FACULTY');
    setPlaceAliases('');
    setPlaceQuickPick(true);
  }

  function resetZoneForm(mode: 'circle' | 'polygon' = 'circle') {
    setEditingZoneId(null);
    setZoneCode('');
    setZoneName('');
    setZoneCenterLat(draftCoords.lat.toFixed(7));
    setZoneCenterLng(draftCoords.lng.toFixed(7));
    setZoneRadius('250');
    setZonePolygon([]);
    setZoneActive(true);
    setDrawMode(mode);
    setError(null);
    setStatusMessage(null);
  }

  function startEditingPlace(place: CampusPlaceItem) {
    setDrawMode('marker');
    setEditingPlaceId(place.id);
    setPlaceName(place.name);
    setPlaceZoneId(place.zoneId);
    setPlaceCategory(
      (PLACE_CATEGORIES.includes(place.category as (typeof PLACE_CATEGORIES)[number])
        ? place.category
        : 'OTHER') as (typeof PLACE_CATEGORIES)[number],
    );
    setPlaceAliases(place.aliases.join(', '));
    setPlaceLat(place.lat.toFixed(7));
    setPlaceLng(place.lng.toFixed(7));
    setPlaceQuickPick(place.isQuickPick);
    setStatusMessage(null);
    focusMap(place.lat, place.lng, 16);
  }

  function startEditingZone(zone: CampusZoneItem) {
    const hasPolygon = Array.isArray(zone.polygon) && zone.polygon.length >= 3;
    setEditingZoneId(zone.id);
    setZoneCode(zone.code);
    setZoneName(zone.name);
    setZoneCenterLat(zone.centerLat.toFixed(7));
    setZoneCenterLng(zone.centerLng.toFixed(7));
    setZoneRadius(String(zone.radiusMeters));
    setZonePolygon(hasPolygon ? zone.polygon! : []);
    setZoneActive(zone.isActive);
    setDrawMode(hasPolygon ? 'polygon' : 'circle');
    setError(null);
    setStatusMessage(null);
    focusMap(zone.centerLat, zone.centerLng, zone.radiusMeters > 1000 ? 13 : 15);
  }

  async function handleSavePlace(e: React.FormEvent) {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setSavingPlace(true);
    setError(null);
    setStatusMessage(null);

    const parsedLat = Number.parseFloat(placeLat);
    const parsedLng = Number.parseFloat(placeLng);
    if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
      setError('Enter valid numeric latitude and longitude coordinates.');
      setSavingPlace(false);
      return;
    }

    const aliases = placeAliases
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (editingPlaceId) {
        await apiFetch(`/admin/places/${editingPlaceId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            zoneId: placeZoneId,
            name: placeName.trim(),
            category: placeCategory,
            lat: parsedLat,
            lng: parsedLng,
            aliases,
            isQuickPick: placeQuickPick,
            isActive: true,
          }),
        });
        setStatusMessage(`Updated place marker "${placeName.trim()}".`);
      } else {
        await apiFetch('/admin/places', {
          method: 'POST',
          body: JSON.stringify({
            zoneId: placeZoneId,
            name: placeName.trim(),
            category: placeCategory,
            lat: parsedLat,
            lng: parsedLng,
            aliases,
            isQuickPick: placeQuickPick,
          }),
        });
        setStatusMessage(`Added "${placeName.trim()}" to the live Student & Biker map.`);
      }
      resetPlaceForm();
      await loadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save place marker');
    } finally {
      setSavingPlace(false);
    }
  }

  async function handleDisablePlace(place: CampusPlaceItem) {
    if (!isSuperAdmin) return;
    if (
      !window.confirm(
        `Delete place marker "${place.name}"? If no historical trips use it, it will be permanently deleted; otherwise it will be archived off the map.`,
      )
    ) {
      return;
    }
    setError(null);
    setStatusMessage(null);
    try {
      const res = await apiFetch<{ deleted?: boolean; mode?: string }>(
        `/admin/places/${place.id}`,
        { method: 'DELETE' },
      );
      setStatusMessage(
        res.deleted
          ? `Deleted place marker "${place.name}" from the map.`
          : `Archived "${place.name}" (preserved for historical trip records and hidden from map).`,
      );
      if (editingPlaceId === place.id) resetPlaceForm();
      await loadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete place marker');
    }
  }

  async function handleDeleteZone(zone: CampusZoneItem) {
    if (!isSuperAdmin) return;
    const placeNote =
      (zone.placesCount ?? 0) > 0
        ? ` and its ${zone.placesCount} place marker(s)`
        : '';
    if (
      !window.confirm(
        `Delete area zone "${zone.name}" (${zone.code})${placeNote}? Unused zones and their route fares are permanently deleted; zones with past trips are archived off the map.`,
      )
    ) {
      return;
    }
    setError(null);
    setStatusMessage(null);
    try {
      const res = await apiFetch<{ deleted?: boolean; mode?: string }>(
        `/admin/zones/${zone.id}`,
        { method: 'DELETE' },
      );
      setStatusMessage(
        res.deleted
          ? `Deleted area zone "${zone.name}" (${zone.code}) from the map.`
          : `Archived area zone "${zone.name}" (hidden from active map while preserving past trip records).`,
      );
      if (editingZoneId === zone.id) {
        setEditingZoneId(null);
        setZoneCode('');
        setZoneName('');
        setZonePolygon([]);
      }
      await loadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete area zone');
    }
  }

  async function handleSaveZone(e: React.FormEvent) {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setSavingZone(true);
    setError(null);
    setStatusMessage(null);

    const isPolygon = drawMode === 'polygon';
    if (isPolygon && zonePolygon.length < 3) {
      setError('Click at least 3 points on the map to form a closed Polygon zone.');
      setSavingZone(false);
      return;
    }

    const center = isPolygon ? computePolygonCentroid(zonePolygon) : draftCircleCenter;
    const radiusMeters = draftCircleRadiusNum;

    try {
      if (editingZoneId) {
        await apiFetch(`/admin/zones/${editingZoneId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: zoneName.trim(),
            centerLat: center.lat,
            centerLng: center.lng,
            ...(isPolygon ? {} : { radiusMeters }),
            polygon: isPolygon ? zonePolygon : null,
            isActive: zoneActive,
          }),
        });
        setStatusMessage(
          `Updated ${isPolygon ? `Polygon (${zonePolygon.length} pts)` : `Circle (${radiusMeters}m)`} zone "${zoneName.trim()}".`,
        );
      } else {
        await apiFetch('/admin/zones', {
          method: 'POST',
          body: JSON.stringify({
            code: zoneCode.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_'),
            name: zoneName.trim(),
            centerLat: center.lat,
            centerLng: center.lng,
            ...(isPolygon ? {} : { radiusMeters }),
            polygon: isPolygon ? zonePolygon : undefined,
          }),
        });
        setStatusMessage(
          `Created ${isPolygon ? `Polygon (${zonePolygon.length} pts)` : `Circle (${radiusMeters}m)`} zone "${zoneName.trim()}". Configure route fares below so students can book to/from it.`,
        );
      }
      setEditingZoneId(null);
      setZoneCode('');
      setZoneName('');
      setZonePolygon([]);
      await loadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save pricing zone');
    } finally {
      setSavingZone(false);
    }
  }

  function updateFareDraft(
    fareId: string,
    field: 'fareNaira' | 'tricycleFareNaira' | 'estMinutes',
    value: string,
  ) {
    setFareDrafts((prev) => ({
      ...prev,
      [fareId]: {
        ...(prev[fareId] ?? {
          fareNaira: '100',
          tricycleFareNaira: '100',
          estMinutes: '4',
          dirty: false,
        }),
        [field]: value,
        dirty: true,
      },
    }));
  }

  const dirtyFareRows = useMemo(
    () => fares.filter((f) => fareDrafts[f.id]?.dirty),
    [fares, fareDrafts],
  );

  async function handleSaveDirtyFares() {
    if (!isSuperAdmin || dirtyFareRows.length === 0) return;
    setSavingFares(true);
    setError(null);
    setStatusMessage(null);

    try {
      const payload = dirtyFareRows.map((row) => {
        const draft = fareDrafts[row.id];
        const fareNaira = Number.parseFloat(draft.fareNaira);
        const tricycleFareNaira = Number.parseFloat(draft.tricycleFareNaira);
        const estMinutes = Number.parseInt(draft.estMinutes, 10);
        if (!Number.isFinite(fareNaira) || fareNaira < 10) {
          throw new Error(
            `Motorcycle fare for ${row.originZone?.name ?? row.originZoneId} → ${row.destinationZone?.name ?? row.destinationZoneId} must be at least ₦10.`,
          );
        }
        if (!Number.isFinite(tricycleFareNaira) || tricycleFareNaira < 10) {
          throw new Error(
            `Tricycle fare for ${row.originZone?.name ?? row.originZoneId} → ${row.destinationZone?.name ?? row.destinationZoneId} must be at least ₦10.`,
          );
        }
        return {
          originZoneId: row.originZoneId,
          destinationZoneId: row.destinationZoneId,
          fareKobo: Math.round(fareNaira * 100),
          tricycleFareKobo: Math.round(tricycleFareNaira * 100),
          estMinutes:
            Number.isFinite(estMinutes) && estMinutes >= 1 ? estMinutes : row.estMinutes,
          symmetric: symmetricFares,
        };
      });

      await apiFetch('/admin/fares', {
        method: 'PUT',
        body: JSON.stringify({ fares: payload }),
      });
      setStatusMessage(`Saved ${payload.length} updated fixed route fare rule(s).`);
      await loadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save fare matrix');
    } finally {
      setSavingFares(false);
    }
  }

  async function handleAddFarePair(e: React.FormEvent) {
    e.preventDefault();
    if (!isSuperAdmin) return;
    if (!newOriginZoneId || !newDestZoneId || newOriginZoneId === newDestZoneId) {
      setError('Select two different zones for a new route fare.');
      return;
    }

    setSavingFares(true);
    setError(null);
    setStatusMessage(null);
    try {
      const fareNaira = Number.parseFloat(newFareNaira);
      const tricycleFareNaira = Number.parseFloat(newTricycleFareNaira);
      const estMinutes = Number.parseInt(newEstMinutes, 10);
      await apiFetch('/admin/fares', {
        method: 'PUT',
        body: JSON.stringify({
          fares: [
            {
              originZoneId: newOriginZoneId,
              destinationZoneId: newDestZoneId,
              fareKobo: Math.round(fareNaira * 100),
              tricycleFareKobo: Math.round(
                (Number.isFinite(tricycleFareNaira) && tricycleFareNaira >= 10
                  ? tricycleFareNaira
                  : fareNaira) * 100,
              ),
              estMinutes: Number.isFinite(estMinutes) && estMinutes >= 1 ? estMinutes : 5,
              symmetric: symmetricFares,
            },
          ],
        }),
      });
      setStatusMessage('Saved route fare between selected zones.');
      await loadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add fare rule');
    } finally {
      setSavingFares(false);
    }
  }

  const filteredPlaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return places;
    return places.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.zone?.name.toLowerCase().includes(q) ?? false) ||
        p.aliases.some((a) => a.toLowerCase().includes(q)),
    );
  }, [places, searchQuery]);

  const displayedFares = useMemo(() => {
    if (!symmetricFares) return fares;
    const seen = new Set<string>();
    return fares.filter((f) => {
      const key = [f.originZoneId, f.destinationZoneId].sort().join(':');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [fares, symmetricFares]);

  const mapModeHint =
    !isSuperAdmin
      ? 'Click any green marker or zone to inspect coordinates'
      : drawMode === 'marker'
        ? 'Click anywhere inside FUD or off-campus, or drag the amber pin to capture 7-decimal coordinates'
        : drawMode === 'circle'
          ? 'Click to place zone center, drag center or white edge handle to resize (20 m – 15,000 m)'
          : 'Click points on the map to trace a campus or off-campus polygon (min 3 pts). Drag points to adjust, right-click to delete.';

  return (
    <AdminShell
      title="Places, Zones & Fixed Fares (Campus + Off-Campus)"
      subtitle="Mark FUD campus buildings and off-campus student areas using Place Pins, Circle zones, or Polygon boundaries"
      actions={
        <>
          {isSuperAdmin && (
            <>
              <button
                type="button"
                onClick={() => resetZoneForm('circle')}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface border border-outline-variant rounded-md text-xs font-semibold text-on-surface hover:bg-surface-variant"
              >
                <Plus width={14} height={14} strokeWidth={2} />
                New Circle Zone
              </button>
              <button
                type="button"
                onClick={() => resetZoneForm('polygon')}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-primary text-on-primary rounded-md text-xs font-semibold hover:bg-primary-dark"
              >
                <Plus width={14} height={14} strokeWidth={2} />
                New Polygon Zone
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => void loadCatalog()}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface border border-outline-variant rounded-md text-xs font-semibold text-on-surface hover:bg-surface-variant"
          >
            <Refresh width={14} height={14} strokeWidth={2} />
            Refresh
          </button>
        </>
      }
    >
      {!isSuperAdmin && (
        <div className="bg-surface-variant border border-outline-variant rounded-md px-4 py-2.5 text-xs font-medium text-on-surface-variant">
          Read-only Security view. Sign in as a Super Admin to draw circle/polygon zones, add
          campus or off-campus places, or modify fixed fares.
        </div>
      )}

      {error && (
        <div className="bg-danger-container text-on-danger-container border border-danger/30 rounded-md px-4 py-3 text-sm font-medium">
          {error}
        </div>
      )}

      {statusMessage && (
        <div className="bg-success-container text-on-success-container border border-success/40 rounded-md px-4 py-3 text-sm font-medium">
          {statusMessage}
        </div>
      )}

      {/* Map Studio + Contextual Place/Zone Side Panel */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline text-sm font-bold text-on-surface">
              FUD Campus &amp; Off-Campus Satellite Map Studio
            </h2>
            <span className="text-xs text-on-surface-variant">{mapModeHint}</span>
          </div>
          <CampusPlacesMapEditor
            zones={zones}
            places={places}
            selectedPlaceId={editingPlaceId}
            selectedZoneId={editingZoneId}
            drawMode={drawMode}
            draftCoords={draftCoords}
            draftCircleCenter={draftCircleCenter}
            draftCircleRadius={draftCircleRadiusNum}
            draftPolygon={zonePolygon}
            canEdit={isSuperAdmin}
            focusTarget={focusTarget}
            onDrawModeChange={(mode) => {
              setDrawMode(mode);
              setError(null);
            }}
            onSelectPlace={startEditingPlace}
            onSelectZone={startEditingZone}
            onPickCoordinates={(lat, lng) => {
              setPlaceLat(lat.toFixed(7));
              setPlaceLng(lng.toFixed(7));
            }}
            onCircleChange={(center, radiusMeters) => {
              setZoneCenterLat(center.lat.toFixed(7));
              setZoneCenterLng(center.lng.toFixed(7));
              setZoneRadius(String(radiusMeters));
            }}
            onPolygonChange={(points) => {
              setZonePolygon(points);
              if (points.length > 0) {
                const centroid = computePolygonCentroid(points);
                setZoneCenterLat(centroid.lat.toFixed(7));
                setZoneCenterLng(centroid.lng.toFixed(7));
              }
            }}
          />
        </div>

        {/* Contextual Side Panel: Marker Form OR Circle/Polygon Zone Form */}
        {drawMode === 'marker' ? (
          <form
            onSubmit={handleSavePlace}
            className="bg-surface border border-outline-variant rounded-md p-5 flex flex-col gap-3.5"
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <div>
                <h2 className="font-headline text-sm font-bold text-on-surface">
                  {editingPlaceId ? 'Edit Place Marker' : 'Add Place Marker'}
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Campus buildings or off-campus student lodges
                </p>
              </div>
              {editingPlaceId && (
                <button
                  type="button"
                  onClick={resetPlaceForm}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  New Place
                </button>
              )}
            </div>

            <div>
              <label
                htmlFor="placeName"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Place Name
              </label>
              <input
                id="placeName"
                type="text"
                required
                disabled={!isSuperAdmin}
                placeholder="e.g. Senate Building or Gida Dubu Junction"
                value={placeName}
                onChange={(e) => setPlaceName(e.target.value)}
                className="w-full h-10 px-3 bg-surface border border-outline-variant rounded-md text-sm focus:outline-none focus:border-primary disabled:bg-background"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="placeZone"
                  className="block text-xs font-semibold text-on-surface mb-1"
                >
                  Pricing Zone
                </label>
                <select
                  id="placeZone"
                  required
                  disabled={!isSuperAdmin}
                  value={placeZoneId}
                  onChange={(e) => setPlaceZoneId(e.target.value)}
                  className="w-full h-10 px-2.5 bg-surface border border-outline-variant rounded-md text-sm focus:outline-none focus:border-primary disabled:bg-background"
                >
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="placeCategory"
                  className="block text-xs font-semibold text-on-surface mb-1"
                >
                  Category
                </label>
                <select
                  id="placeCategory"
                  disabled={!isSuperAdmin}
                  value={placeCategory}
                  onChange={(e) =>
                    setPlaceCategory(e.target.value as (typeof PLACE_CATEGORIES)[number])
                  }
                  className="w-full h-10 px-2.5 bg-surface border border-outline-variant rounded-md text-sm focus:outline-none focus:border-primary disabled:bg-background"
                >
                  {PLACE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="placeLat"
                  className="block text-xs font-semibold text-on-surface mb-1"
                >
                  Latitude (7dp)
                </label>
                <input
                  id="placeLat"
                  type="text"
                  required
                  disabled={!isSuperAdmin}
                  value={placeLat}
                  onChange={(e) => setPlaceLat(e.target.value)}
                  className="w-full h-10 px-3 bg-surface border border-outline-variant rounded-md text-xs font-mono tabular-nums focus:outline-none focus:border-primary disabled:bg-background"
                />
              </div>
              <div>
                <label
                  htmlFor="placeLng"
                  className="block text-xs font-semibold text-on-surface mb-1"
                >
                  Longitude (7dp)
                </label>
                <input
                  id="placeLng"
                  type="text"
                  required
                  disabled={!isSuperAdmin}
                  value={placeLng}
                  onChange={(e) => setPlaceLng(e.target.value)}
                  className="w-full h-10 px-3 bg-surface border border-outline-variant rounded-md text-xs font-mono tabular-nums focus:outline-none focus:border-primary disabled:bg-background"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="placeAliases"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Student Search Aliases (comma-separated)
              </label>
              <input
                id="placeAliases"
                type="text"
                disabled={!isSuperAdmin}
                placeholder="Off-campus lodge, Yalwawa, CS Building"
                value={placeAliases}
                onChange={(e) => setPlaceAliases(e.target.value)}
                className="w-full h-10 px-3 bg-surface border border-outline-variant rounded-md text-sm focus:outline-none focus:border-primary disabled:bg-background"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-on-surface cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                disabled={!isSuperAdmin}
                checked={placeQuickPick}
                onChange={(e) => setPlaceQuickPick(e.target.checked)}
                className="w-4 h-4 accent-primary rounded-sm"
              />
              Show as Quick-Pick destination chip in Student App
            </label>

            {isSuperAdmin && (
              <div className="mt-auto flex flex-col gap-2">
                <button
                  type="submit"
                  disabled={savingPlace}
                  className="w-full h-10 bg-primary text-on-primary rounded-md text-sm font-semibold hover:bg-primary-dark disabled:opacity-60"
                >
                  {savingPlace
                    ? 'Saving...'
                    : editingPlaceId
                      ? 'Update Place Marker'
                      : 'Save Place to Map'}
                </button>
                {editingPlaceId && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = places.find((p) => p.id === editingPlaceId);
                      if (target) void handleDisablePlace(target);
                    }}
                    className="w-full h-9 inline-flex items-center justify-center gap-1.5 border border-danger/40 text-danger rounded-md text-xs font-semibold hover:bg-danger-container"
                  >
                    <Trash width={14} height={14} />
                    Delete Place Marker
                  </button>
                )}
              </div>
            )}
          </form>
        ) : (
          <form
            onSubmit={handleSaveZone}
            className="bg-surface border border-outline-variant rounded-md p-5 flex flex-col gap-3.5"
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <div>
                <h2 className="font-headline text-sm font-bold text-on-surface">
                  {editingZoneId
                    ? 'Edit Zone Boundary'
                    : drawMode === 'polygon'
                      ? 'Draw Polygon Zone'
                      : 'Draw Circle Zone'}
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Works for campus zones and off-campus student areas
                </p>
              </div>
              {editingZoneId && (
                <button
                  type="button"
                  onClick={() => resetZoneForm(drawMode)}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  New Zone
                </button>
              )}
            </div>

            {/* Shape mode switch (Circle vs Polygon) */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDrawMode('circle')}
                className={`h-9 rounded-md border text-xs font-semibold transition-colors ${
                  drawMode === 'circle'
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-background text-on-surface-variant border-outline-variant hover:text-on-surface'
                }`}
              >
                Circle Boundary
              </button>
              <button
                type="button"
                onClick={() => setDrawMode('polygon')}
                className={`h-9 rounded-md border text-xs font-semibold transition-colors ${
                  drawMode === 'polygon'
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-background text-on-surface-variant border-outline-variant hover:text-on-surface'
                }`}
              >
                Polygon Boundary
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="zoneCode"
                  className="block text-xs font-semibold text-on-surface mb-1"
                >
                  Zone Code
                </label>
                <input
                  id="zoneCode"
                  type="text"
                  required
                  disabled={!isSuperAdmin || Boolean(editingZoneId)}
                  placeholder="YALWAWA_LODGES"
                  value={zoneCode}
                  onChange={(e) => setZoneCode(e.target.value.toUpperCase())}
                  className="w-full h-10 px-3 bg-surface border border-outline-variant rounded-md text-xs font-mono uppercase focus:outline-none focus:border-primary disabled:bg-background"
                />
              </div>
              <div>
                <label
                  htmlFor="zoneName"
                  className="block text-xs font-semibold text-on-surface mb-1"
                >
                  Zone Name
                </label>
                <input
                  id="zoneName"
                  type="text"
                  required
                  disabled={!isSuperAdmin}
                  placeholder="Yalwawa Off-Campus"
                  value={zoneName}
                  onChange={(e) => setZoneName(e.target.value)}
                  className="w-full h-10 px-3 bg-surface border border-outline-variant rounded-md text-sm focus:outline-none focus:border-primary disabled:bg-background"
                />
              </div>
            </div>

            {drawMode === 'circle' ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="zoneCenterLat"
                      className="block text-xs font-semibold text-on-surface mb-1"
                    >
                      Center Lat (7dp)
                    </label>
                    <input
                      id="zoneCenterLat"
                      type="text"
                      required
                      disabled={!isSuperAdmin}
                      value={zoneCenterLat}
                      onChange={(e) => setZoneCenterLat(e.target.value)}
                      className="w-full h-9 px-2.5 bg-surface border border-outline-variant rounded-md text-xs font-mono tabular-nums focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="zoneCenterLng"
                      className="block text-xs font-semibold text-on-surface mb-1"
                    >
                      Center Lng (7dp)
                    </label>
                    <input
                      id="zoneCenterLng"
                      type="text"
                      required
                      disabled={!isSuperAdmin}
                      value={zoneCenterLng}
                      onChange={(e) => setZoneCenterLng(e.target.value)}
                      className="w-full h-9 px-2.5 bg-surface border border-outline-variant rounded-md text-xs font-mono tabular-nums focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="zoneRadius"
                      className="text-xs font-semibold text-on-surface"
                    >
                      Circle Radius (meters)
                    </label>
                    <span className="text-xs font-mono font-semibold tabular-nums text-primary">
                      {draftCircleRadiusNum >= 1000
                        ? `${(draftCircleRadiusNum / 1000).toFixed(2)} km`
                        : `${draftCircleRadiusNum} m`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={5000}
                    step={10}
                    disabled={!isSuperAdmin}
                    value={Math.min(5000, draftCircleRadiusNum)}
                    onChange={(e) => setZoneRadius(e.target.value)}
                    className="w-full accent-primary mb-2"
                  />
                  <input
                    id="zoneRadius"
                    type="number"
                    min={20}
                    max={15000}
                    required
                    disabled={!isSuperAdmin}
                    value={zoneRadius}
                    onChange={(e) => setZoneRadius(e.target.value)}
                    className="w-full h-9 px-3 bg-surface border border-outline-variant rounded-md text-sm tabular-nums focus:outline-none focus:border-primary"
                  />
                  <p className="text-[11px] text-on-surface-variant mt-1">
                    Drag the white handle on the circle edge or type up to 15,000 m for large
                    off-campus areas.
                  </p>
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between bg-background border border-outline-variant rounded-md px-3 py-2 text-xs">
                  <div>
                    <span className="font-semibold text-on-surface tabular-nums">
                      {zonePolygon.length} point{zonePolygon.length === 1 ? '' : 's'}
                    </span>
                    <span className="text-on-surface-variant">
                      {' '}
                      · Area: {formatAreaLabel(draftPolygonArea)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={zonePolygon.length === 0}
                      onClick={() => setZonePolygon((prev) => prev.slice(0, -1))}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-surface border border-outline-variant rounded-sm text-xs font-semibold text-on-surface hover:bg-surface-variant disabled:opacity-40"
                    >
                      <Undo width={12} height={12} />
                      Undo
                    </button>
                    <button
                      type="button"
                      disabled={zonePolygon.length === 0}
                      onClick={() => setZonePolygon([])}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-surface border border-danger/40 rounded-sm text-xs font-semibold text-danger hover:bg-danger-container disabled:opacity-40"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {zonePolygon.length < 3 ? (
                  <p className="text-xs text-on-surface-variant bg-warning-container/40 border border-warning/40 rounded-md px-3 py-2">
                    Click directly on the map to add vertices ({Math.max(0, 3 - zonePolygon.length)}{' '}
                    more needed to close the polygon).
                  </p>
                ) : (
                  <div className="max-h-36 overflow-y-auto border border-outline-variant rounded-md divide-y divide-outline-variant bg-background/50">
                    {zonePolygon.map((pt, idx) => (
                      <div
                        key={`${idx}-${pt.lat}-${pt.lng}`}
                        className="px-2.5 py-1.5 flex items-center justify-between text-xs"
                      >
                        <span className="font-mono tabular-nums text-on-surface-variant">
                          #{idx + 1}: {pt.lat.toFixed(6)}, {pt.lng.toFixed(6)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setZonePolygon((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-danger hover:underline font-semibold"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {editingZoneId && (
              <label className="flex items-center gap-2 text-xs font-medium text-on-surface cursor-pointer select-none">
                <input
                  type="checkbox"
                  disabled={!isSuperAdmin}
                  checked={zoneActive}
                  onChange={(e) => setZoneActive(e.target.checked)}
                  className="w-4 h-4 accent-primary rounded-sm"
                />
                Zone active for student bookings &amp; GPS snapping
              </label>
            )}

            {isSuperAdmin && (
              <div className="mt-auto flex flex-col gap-2">
                <button
                  type="submit"
                  disabled={savingZone || (drawMode === 'polygon' && zonePolygon.length < 3)}
                  className="w-full h-10 bg-primary text-on-primary rounded-md text-sm font-semibold hover:bg-primary-dark disabled:opacity-50"
                >
                  {savingZone
                    ? 'Saving Zone...'
                    : editingZoneId
                      ? 'Update Zone Shape'
                      : drawMode === 'polygon'
                        ? 'Save Polygon Zone'
                        : 'Save Circle Zone'}
                </button>
                {editingZoneId && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = zones.find((z) => z.id === editingZoneId);
                      if (target) void handleDeleteZone(target);
                    }}
                    className="w-full h-9 inline-flex items-center justify-center gap-1.5 border border-danger/40 text-danger rounded-md text-xs font-semibold hover:bg-danger-container"
                  >
                    <Trash width={14} height={14} />
                    Delete Area Marker
                  </button>
                )}
              </div>
            )}
          </form>
        )}
      </section>

      {/* Pricing Zones Directory (Campus & Off-Campus Circles & Polygons) */}
      <section className="bg-surface border border-outline-variant rounded-md overflow-hidden">
        <div className="px-5 py-4 border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-sm font-bold text-on-surface">
              Pricing Zones Directory ({zones.length})
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Includes FUD campus zones and off-campus student areas. Verified campus bikers can
              ride in and out of school across all active zones.
            </p>
          </div>
          {isSuperAdmin && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => resetZoneForm('circle')}
                className="px-2.5 py-1.5 border border-outline-variant rounded-sm text-xs font-semibold text-on-surface hover:bg-surface-variant"
              >
                + Circle Zone
              </button>
              <button
                type="button"
                onClick={() => resetZoneForm('polygon')}
                className="px-2.5 py-1.5 border border-primary/40 bg-primary-container/40 rounded-sm text-xs font-semibold text-primary hover:bg-primary-container"
              >
                + Polygon Zone
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-background/60 text-xs font-semibold text-on-surface-variant text-left">
                <th className="px-5 py-3">Zone Name</th>
                <th className="px-5 py-3">Code</th>
                <th className="px-5 py-3">Boundary Shape</th>
                <th className="px-5 py-3">Center Coordinates</th>
                <th className="px-5 py-3 text-right">Places</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-on-surface-variant">
                    Loading zones...
                  </td>
                </tr>
              ) : zones.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-on-surface-variant">
                    No pricing zones configured yet.
                  </td>
                </tr>
              ) : (
                zones.map((zone) => {
                  const hasPoly = Array.isArray(zone.polygon) && zone.polygon.length >= 3;
                  return (
                    <tr
                      key={zone.id}
                      className={`hover:bg-background/50 ${
                        editingZoneId === zone.id ? 'bg-accent-container/40' : ''
                      }`}
                    >
                      <td className="px-5 py-3 font-semibold text-on-surface">
                        {zone.name}
                        {!zone.isActive && (
                          <span className="ml-2 text-xs font-normal text-muted">(Inactive)</span>
                        )}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-on-surface-variant">
                        {zone.code}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-sm text-xs font-semibold ${
                            hasPoly
                              ? 'bg-primary-container text-on-primary-container'
                              : 'bg-surface-variant text-on-surface-variant'
                          }`}
                        >
                          {hasPoly
                            ? `Polygon · ${zone.polygon!.length} pts`
                            : `Circle · ${zone.radiusMeters >= 1000 ? `${(zone.radiusMeters / 1000).toFixed(1)} km` : `${zone.radiusMeters} m`}`}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-mono text-xs tabular-nums text-on-surface-variant">
                        {zone.centerLat.toFixed(6)}, {zone.centerLng.toFixed(6)}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums text-on-surface-variant">
                        {zone.placesCount ?? 0}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEditingZone(zone)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 border border-outline-variant rounded-sm text-xs font-semibold text-on-surface hover:bg-surface-variant"
                          >
                            <EditPencil width={13} height={13} />
                            {isSuperAdmin ? 'Edit Shape' : 'Inspect'}
                          </button>
                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteZone(zone)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 border border-danger/40 rounded-sm text-xs font-semibold text-danger hover:bg-danger-container"
                            >
                              <Trash width={13} height={13} />
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Places Directory Table */}
      <section className="bg-surface border border-outline-variant rounded-md overflow-hidden">
        <div className="px-5 py-4 border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-sm font-bold text-on-surface">
              Places Directory — Campus &amp; Off-Campus ({filteredPlaces.length})
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Synced immediately to Student pickup/drop-off pickers and nearest-landmark snapping
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search
              width={15}
              height={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              placeholder="Search place, zone, or alias..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-9 pr-3 bg-background border border-outline-variant rounded-md text-xs focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-background/60 text-xs font-semibold text-on-surface-variant text-left">
                <th className="px-5 py-3">Place Name</th>
                <th className="px-5 py-3">Pricing Zone</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Coordinates</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-on-surface-variant">
                    Loading places...
                  </td>
                </tr>
              ) : filteredPlaces.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-on-surface-variant">
                    No places match your search.
                  </td>
                </tr>
              ) : (
                filteredPlaces.map((place) => (
                  <tr
                    key={place.id}
                    className={`hover:bg-background/50 ${
                      editingPlaceId === place.id ? 'bg-accent-container/40' : ''
                    }`}
                  >
                    <td className="px-5 py-3">
                      <p className="font-semibold text-on-surface">{place.name}</p>
                      {place.aliases.length > 0 && (
                        <p className="text-xs text-on-surface-variant">
                          {place.aliases.join(' · ')}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3 text-on-surface-variant">
                      {place.zone?.name ?? place.zoneId}
                    </td>
                    <td className="px-5 py-3">
                      <span className="px-2 py-0.5 rounded-sm text-xs font-medium bg-surface-variant text-on-surface-variant">
                        {place.category}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs tabular-nums text-on-surface-variant">
                      {place.lat.toFixed(6)}, {place.lng.toFixed(6)}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-sm text-xs font-semibold ${
                          place.isActive
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-background text-muted'
                        }`}
                      >
                        {place.isActive
                          ? place.isQuickPick
                            ? 'Active · Quick Pick'
                            : 'Active'
                          : 'Disabled'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEditingPlace(place)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 border border-outline-variant rounded-sm text-xs font-semibold text-on-surface hover:bg-surface-variant"
                        >
                          <EditPencil width={13} height={13} />
                          {isSuperAdmin ? 'Edit' : 'Inspect'}
                        </button>
                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => void handleDisablePlace(place)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 border border-danger/40 rounded-sm text-xs font-semibold text-danger hover:bg-danger-container"
                          >
                            <Trash width={13} height={13} />
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Fixed Zone-to-Zone Fare Matrix (Campus & Off-Campus) */}
      <section className="bg-surface border border-outline-variant rounded-md overflow-hidden">
        <div className="px-5 py-4 border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-sm font-bold text-on-surface">
              Zone-to-Zone Fixed Fare Matrix (Campus &amp; Off-Campus)
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Students pay the exact displayed fare (both in-school and off-campus ↔ campus routes).
              ₦10 app fee is deducted from the biker&apos;s payout or Fee Wallet.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-medium text-on-surface cursor-pointer select-none">
              <input
                type="checkbox"
                checked={symmetricFares}
                onChange={(e) => setSymmetricFares(e.target.checked)}
                className="w-4 h-4 accent-primary rounded-sm"
              />
              Symmetric A ↔ B routes
            </label>
            {isSuperAdmin && (
              <button
                type="button"
                disabled={savingFares || dirtyFareRows.length === 0}
                onClick={() => void handleSaveDirtyFares()}
                className="px-4 py-2 bg-accent text-on-accent rounded-md text-xs font-bold hover:brightness-95 disabled:opacity-45"
              >
                {savingFares
                  ? 'Saving Fares...'
                  : `Save Fares${dirtyFareRows.length > 0 ? ` (${dirtyFareRows.length})` : ''}`}
              </button>
            )}
          </div>
        </div>

        {/* Add new zone pair form */}
        {isSuperAdmin && zones.length >= 2 && (
          <form
            onSubmit={handleAddFarePair}
            className="px-5 py-3 bg-background/50 border-b border-outline-variant grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Origin Zone
              </label>
              <select
                value={newOriginZoneId}
                onChange={(e) => setNewOriginZoneId(e.target.value)}
                className="w-full h-9 px-2.5 bg-surface border border-outline-variant rounded-md text-xs"
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Destination Zone
              </label>
              <select
                value={newDestZoneId}
                onChange={(e) => setNewDestZoneId(e.target.value)}
                className="w-full h-9 px-2.5 bg-surface border border-outline-variant rounded-md text-xs"
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Motorcycle Fare (₦)
              </label>
              <input
                type="number"
                min={10}
                step={10}
                required
                value={newFareNaira}
                onChange={(e) => setNewFareNaira(e.target.value)}
                className="w-full h-9 px-2.5 bg-surface border border-outline-variant rounded-md text-xs tabular-nums text-right"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Tricycle Fare (₦)
              </label>
              <input
                type="number"
                min={10}
                step={10}
                required
                value={newTricycleFareNaira}
                onChange={(e) => setNewTricycleFareNaira(e.target.value)}
                className="w-full h-9 px-2.5 bg-surface border border-outline-variant rounded-md text-xs tabular-nums text-right"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Est. Minutes
              </label>
              <input
                type="number"
                min={1}
                max={60}
                required
                value={newEstMinutes}
                onChange={(e) => setNewEstMinutes(e.target.value)}
                className="w-full h-9 px-2.5 bg-surface border border-outline-variant rounded-md text-xs tabular-nums text-right"
              />
            </div>
            <button
              type="submit"
              disabled={savingFares}
              className="h-9 px-3 bg-primary text-on-primary rounded-md text-xs font-semibold hover:bg-primary-dark disabled:opacity-60"
            >
              Add / Upsert Route
            </button>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-background/60 text-xs font-semibold text-on-surface-variant text-left">
                <th className="px-5 py-3">Origin Zone</th>
                <th className="px-5 py-3">Destination Zone</th>
                <th className="px-5 py-3 text-right">Est. Time (min)</th>
                <th className="px-5 py-3 text-right">Motorcycle (₦)</th>
                <th className="px-5 py-3 text-right">Tricycle (₦)</th>
                <th className="px-5 py-3 text-right">Rider Net (-₦10)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {displayedFares.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-on-surface-variant">
                    No fixed fares configured yet.
                  </td>
                </tr>
              ) : (
                displayedFares.map((fare) => {
                  const fallbackTriKobo = fare.tricycleFareKobo ?? fare.fareKobo;
                  const draft = fareDrafts[fare.id] ?? {
                    fareNaira: String(Math.round(fare.fareKobo / 100)),
                    tricycleFareNaira: String(Math.round(fallbackTriKobo / 100)),
                    estMinutes: String(fare.estMinutes),
                    dirty: false,
                  };
                  const previewFareKobo = Math.round(
                    (Number.parseFloat(draft.fareNaira) || 0) * 100,
                  );
                  const previewTriKobo = Math.round(
                    (Number.parseFloat(draft.tricycleFareNaira) || 0) * 100,
                  );
                  const previewNetKobo = Math.max(0, previewFareKobo - 1000);
                  const previewTriNetKobo = Math.max(0, previewTriKobo - 1000);

                  return (
                    <tr
                      key={fare.id}
                      className={draft.dirty ? 'bg-accent-container/40' : 'hover:bg-background/40'}
                    >
                      <td className="px-5 py-2.5 font-medium text-on-surface">
                        {fare.originZone?.name ?? fare.originZoneId}
                      </td>
                      <td className="px-5 py-2.5 font-medium text-on-surface">
                        {fare.destinationZone?.name ?? fare.destinationZoneId}
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        {isSuperAdmin ? (
                          <input
                            type="number"
                            min={1}
                            max={60}
                            aria-label={`Estimated minutes for ${fare.originZone?.name} to ${fare.destinationZone?.name}`}
                            value={draft.estMinutes}
                            onChange={(e) =>
                              updateFareDraft(fare.id, 'estMinutes', e.target.value)
                            }
                            className="w-20 h-8 px-2 bg-surface border border-outline-variant rounded-sm text-xs font-medium text-right tabular-nums focus:outline-none focus:border-primary"
                          />
                        ) : (
                          <span className="tabular-nums text-on-surface-variant">
                            {fare.estMinutes} min
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        {isSuperAdmin ? (
                          <input
                            type="number"
                            min={10}
                            step={10}
                            aria-label={`Motorcycle fare in Naira for ${fare.originZone?.name} to ${fare.destinationZone?.name}`}
                            value={draft.fareNaira}
                            onChange={(e) =>
                              updateFareDraft(fare.id, 'fareNaira', e.target.value)
                            }
                            className="w-24 h-8 px-2 bg-surface border border-outline-variant rounded-sm text-xs font-semibold text-right tabular-nums focus:outline-none focus:border-primary"
                          />
                        ) : (
                          <span className="font-semibold tabular-nums">
                            {formatKoboToNaira(fare.fareKobo)}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        {isSuperAdmin ? (
                          <input
                            type="number"
                            min={10}
                            step={10}
                            aria-label={`Tricycle fare in Naira for ${fare.originZone?.name} to ${fare.destinationZone?.name}`}
                            value={draft.tricycleFareNaira}
                            onChange={(e) =>
                              updateFareDraft(fare.id, 'tricycleFareNaira', e.target.value)
                            }
                            className="w-24 h-8 px-2 bg-surface border border-outline-variant rounded-sm text-xs font-semibold text-right tabular-nums focus:outline-none focus:border-primary"
                          />
                        ) : (
                          <span className="font-semibold tabular-nums">
                            {formatKoboToNaira(fallbackTriKobo)}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-2.5 text-right text-xs font-medium tabular-nums text-primary">
                        <div>Bike: {formatKoboToNaira(previewNetKobo)}</div>
                        <div className="text-on-surface-variant">
                          Tri: {formatKoboToNaira(previewTriNetKobo)}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AdminShell>
  );
}
