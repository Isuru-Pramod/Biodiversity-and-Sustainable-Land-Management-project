import { useMemo, useState } from 'react';
import { MapPin, X } from 'lucide-react';

const CONSERVATION_STATUSES = [
  { code: 'CR', label: 'Critically endangered' },
  { code: 'EN', label: 'Endangered' },
  { code: 'VU', label: 'Vulnerable' },
  { code: 'NT', label: 'Near threatened' },
  { code: 'DD', label: 'Data deficient' },
];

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

function SpeciesNameList({ species }) {
  const sortedSpecies = useMemo(() => [...species].sort((left, right) => {
    const leftName = left.scientificName || left.englishName || '';
    const rightName = right.scientificName || right.englishName || '';
    return leftName.localeCompare(rightName, undefined, { sensitivity: 'base' });
  }), [species]);

  return <section className="biodiversity-selected-species" aria-label="Species in selected estate">
    <div className="biodiversity-analysis-heading">
      <div>
        <h3>All species</h3>
        <p>{species.length.toLocaleString()} species · all years</p>
      </div>
    </div>
    <div className="biodiversity-selected-species-list" role="list">
      {sortedSpecies.length
        ? sortedSpecies.map(item => <div className="biodiversity-selected-species-name" role="listitem" key={item.key}>
          {item.scientificName || item.englishName || 'Species name unavailable'}
        </div>)
        : <p className="biodiversity-empty-species-list">No species records are linked to this estate.</p>}
    </div>
  </section>;
}

export default function SpeciesLocationPanel({ location, locationCount, onClearSelection }) {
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
      <SpeciesNameList species={location.species} />
    </div>
  </aside>;
}
