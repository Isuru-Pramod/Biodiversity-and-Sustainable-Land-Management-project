import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import MapError from '../components/MapError';
import BiodiversityMapCanvas from '../components/BiodiversityMapCanvas';
import MapFilters from '../components/MapFilters';
import SpeciesLocationPanel from '../components/SpeciesLocationPanel';
import { getBiodiversityMapData } from '../services/api';
import { GROUP_ORDER, makeEstateLocations, normalizeEstateCode } from '../utils/mapLocations';

const ALL_ESTATES = 'All estates';
const ALL_GROUPS = 'All groups';

export default function MapPage() {
  const [source, setSource] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedEstate, setSelectedEstate] = useState(ALL_ESTATES);
  const [selectedGroup, setSelectedGroup] = useState(ALL_GROUPS);
  const [selectedLocationId, setSelectedLocationId] = useState(null);

  const loadSource = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setSource(await getBiodiversityMapData());
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Start the backend and confirm the biodiversity and boundary tables are available.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadSource(); }, [loadSource]);

  const estates = useMemo(() => {
    const byCode = new Map();
    for (const feature of source?.estateFeatures || []) {
      const code = normalizeEstateCode(feature.properties?.estateCode);
      if (code && !byCode.has(code)) {
        byCode.set(code, { code, name: feature.properties?.estateName || code });
      }
    }
    return [...byCode.values()].sort((left, right) => left.name.localeCompare(right.name));
  }, [source]);

  const estateNamesByCode = useMemo(
    () => new Map(estates.map(estate => [estate.code, estate.name])),
    [estates],
  );

  const availableGroups = useMemo(() => {
    if (!source) return [];
    return GROUP_ORDER.filter(group => source.observations.some(record => record.group === group));
  }, [source]);

  const filteredRecords = useMemo(() => {
    if (!source) return [];
    const query = search.trim().toLocaleLowerCase();

    return source.observations.filter(record => {
      const estateCode = normalizeEstateCode(record.estateCode);
      if (selectedEstate !== ALL_ESTATES && estateCode !== selectedEstate) return false;
      if (selectedGroup !== ALL_GROUPS && record.group !== selectedGroup) return false;
      if (!query) return true;

      return [
        record.scientificName,
        record.genus,
        record.species,
        record.subspecies,
        record.englishName,
        record.sinhalaName,
        record.estate,
        estateNamesByCode.get(estateCode),
        record.estateCode,
        record.district,
        record.family,
        record.group,
      ].some(value => String(value || '').toLocaleLowerCase().includes(query));
    });
  }, [source, search, selectedEstate, selectedGroup, estateNamesByCode]);

  const estateLocations = useMemo(
    () => makeEstateLocations(filteredRecords, source?.estateFeatures || []),
    [filteredRecords, source],
  );
  // The selected-estate report always summarizes its full record history, even when map filters are active.
  const allEstateLocations = useMemo(
    () => makeEstateLocations(source?.observations || [], source?.estateFeatures || []),
    [source],
  );
  const visibleLocations = useMemo(() => selectedEstate === ALL_ESTATES
    ? estateLocations
    : estateLocations.filter(location => normalizeEstateCode(location.estateCode) === selectedEstate),
  [estateLocations, selectedEstate]);
  const populatedLocations = useMemo(
    () => visibleLocations.filter(location => location.species.length > 0),
    [visibleLocations],
  );
  const hiddenEmptyPolygonCount = visibleLocations.length - populatedLocations.length;
  const matchedRecordCount = estateLocations.reduce((sum, location) => sum + location.recordCount, 0);
  const distinctSpeciesCount = new Set(estateLocations.flatMap(location => location.species.map(species => species.key))).size;
  const recordsWithoutEstateMatch = filteredRecords.length - matchedRecordCount;
  const selectedLocation = allEstateLocations.find(location => location.id === selectedLocationId) || null;
  const filtersActive = search.trim() || selectedEstate !== ALL_ESTATES || selectedGroup !== ALL_GROUPS;

  // If filters remove the active estate from the map, clear its details panel as well.
  useEffect(() => {
    if (selectedLocationId && !populatedLocations.some(location => location.id === selectedLocationId)) {
      setSelectedLocationId(null);
    }
  }, [populatedLocations, selectedLocationId]);

  function clearFilters() {
    setSearch('');
    setSelectedEstate(ALL_ESTATES);
    setSelectedGroup(ALL_GROUPS);
    setSelectedLocationId(null);
  }

  return <section className="biodiversity-map-page" aria-label="Biodiversity estate map">
    {!loading && error && <MapError message={error} onRetry={loadSource} />}

    {source && <>
      {source.mapWarnings?.map(warning => <div className="biodiversity-map-data-warning" role="status" key={warning}>
        <AlertCircle size={16} /> {warning}
      </div>)}

      <section className="biodiversity-map-workspace">
        <BiodiversityMapCanvas
          locations={populatedLocations}
          districtFeatures={source.districtFeatures || []}
          boundaryFeatureCount={source.estateFeatures?.length || 0}
          selectedLocationId={selectedLocationId}
          onSelectLocation={setSelectedLocationId}
          loading={loading}
          error={error}
          hasData={Boolean(source)}
        />
        <div className="biodiversity-map-side-column">
          <MapFilters
            estates={estates}
            groups={availableGroups}
            search={search}
            selectedEstate={selectedEstate}
            selectedGroup={selectedGroup}
            filtersActive={filtersActive}
            locationCount={populatedLocations.length}
            speciesCount={distinctSpeciesCount}
            unmappedCount={recordsWithoutEstateMatch}
            hiddenPolygonCount={hiddenEmptyPolygonCount}
            loading={loading}
            onSearchChange={setSearch}
            onEstateChange={setSelectedEstate}
            onGroupChange={setSelectedGroup}
            onClear={clearFilters}
            onRefresh={loadSource}
          />
          <SpeciesLocationPanel
            location={selectedLocation}
            locationCount={populatedLocations.length}
            onClearSelection={() => setSelectedLocationId(null)}
          />
        </div>
      </section>
    </>}
  </section>;
}
