import { useMemo } from 'react';
import { AlertCircle, EyeOff, Filter, Leaf, MapPin, RefreshCw, Search, X } from 'lucide-react';
import { GROUP_LABELS } from '../utils/mapLocations';

export default function MapFilters({
  estates,
  groups,
  search,
  speciesSuggestions,
  selectedEstate,
  selectedGroup,
  filtersDisabled,
  filtersActive,
  locationCount,
  speciesCount,
  unmappedCount,
  hiddenPolygonCount,
  loading,
  onSearchChange,
  onEstateChange,
  onGroupChange,
  onClear,
  onRefresh,
}) {
  const matchingSuggestions = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return speciesSuggestions
      .filter(name => !query || name.toLocaleLowerCase().includes(query))
      .slice(0, 30);
  }, [search, speciesSuggestions]);

  return <section className="biodiversity-map-filter-card" aria-label="Map filters">
    <div className="biodiversity-map-filter-heading">
      <span><Filter size={15} /> Refine map</span>
      {filtersActive && <button type="button" onClick={onClear}><X size={13} /> Clear filters</button>}
    </div>
    <div className="biodiversity-map-filter-controls">
      <label className="biodiversity-map-search">
        <span>Search species name</span>
        <div><Search size={16} /><input
          list="biodiversity-species-name-suggestions"
          value={search}
          onChange={event => onSearchChange(event.target.value)}
          placeholder="Scientific name, e.g. Panthera pardus"
          autoComplete="off"
        /></div>
        <datalist id="biodiversity-species-name-suggestions">
          {matchingSuggestions.map(name => <option value={name} key={name} />)}
        </datalist>
      </label>
      <label>
        <span>Estate</span>
        <select disabled={filtersDisabled} value={selectedEstate} onChange={event => onEstateChange(event.target.value)}>
          <option>All estates</option>
          {estates.map(estate => <option key={estate.code} value={estate.code}>{estate.name}</option>)}
        </select>
      </label>
      <label>
        <span>Taxonomic group</span>
        <select disabled={filtersDisabled} value={selectedGroup} onChange={event => onGroupChange(event.target.value)}>
          <option>All groups</option>
          {groups.map(group => <option key={group} value={group}>{GROUP_LABELS[group]}</option>)}
        </select>
      </label>
      <button type="button" className="biodiversity-map-refresh" onClick={onRefresh} disabled={loading}>
        <RefreshCw size={15} /> Refresh
      </button>
    </div>
    <div className="biodiversity-map-stat-row">
      <div><MapPin size={16} /><span> Estates count</span><strong>{locationCount.toLocaleString()}</strong></div>
      <div><Leaf size={16} /><span>Distinct species in estates</span><strong>{speciesCount.toLocaleString()}</strong></div>

    </div>
  </section>;
}
