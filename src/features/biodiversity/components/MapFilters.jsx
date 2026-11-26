import { AlertCircle, EyeOff, Filter, Leaf, MapPin, RefreshCw, Search, X } from 'lucide-react';
import { GROUP_LABELS } from '../utils/mapLocations';

export default function MapFilters({
  estates,
  groups,
  search,
  selectedEstate,
  selectedGroup,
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
  return <section className="biodiversity-map-filter-card" aria-label="Map filters">
    <div className="biodiversity-map-filter-heading">
      <span><Filter size={15} /> Refine map</span>
      {filtersActive && <button type="button" onClick={onClear}><X size={13} /> Clear filters</button>}
    </div>
    <div className="biodiversity-map-filter-controls">
      <label className="biodiversity-map-search">
        <span>Search species or place</span>
        <div><Search size={16} /><input value={search} onChange={event => onSearchChange(event.target.value)} placeholder="Scientific name, common name, estate…" /></div>
      </label>
      <label>
        <span>Estate</span>
        <select value={selectedEstate} onChange={event => onEstateChange(event.target.value)}>
          <option>All estates</option>
          {estates.map(estate => <option key={estate.code} value={estate.code}>{estate.name}</option>)}
        </select>
      </label>
      <label>
        <span>Taxonomic group</span>
        <select value={selectedGroup} onChange={event => onGroupChange(event.target.value)}>
          <option>All groups</option>
          {groups.map(group => <option key={group} value={group}>{GROUP_LABELS[group]}</option>)}
        </select>
      </label>
      <button type="button" className="biodiversity-map-refresh" onClick={onRefresh} disabled={loading}>
        <RefreshCw size={15} /> Refresh
      </button>
    </div>
    <div className="biodiversity-map-stat-row">
      <div><MapPin size={16} /><span>Estates with species</span><strong>{locationCount.toLocaleString()}</strong></div>
      <div><Leaf size={16} /><span>Distinct species in estates</span><strong>{speciesCount.toLocaleString()}</strong></div>
      <div className={unmappedCount ? 'has-unmapped' : ''}><AlertCircle size={16} /><span>Records without polygon match</span><strong>{unmappedCount.toLocaleString()}</strong></div>
      {hiddenPolygonCount > 0 && <div><EyeOff size={16} /><span>Zero-species polygons hidden</span><strong>{hiddenPolygonCount.toLocaleString()}</strong></div>}
    </div>
  </section>;
}
