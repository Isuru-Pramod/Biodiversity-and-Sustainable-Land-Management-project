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
  const [focusedLocationId, setFocusedLocationId] = useState(null);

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

  const availableGroups = useMemo(() => {
    if (!source) return [];
    return GROUP_ORDER.filter(group => source.observations.some(record => record.group === group));
  }, [source]);

  const speciesSuggestions = useMemo(() => {
    if (!source) return [];
    return [...new Set(source.observations
      .filter(record => selectedGroup === ALL_GROUPS || record.group === selectedGroup)
      .map(record => record.scientificName || [record.genus, record.species].filter(Boolean).join(' '))
      .filter(Boolean))]
      .sort((left, right) => left.localeCompare(right, undefined, { sensitivity: 'base' }));
  }, [source, selectedGroup]);

  // Taxonomic group filters the map; species-name search is used separately to highlight matching estates.
  const recordsMatchingGroup = useMemo(() => {
    if (!source) return [];
    return source.observations.filter(record => selectedGroup === ALL_GROUPS || record.group === selectedGroup);
  }, [source, selectedGroup]);

  const candidateLocations = useMemo(
    () => makeEstateLocations(recordsMatchingGroup, source?.estateFeatures || []),
    [recordsMatchingGroup, source],
  );
  const estates = useMemo(() => candidateLocations
    .filter(location => location.species.length > 0 && location.estateCode)
    .map(location => ({
      code: normalizeEstateCode(location.estateCode),
      name: location.estateName || location.estateCode,
    }))
    .sort((left, right) => left.name.localeCompare(right.name, undefined, { sensitivity: 'base' })),
  [candidateLocations]);

  const searchedSpecies = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query || !source) return [];

    const matchesByKey = new Map();
    for (const record of source.observations) {
      if (selectedGroup !== ALL_GROUPS && record.group !== selectedGroup) continue;
      if (selectedEstate !== ALL_ESTATES && normalizeEstateCode(record.estateCode) !== selectedEstate) continue;

      const scientificName = record.scientificName || [record.genus, record.species].filter(Boolean).join(' ');
      const namesToSearch = [scientificName, record.genus, record.species, record.subspecies];
      if (!namesToSearch.some(value => String(value || '').toLocaleLowerCase().includes(query))) continue;

      const key = record.speciesKey || `${record.genus || ''}\u001f${record.species || ''}`;
      if (!record.genus || !record.species || matchesByKey.has(key)) {
        const existing = matchesByKey.get(key);
        if (existing) {
          existing.recordCount += 1;
          if (record.estate) existing.estates.add(record.estate);
          if (Number.isInteger(record.surveyYear)) existing.years.add(record.surveyYear);
          if (record.subspecies) existing.subspecies.add(record.subspecies);
        }
        continue;
      }

      matchesByKey.set(key, {
        key,
        scientificName,
        englishName: record.englishName,
        sinhalaName: record.sinhalaName,
        group: record.group,
        family: record.family,
        order: record.order,
        habit: record.habit,
        taxonomicStatus: record.taxonomicStatus,
        nationalStatus: record.nationalStatus,
        globalStatus: record.globalStatus,
        invasiveAlienStatus: record.invasiveAlienStatus,
        subspecies: new Set(record.subspecies ? [record.subspecies] : []),
        estates: new Set(record.estate ? [record.estate] : []),
        years: new Set(Number.isInteger(record.surveyYear) ? [record.surveyYear] : []),
        recordCount: 1,
      });
    }

    return [...matchesByKey.values()].map(species => ({
      ...species,
      subspecies: [...species.subspecies].sort(),
      estates: [...species.estates].sort((left, right) => left.localeCompare(right, undefined, { sensitivity: 'base' })),
      years: [...species.years].sort((left, right) => left - right),
    })).sort((left, right) => left.scientificName.localeCompare(right.scientificName, undefined, { sensitivity: 'base' }));
  }, [source, search, selectedGroup, selectedEstate]);

  const populatedLocations = useMemo(
    () => candidateLocations.filter(location => location.species.length > 0),
    [candidateLocations],
  );
  const hiddenEmptyPolygonCount = candidateLocations.length - populatedLocations.length;
  const matchedRecordCount = candidateLocations.reduce((sum, location) => sum + location.recordCount, 0);
  const distinctSpeciesCount = new Set(candidateLocations.flatMap(location => location.species.map(species => species.key))).size;
  const recordsWithoutEstateMatch = recordsMatchingGroup.length - matchedRecordCount;
  // Candidate locations follow the active taxonomic-group filter across all survey years.
  const selectedLocation = candidateLocations.find(location => location.id === selectedLocationId) || null;
  const filtersActive = search.trim() || selectedEstate !== ALL_ESTATES || selectedGroup !== ALL_GROUPS;

  // Keep the estate selector aligned with polygons that still contain species under the active filters.
  useEffect(() => {
    if (selectedEstate !== ALL_ESTATES && !estates.some(estate => estate.code === selectedEstate)) {
      setSelectedEstate(ALL_ESTATES);
      setSelectedLocationId(null);
      setFocusedLocationId(null);
    }
  }, [estates, selectedEstate]);

  // If a taxonomic-group change hides the active estate, clear its details panel.
  useEffect(() => {
    if (selectedLocationId && !populatedLocations.some(location => location.id === selectedLocationId)) {
      setSelectedLocationId(null);
      setFocusedLocationId(null);
    }
  }, [populatedLocations, selectedLocationId]);

  function clearFilters() {
    setSearch('');
    setSelectedEstate(ALL_ESTATES);
    setSelectedGroup(ALL_GROUPS);
    setSelectedLocationId(null);
    setFocusedLocationId(null);
  }

  function handleEstateChange(estateCode) {
    // Choosing an estate leaves species-search mode and returns the panel to estate analysis.
    setSearch('');
    setSelectedEstate(estateCode);
    if (estateCode === ALL_ESTATES) {
      setSelectedLocationId(null);
      setFocusedLocationId(null);
      return;
    }

    const estate = candidateLocations.find(location => normalizeEstateCode(location.estateCode) === estateCode);
    setSelectedLocationId(estate?.id || null);
    setFocusedLocationId(estate?.id || null);
  }

  function handleSearchChange(value) {
    setSearch(value);
    if (value.trim()) {
      setSelectedEstate(ALL_ESTATES);
      setSelectedGroup(ALL_GROUPS);
      setSelectedLocationId(null);
      setFocusedLocationId(null);
    }
  }

  function handleMapLocationSelect(locationId) {
    setSelectedLocationId(locationId);
    if (!locationId) {
      setSelectedEstate(ALL_ESTATES);
      setFocusedLocationId(null);
      return;
    }

    // Map clicks change the selected estate without zooming away from the surrounding polygons.
    setFocusedLocationId(null);
    const estate = populatedLocations.find(location => location.id === locationId);
    const estateCode = normalizeEstateCode(estate?.estateCode);
    if (search.trim()) {
      setSearch('');
      setSelectedGroup(ALL_GROUPS);
    }
    if (estateCode) setSelectedEstate(estateCode);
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
          focusedLocationId={focusedLocationId}
          onSelectLocation={handleMapLocationSelect}
          searchQuery={search}
          loading={loading}
          error={error}
          hasData={Boolean(source)}
        />
        <div className="biodiversity-map-side-column">
          <MapFilters
            estates={estates}
            groups={availableGroups}
            search={search}
            speciesSuggestions={speciesSuggestions}
            selectedEstate={selectedEstate}
            selectedGroup={selectedGroup}
            filtersDisabled={Boolean(search.trim())}
            filtersActive={filtersActive}
            locationCount={populatedLocations.length}
            speciesCount={distinctSpeciesCount}
            unmappedCount={recordsWithoutEstateMatch}
            hiddenPolygonCount={hiddenEmptyPolygonCount}
            loading={loading}
            onSearchChange={handleSearchChange}
            onEstateChange={handleEstateChange}
            onGroupChange={setSelectedGroup}
            onClear={clearFilters}
            onRefresh={loadSource}
          />
          <SpeciesLocationPanel
            location={selectedLocation}
            locationCount={populatedLocations.length}
            selectedGroup={selectedGroup}
            searchQuery={search}
            searchedSpecies={searchedSpecies}
            onClearSelection={() => setSelectedLocationId(null)}
            onClearSearch={() => setSearch('')}
          />
        </div>
      </section>
    </>}
  </section>;
}
