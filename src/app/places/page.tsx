'use client';

import dynamic from 'next/dynamic';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { EditPencil, Plus, Refresh, Search, Trash } from 'iconoir-react';
import { useAdminAuth } from '@/components/AdminAuthProvider';
import { AdminShell } from '@/components/AdminShell';
import type { CampusPlaceItem, CampusZoneItem } from '@/components/CampusPlacesMapEditor';
import { apiFetch } from '@/lib/api';
import { formatKoboToNaira } from '@/lib/format';

const CampusPlacesMapEditor = dynamic(
  () => import('@/components/CampusPlacesMapEditor'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[460px] rounded-md border border-outline-variant bg-surface-variant flex items-center justify-center text-sm text-on-surface-variant">
        Loading FUD campus map studio...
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

const FUD_DEFAULT_COORDS = { lat: 11.7104, lng: 9.3826 };

export default function CampusPlacesAndFaresPage() {
  const { user } = useAdminAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const [zones, setZones] = useState<CampusZoneItem[]>([]);
  const [places, setPlaces] = useState<CampusPlaceItem[]>([]);
  const [fares, setFares] = useState<ZoneFareItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Place editor state
  const [editingPlaceId, setEditingPlaceId] = useState<string | null>(null);
  const [placeName, setPlaceName] = useState('');
  const [placeZoneId, setPlaceZoneId] = useState('');
  const [placeCategory, setPlaceCategory] = useState<(typeof PLACE_CATEGORIES)[number]>('FACULTY');
  const [placeAliases, setPlaceAliases] = useState('');
  const [placeLat, setPlaceLat] = useState(FUD_DEFAULT_COORDS.lat.toFixed(7));
  const [placeLng, setPlaceLng] = useState(FUD_DEFAULT_COORDS.lng.toFixed(7));
  const [placeQuickPick, setPlaceQuickPick] = useState(true);
  const [savingPlace, setSavingPlace] = useState(false);

  // Place filter
  const [searchQuery, setSearchQuery] = useState('');

  // Zone creation modal state
  const [showZoneForm, setShowZoneForm] = useState(false);
  const [zoneCode, setZoneCode] = useState('');
  const [zoneName, setZoneName] = useState('');
  const [zoneRadius, setZoneRadius] = useState('180');
  const [savingZone, setSavingZone] = useState(false);

  // Editable fare matrix state (keyed by originZoneId:destinationZoneId)
  const [fareDrafts, setFareDrafts] = useState<
    Record<string, { fareNaira: string; estMinutes: string; dirty: boolean }>
  >({});
  const [symmetricFares, setSymmetricFares] = useState(true);
  const [savingFares, setSavingFares] = useState(false);

  // Add new fare route pair
  const [newOriginZoneId, setNewOriginZoneId] = useState('');
  const [newDestZoneId, setNewDestZoneId] = useState('');
  const [newFareNaira, setNewFareNaira] = useState('150');
  const [newEstMinutes, setNewEstMinutes] = useState('4');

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

      const nextDrafts: Record<string, { fareNaira: string; estMinutes: string; dirty: boolean }> = {};
      for (const f of faresData) {
        nextDrafts[f.id] = {
          fareNaira: String(Math.round(f.fareKobo / 100)),
          estMinutes: String(f.estMinutes),
          dirty: false,
        };
      }
      setFareDrafts(nextDrafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load campus catalog');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const draftCoords = useMemo(() => {
    const lat = Number.parseFloat(placeLat);
    const lng = Number.parseFloat(placeLng);
    return {
      lat: Number.isFinite(lat) ? lat : FUD_DEFAULT_COORDS.lat,
      lng: Number.isFinite(lng) ? lng : FUD_DEFAULT_COORDS.lng,
    };
  }, [placeLat, placeLng]);

  function resetPlaceForm() {
    setEditingPlaceId(null);
    setPlaceName('');
    setPlaceZoneId(zones[0]?.id ?? '');
    setPlaceCategory('FACULTY');
    setPlaceAliases('');
    setPlaceQuickPick(true);
  }

  function startEditingPlace(place: CampusPlaceItem) {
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
        setStatusMessage(`Updated campus place "${placeName.trim()}".`);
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
        setStatusMessage(`Added campus place "${placeName.trim()}" to the live mobile map.`);
      }
      resetPlaceForm();
      await loadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save campus place');
    } finally {
      setSavingPlace(false);
    }
  }

  async function handleDisablePlace(place: CampusPlaceItem) {
    if (!isSuperAdmin) return;
    setError(null);
    setStatusMessage(null);
    try {
      await apiFetch(`/admin/places/${place.id}`, { method: 'DELETE' });
      setStatusMessage(`Disabled "${place.name}". It is now hidden from mobile quick-picks.`);
      if (editingPlaceId === place.id) resetPlaceForm();
      await loadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to disable campus place');
    }
  }

  async function handleCreateZone(e: React.FormEvent) {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setSavingZone(true);
    setError(null);
    setStatusMessage(null);

    try {
      await apiFetch('/admin/zones', {
        method: 'POST',
        body: JSON.stringify({
          code: zoneCode.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_'),
          name: zoneName.trim(),
          centerLat: draftCoords.lat,
          centerLng: draftCoords.lng,
          radiusMeters: Number.parseInt(zoneRadius, 10) || 180,
        }),
      });
      setZoneCode('');
      setZoneName('');
      setZoneRadius('180');
      setShowZoneForm(false);
      setStatusMessage(`Created pricing zone "${zoneName.trim()}" centered on the draft pin.`);
      await loadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create pricing zone');
    } finally {
      setSavingZone(false);
    }
  }

  function updateFareDraft(fareId: string, field: 'fareNaira' | 'estMinutes', value: string) {
    setFareDrafts((prev) => ({
      ...prev,
      [fareId]: {
        ...(prev[fareId] ?? { fareNaira: '100', estMinutes: '4', dirty: false }),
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
        const estMinutes = Number.parseInt(draft.estMinutes, 10);
        if (!Number.isFinite(fareNaira) || fareNaira < 10) {
          throw new Error(
            `Fare for ${row.originZone?.name ?? row.originZoneId} → ${row.destinationZone?.name ?? row.destinationZoneId} must be at least ₦10.`,
          );
        }
        return {
          originZoneId: row.originZoneId,
          destinationZoneId: row.destinationZoneId,
          fareKobo: Math.round(fareNaira * 100),
          estMinutes: Number.isFinite(estMinutes) && estMinutes >= 1 ? estMinutes : row.estMinutes,
          symmetric: symmetricFares,
        };
      });

      await apiFetch('/admin/fares', {
        method: 'PUT',
        body: JSON.stringify({ fares: payload }),
      });
      setStatusMessage(`Saved ${payload.length} updated fixed campus fare rule(s).`);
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
      setError('Select two different campus zones for a new route fare.');
      return;
    }

    setSavingFares(true);
    setError(null);
    setStatusMessage(null);
    try {
      const fareNaira = Number.parseFloat(newFareNaira);
      const estMinutes = Number.parseInt(newEstMinutes, 10);
      await apiFetch('/admin/fares', {
        method: 'PUT',
        body: JSON.stringify({
          fares: [
            {
              originZoneId: newOriginZoneId,
              destinationZoneId: newDestZoneId,
              fareKobo: Math.round(fareNaira * 100),
              estMinutes: Number.isFinite(estMinutes) && estMinutes >= 1 ? estMinutes : 4,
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

  // Deduplicate symmetric pairs in UI table when viewing/editing symmetrically, or show all rows cleanly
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

  return (
    <AdminShell
      title="Campus Places, Zones & Fixed Fares"
      subtitle="Pin exact FUD Dutse buildings on Satellite imagery and manage official zone-to-zone fares"
      actions={
        <>
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => setShowZoneForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface border border-outline-variant rounded-md text-xs font-semibold text-on-surface hover:bg-surface-variant"
            >
              <Plus width={14} height={14} strokeWidth={2} />
              New Pricing Zone
            </button>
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
          Read-only Security view. Sign in as a Super Admin to add places, create pricing zones, or
          modify fixed campus fares.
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

      {/* Optional New Pricing Zone Inline Drawer */}
      {showZoneForm && isSuperAdmin && (
        <form
          onSubmit={handleCreateZone}
          className="bg-surface border border-outline-variant rounded-md p-5 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-sm font-bold text-on-surface">
                Create Pricing Zone at Draft Pin
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Uses current map pin coordinates ({draftCoords.lat.toFixed(7)},{' '}
                {draftCoords.lng.toFixed(7)}). Click the map first to reposition the zone center.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowZoneForm(false)}
              className="text-xs font-semibold text-on-surface-variant hover:text-on-surface"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label htmlFor="zoneCode" className="block text-xs font-semibold text-on-surface mb-1">
                Zone Code
              </label>
              <input
                id="zoneCode"
                type="text"
                required
                placeholder="NEW_HOSTEL"
                value={zoneCode}
                onChange={(e) => setZoneCode(e.target.value.toUpperCase())}
                className="w-full h-10 px-3 bg-surface border border-outline-variant rounded-md text-sm font-mono uppercase focus:outline-none focus:border-primary"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="zoneName" className="block text-xs font-semibold text-on-surface mb-1">
                Zone Name
              </label>
              <input
                id="zoneName"
                type="text"
                required
                placeholder="New Female Hostel Block"
                value={zoneName}
                onChange={(e) => setZoneName(e.target.value)}
                className="w-full h-10 px-3 bg-surface border border-outline-variant rounded-md text-sm focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label
                htmlFor="zoneRadius"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Radius (meters)
              </label>
              <input
                id="zoneRadius"
                type="number"
                min={20}
                max={2000}
                required
                value={zoneRadius}
                onChange={(e) => setZoneRadius(e.target.value)}
                className="w-full h-10 px-3 bg-surface border border-outline-variant rounded-md text-sm tabular-nums focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingZone}
              className="px-4 py-2 bg-primary text-on-primary rounded-md text-xs font-semibold hover:bg-primary-dark disabled:opacity-60"
            >
              {savingZone ? 'Creating Zone...' : 'Create Campus Zone'}
            </button>
          </div>
        </form>
      )}

      {/* Map Studio + Add/Edit Place Side Panel */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-sm font-bold text-on-surface">
              FUD Campus Satellite Map Studio
            </h2>
            <span className="text-xs text-on-surface-variant">
              {isSuperAdmin
                ? 'Click any building or drag the amber pin to capture 7-decimal coordinates'
                : 'Click any green marker to inspect coordinates'}
            </span>
          </div>
          <CampusPlacesMapEditor
            zones={zones}
            places={places}
            selectedPlaceId={editingPlaceId}
            draftCoords={draftCoords}
            canEdit={isSuperAdmin}
            onSelectPlace={startEditingPlace}
            onPickCoordinates={(lat, lng) => {
              setPlaceLat(lat.toFixed(7));
              setPlaceLng(lng.toFixed(7));
            }}
          />
        </div>

        {/* Add / Edit Campus Place Form */}
        <form
          onSubmit={handleSavePlace}
          className="bg-surface border border-outline-variant rounded-md p-5 flex flex-col gap-3.5"
        >
          <div className="flex items-center justify-between border-b border-outline-variant pb-3">
            <h2 className="font-headline text-sm font-bold text-on-surface">
              {editingPlaceId ? 'Edit Campus Place' : 'Add Campus Place'}
            </h2>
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
            <label htmlFor="placeName" className="block text-xs font-semibold text-on-surface mb-1">
              Place Name
            </label>
            <input
              id="placeName"
              type="text"
              required
              disabled={!isSuperAdmin}
              placeholder="e.g. Senate Building Entrance"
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
              <label htmlFor="placeLat" className="block text-xs font-semibold text-on-surface mb-1">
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
              <label htmlFor="placeLng" className="block text-xs font-semibold text-on-surface mb-1">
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
              placeholder="CS Building, Computer Science, FOC"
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
            <button
              type="submit"
              disabled={savingPlace}
              className="mt-auto w-full h-10 bg-primary text-on-primary rounded-md text-sm font-semibold hover:bg-primary-dark disabled:opacity-60"
            >
              {savingPlace
                ? 'Saving...'
                : editingPlaceId
                  ? 'Update Campus Place'
                  : 'Save Place to Campus Map'}
            </button>
          )}
        </form>
      </section>

      {/* Campus Places Directory Table */}
      <section className="bg-surface border border-outline-variant rounded-md overflow-hidden">
        <div className="px-5 py-4 border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-sm font-bold text-on-surface">
              Campus Places Directory ({filteredPlaces.length})
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Synced immediately to Student pickup/drop-off pickers and nearest-landmark snapping
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search
              width={15}
              height={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-outline"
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
                    Loading campus places...
                  </td>
                </tr>
              ) : filteredPlaces.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-on-surface-variant">
                    No campus places match your search.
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
                            : 'bg-background text-outline'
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
                        {isSuperAdmin && place.isActive && (
                          <button
                            type="button"
                            onClick={() => void handleDisablePlace(place)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 border border-danger/40 rounded-sm text-xs font-semibold text-danger hover:bg-danger-container"
                          >
                            <Trash width={13} height={13} />
                            Disable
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

      {/* Fixed Campus Zone-to-Zone Fare Matrix */}
      <section className="bg-surface border border-outline-variant rounded-md overflow-hidden">
        <div className="px-5 py-4 border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-sm font-bold text-on-surface">
              Campus Zone-to-Zone Fixed Fare Matrix
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Students pay the exact displayed fare. ₦10 app fee is deducted from the biker&apos;s
              payout or Fee Wallet.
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
            className="px-5 py-3 bg-background/50 border-b border-outline-variant grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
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
                Fixed Fare (₦)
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
                <th className="px-5 py-3 text-right">Student Fare (₦)</th>
                <th className="px-5 py-3 text-right">Biker Net (Wallet)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {displayedFares.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-on-surface-variant">
                    No fixed fares configured yet.
                  </td>
                </tr>
              ) : (
                displayedFares.map((fare) => {
                  const draft = fareDrafts[fare.id] ?? {
                    fareNaira: String(Math.round(fare.fareKobo / 100)),
                    estMinutes: String(fare.estMinutes),
                    dirty: false,
                  };
                  const previewFareKobo = Math.round(
                    (Number.parseFloat(draft.fareNaira) || 0) * 100,
                  );
                  const previewNetKobo = Math.max(0, previewFareKobo - 1000);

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
                            onChange={(e) => updateFareDraft(fare.id, 'estMinutes', e.target.value)}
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
                            aria-label={`Fixed fare in Naira for ${fare.originZone?.name} to ${fare.destinationZone?.name}`}
                            value={draft.fareNaira}
                            onChange={(e) => updateFareDraft(fare.id, 'fareNaira', e.target.value)}
                            className="w-24 h-8 px-2 bg-surface border border-outline-variant rounded-sm text-xs font-semibold text-right tabular-nums focus:outline-none focus:border-primary"
                          />
                        ) : (
                          <span className="font-semibold tabular-nums">
                            {formatKoboToNaira(fare.fareKobo)}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-2.5 text-right font-medium tabular-nums text-primary">
                        {formatKoboToNaira(previewNetKobo)}
                        <span className="text-xs text-on-surface-variant font-normal">
                          {' '}
                          (-₦10)
                        </span>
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
