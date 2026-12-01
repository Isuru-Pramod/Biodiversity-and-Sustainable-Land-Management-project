import { useMemo, useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { GROUP_LABELS } from '../utils/mapLocations';

const CONSERVATION_STATUSES = [
  { code: 'CR', label: 'Critically endangered' },
  { code: 'EN', label: 'Endangered' },
  { code: 'VU', label: 'Vulnerable' },
  { code: 'NT', label: 'Near threatened' },
  { code: 'DD', label: 'Data deficient' },
];

const GROUP_SPECIES_TITLES = {
  dragonflies: 'Dragonfly species',
  butterflies: 'Butterfly species',
  'freshwater fish': 'Freshwater fish species',
  amphibians: 'Amphibian species',
  reptiles: 'Reptile species',
  birds: 'Bird species',
  mammals: 'Mammal species',
  plants: 'Plant species',
  unmatched: 'Unclassified species',
};

function getStatusCode(value) {
  const status = String(value ?? '').trim().toLocaleUpperCase();
  const abbreviation = status.match(/^(CR|EN|VU|NT|DD)(?:\b|\s|\()/);
  if (abbreviation) return abbreviation[1];

  const words = status.replace(/[^A-Z]+/g, ' ').trim();
  if (words.includes('CRITICALLY ENDANGERED')) return 'CR';
  if (words.includes('ENDANGERED')) return 'EN';
  if (words.includes('VULNERABLE')) return 'VU';
  if (words.includes('NEAR THREATENED')) return 'NT';
  if (words.includes('DATA DEFICIENT')) return 'DD';
  return null;
}

function ConservationStatusChart({ species }) {
  const [statusBasis, setStatusBasis] = useState('national');
  const statusCounts = useMemo(() => {
    const counts = Object.fromEntries(CONSERVATION_STATUSES.map(({ code }) => [code, 0]));
    const field = statusBasis === 'national' ? 'nationalStatus' : 'globalStatus';

    for (const item of species) {
      const code = getStatusCode(item[field]);
      if (code && Object.hasOwn(counts, code)) counts[code] += 1;
    }
    return counts;
  }, [species, statusBasis]);
  const largestCount = Math.max(1, ...Object.values(statusCounts));

  return <section className="biodiversity-status-chart" aria-label="Conservation status totals">
    <div className="biodiversity-analysis-heading">
      <div>
        <h3>Conservation status</h3>
        <p>Distinct species · all years</p>
      </div>
      <label>
        <select aria-label="Status dataset" value={statusBasis} onChange={event => setStatusBasis(event.target.value)}>
          <option value="national">National</option>
          <option value="global">Global</option>
        </select>
      </label>
    </div>
    <div className="biodiversity-status-bars">
      {CONSERVATION_STATUSES.map(({ code, label }) => {
        const count = statusCounts[code];
        const width = `${(count / largestCount) * 100}%`;
        return <div className="biodiversity-status-bar-row" key={code} title={label}>
          <strong>{code}</strong>
          <div className="biodiversity-status-track" role="img" aria-label={`${label}: ${count} species`}>
            <span className={`status-bar status-${code.toLocaleLowerCase()}`} style={{ width }} />
          </div>
          <span className="biodiversity-status-count">{count.toLocaleString()}</span>
        </div>;
      })}
    </div>
  </section>;
}

function SpeciesNameList({ species, selectedGroup }) {
  const sortedSpecies = useMemo(() => [...species].sort((left, right) => {
    const leftName = left.scientificName || left.englishName || '';
    const rightName = right.scientificName || right.englishName || '';
    return leftName.localeCompare(rightName, undefined, { sensitivity: 'base' });
  }), [species]);
  const title = GROUP_SPECIES_TITLES[selectedGroup] || 'All species';

  return <section className="biodiversity-selected-species" aria-label={`${title} in selected estate`}>
    <div className="biodiversity-analysis-heading">
      <div>
        <h3>{title}</h3>
        <p>{species.length.toLocaleString()} species · all years</p>
      </div>
    </div>
    <div className="biodiversity-selected-species-list">
      {sortedSpecies.length
        ? <table className="biodiversity-selected-species-table">
          <thead>
            <tr>
              <th scope="col">Genus</th>
              <th scope="col">Species</th>
              <th scope="col">Subspecies</th>
            </tr>
          </thead>
          <tbody className="font-medium text-gray-700">
            {sortedSpecies.map(item => <tr key={item.key}>
              <td><i>{item.genus || '—'}</i></td>
              <td><i>{item.species || '—'}</i></td>
              <td>{item.subspecies.length ? item.subspecies.join(', ') : '—'}</td>
            </tr>)}
          </tbody>
        </table>
        : <p className="biodiversity-empty-species-list">No species records are linked to this estate.</p>}
    </div>
  </section>;
}

function SpeciesSearchResult({ species }) {
  const details = [
    ['English name', species.englishName],
    ['Sinhala name', species.sinhalaName],
    ['Taxonomic group', GROUP_LABELS[species.group] || species.group],
    ['Family', species.family],
    ['Order', species.order],
    ['National status', species.nationalStatus],
    ['Global status', species.globalStatus],
    ['Habit', species.habit],
    ['Subspecies', species.subspecies],
    ['Survey years', species.years],
    ['Recorded estates', species.estates],
    ['Survey records', species.recordCount],
  ].filter(([, value]) => value && (!Array.isArray(value) || value.length));

  return <article className="biodiversity-species-search-card">
    <h3><i>{species.scientificName}</i></h3>
    <dl >
      {details.map(([label, value]) => <div key={label}>
        <dt>{label}</dt>
        <dd ><span className='text-[12px] font-medium text-gray-700'>{Array.isArray(value) ? value.join(', ') : String(value)}</span></dd>
      </div>)}
    </dl>
  </article>;
}

function SpeciesSearchPanel({ query, species, onClearSearch }) {
  const totalRecords = species.reduce((total, item) => total + item.recordCount, 0);
  const heading = species.length === 1
    ? species[0].scientificName
    : species.length
      ? `${species.length.toLocaleString()} matching species`
      : 'No matching species';

  return <aside className="biodiversity-map-detail-panel" aria-live="polite">
    <div className="biodiversity-map-detail-header">
      <div className="biodiversity-map-detail-title-row">
        <span className="biodiversity-map-detail-eyebrow">SPECIES SEARCH</span>
        <button type="button" onClick={onClearSearch} aria-label="Clear species search">
          <X size={14} /> Clear search
        </button>
      </div>
      <h2>{heading}</h2>
      <p>Scientific name contains “{query}” · all survey years</p>
      <div className="biodiversity-map-location-stats">
        <span><strong>{species.length}</strong> species</span>
        <span><strong>{totalRecords.toLocaleString()}</strong> survey records</span>
      </div>
    </div>
    <div className="biodiversity-species-search-results">
      {species.length
        ? species.map(item => <SpeciesSearchResult key={item.key} species={item} />)
        : <p className="biodiversity-empty-species-list ">Try a different scientific species name or check the selected estate and taxonomic group filters.</p>}
    </div>
  </aside>;
}

export default function SpeciesLocationPanel({
  location,
  locationCount,
  selectedGroup,
  searchQuery,
  searchedSpecies,
  onClearSelection,
  onClearSearch,
}) {
  if (searchQuery.trim()) {
    return <SpeciesSearchPanel query={searchQuery.trim()} species={searchedSpecies} onClearSearch={onClearSearch} />;
  }

  if (!location) {
    return <aside className="biodiversity-map-detail-panel" aria-live="polite">
      <div className="biodiversity-map-no-selection">
        <span><MapPin size={24} /></span>
        <h2>Select an estate polygon</h2>
        <p>Click an estate boundary to browse its recorded species, taxonomy, conservation status, and survey years.</p>
        <div><strong>{locationCount}</strong> estate polygons are visible on the map.</div>
      </div>
    </aside>;
  }

  return <aside className="biodiversity-map-detail-panel" aria-live="polite">
    <div className="biodiversity-map-detail-header">
      <div className="biodiversity-map-detail-title-row">
        <span className="biodiversity-map-detail-eyebrow">SELECTED ESTATE</span>
        <button type="button" onClick={onClearSelection} aria-label="Clear selected estate">
          <X size={14} /> Clear
        </button>
      </div>
      <h2>{location.estateName}</h2>
      <p>{location.estateCode ? `Es_code · ${location.estateCode}` : 'Estate code not available'}</p>
      <div className="biodiversity-map-location-stats">
        <span><strong>{location.species.length}</strong> species</span>
        <span><strong>{location.recordCount}</strong> survey records</span>
      </div>
    </div>
    <div className="biodiversity-selected-analysis">
      <ConservationStatusChart species={location.species} />
      <SpeciesNameList species={location.species} selectedGroup={selectedGroup} />
    </div>
  </aside>;
}
