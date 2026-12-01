import { useEffect, useMemo, useRef, useState } from 'react';
import { Layers, MapPin } from 'lucide-react';
import L from 'leaflet';
import { GeoJSON, MapContainer, TileLayer, ZoomControl, useMap } from 'react-leaflet';

function FitPolygonBounds({ estateFeatures, districtFeatures, focusedLocationId }) {
  const map = useMap();
  const featureCollection = useMemo(() => ({
    type: 'FeatureCollection',
    features: focusedLocationId
      ? estateFeatures.filter(location => location.id === focusedLocationId).map(location => location.feature)
      : estateFeatures.length
        ? estateFeatures.map(location => location.feature)
        : districtFeatures,
  }), [estateFeatures, districtFeatures, focusedLocationId]);

  useEffect(() => {
    const bounds = L.geoJSON(featureCollection).getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [24, 24], maxZoom: 13 });
    } else {
      map.setView([6.15, 80.28], 9);
    }
  }, [featureCollection, map]);

  return null;
}

const SPECIES_COLOR_RAMP = ['#ef4444', '#f97316', '#eab308', '#65a30d', '#14532d'];

// Quantile breaks adapt to the currently visible estates, including taxonomic-group filters.
function createSpeciesColorScale(locations) {
  const counts = locations
    .map(location => location.species.length)
    .filter(count => count > 0)
    .sort((left, right) => left - right);

  if (!counts.length) return { classes: [], colorFor: () => SPECIES_COLOR_RAMP[0] };

  const quantileBreaks = [0.2, 0.4, 0.6, 0.8]
    .map(quantile => counts[Math.ceil(quantile * counts.length) - 1]);
  quantileBreaks.push(counts[counts.length - 1]);
  const upperBounds = [...new Set(quantileBreaks)].sort((left, right) => left - right);

  const classes = upperBounds.map((upperBound, index) => {
    const colorIndex = upperBounds.length === 1
      ? Math.floor(SPECIES_COLOR_RAMP.length / 2)
      : Math.round(index * (SPECIES_COLOR_RAMP.length - 1) / (upperBounds.length - 1));
    const lowerBound = index === 0 ? 1 : upperBounds[index - 1] + 1;
    return {
      label: lowerBound === upperBound ? `${upperBound}` : `${lowerBound}–${upperBound}`,
      color: SPECIES_COLOR_RAMP[colorIndex],
      upperBound,
    };
  });

  return {
    classes,
    colorFor: count => {
      const classIndex = upperBounds.findIndex(upperBound => count <= upperBound);
      return classes[classIndex < 0 ? classes.length - 1 : classIndex].color;
    },
  };
}

function EstateTooltip(feature, layer, onSelectLocation, selectedLocationIdRef) {
  const { estateName, recordCount = 0, speciesCount = 0 } = feature.properties || {};
  const tooltip = document.createElement('span');
  tooltip.textContent = `${estateName || 'Estate'} · ${speciesCount} species · ${recordCount} records`;
  layer.bindTooltip(tooltip, {
    sticky: true,
    direction: 'top',
  });
  layer.on('click', () => {
    const mapId = feature.properties?.mapId;
    if (mapId) {
      onSelectLocation(selectedLocationIdRef.current === mapId ? null : mapId);
    }
  });
}

export default function BiodiversityMapCanvas({
  locations,
  districtFeatures,
  boundaryFeatureCount,
  selectedLocationId,
  focusedLocationId,
  onSelectLocation,
  searchQuery,
  loading,
  error,
  hasData,
}) {
  // Start with the clean district boundary view; street tiles remain an optional context layer.
  const [baseLayer, setBaseLayer] = useState('district');
  const selectedLocationIdRef = useRef(selectedLocationId);
  const onSelectLocationRef = useRef(onSelectLocation);
  useEffect(() => {
    selectedLocationIdRef.current = selectedLocationId;
    onSelectLocationRef.current = onSelectLocation;
  }, [selectedLocationId, onSelectLocation]);
  const normalizedSpeciesQuery = searchQuery.trim().toLocaleLowerCase();
  const locationById = useMemo(() => new Map(locations.map(location => [location.id, location])), [locations]);
  const speciesColorScale = useMemo(() => createSpeciesColorScale(locations), [locations]);
  const matchingLocationIds = useMemo(() => {
    if (!normalizedSpeciesQuery) return new Set();
    return new Set(locations.filter(location => location.species.some(species => (
      [species.scientificName, ...species.subspecies]
        .some(name => String(name || '').toLocaleLowerCase().includes(normalizedSpeciesQuery))
    ))).map(location => location.id));
  }, [locations, normalizedSpeciesQuery]);
  const estateFeatureCollection = useMemo(() => ({
    type: 'FeatureCollection',
    features: locations.map(location => location.feature),
  }), [locations]);
  const districtFeatureCollection = useMemo(() => ({ type: 'FeatureCollection', features: districtFeatures }), [districtFeatures]);

  function styleEstate(feature) {
    const properties = feature.properties || {};
    const selected = properties.mapId === selectedLocationId;
    const speciesCount = locationById.get(properties.mapId)?.species.length || 0;
    const speciesMatch = matchingLocationIds.has(properties.mapId);
    const searching = Boolean(normalizedSpeciesQuery);
    return {
      color: selected ? '#582c83' : searching && !speciesMatch ? '#8b9690' : '#234536',
      weight: selected ? 3.2 : searching && speciesMatch ? 2.2 : 1.6,
      opacity: 1,
      fillColor: searching
        ? speciesMatch ? '#16803c' : '#cbd2ce'
        : selected ? '#a855f7' : speciesColorScale.colorFor(speciesCount),
      fillOpacity: selected ? 0.9 : searching && !speciesMatch ? 0.72 : 0.9,
    };
  }

  const districtStyle = baseLayer === 'district'
    ? { color: '#171702', weight: 3, opacity: 1, fillColor: '#FFF2AE', fillOpacity: 0.92 }
    : { color: '#173e32', weight: 2.8, opacity: 1, fillColor: '#ffffff', fillOpacity: 0.02 };

  return <div className="biodiversity-map-canvas-wrap">
    <MapContainer
      center={[6.15, 80.28]}
      zoom={9}
      scrollWheelZoom
      zoomControl={false}
      preferCanvas
      className={`biodiversity-leaflet-map ${baseLayer === 'district' ? 'district-base-layer' : 'street-base-layer'}`}
    >
      {baseLayer === 'street' && <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />}
      <ZoomControl position="bottomright" />
      <FitPolygonBounds
        estateFeatures={locations}
        districtFeatures={districtFeatures}
        focusedLocationId={focusedLocationId}
      />
      {districtFeatures.length > 0 && <GeoJSON
        data={districtFeatureCollection}
        interactive={false}
        style={districtStyle}
      />}
      {locations.length > 0 && <GeoJSON
        data={estateFeatureCollection}
        style={styleEstate}
        onEachFeature={(feature, layer) => EstateTooltip(
          feature,
          layer,
          locationId => onSelectLocationRef.current(locationId),
          selectedLocationIdRef,
        )}
      />}
    </MapContainer>

    <label className="biodiversity-map-layer-select">
      <Layers size={16} aria-hidden="true" />
      <span>Map layer</span>
      <select aria-label="Map layer" value={baseLayer} onChange={event => setBaseLayer(event.target.value)}>
        <option value="district">District boundary</option>
        <option value="street">OpenStreetMap</option>
      </select>
    </label>

    {loading && <div className="biodiversity-map-loading"><span className="size-[18px] animate-spin rounded-full border-2 border-[#d9e8dc] border-t-[#398152]" /> Loading estate boundaries…</div>}
    {!loading && !error && hasData && locations.length === 0 && <div className="biodiversity-map-empty-overlay">
      <MapPin size={21} />
      <strong>{boundaryFeatureCount ? 'No estates with matching species' : 'No estate polygons are available'}</strong>
    </div>}
    <div className="biodiversity-map-legend polygon-legend">
      {normalizedSpeciesQuery
        ? <>
          <strong>Search result · {searchQuery}</strong>
          <span><i className="polygon-swatch species-match" /> Contains species</span>
          <span><i className="polygon-swatch species-no-match" /> Other estate</span>
        </>
        : <>
          <strong>Species per estate</strong>
          <span><i className="polygon-swatch species-zero" /> 0 · hidden</span>
          {speciesColorScale.classes.map(item => <span key={item.label}>
            <i className="polygon-swatch" style={{ backgroundColor: item.color }} /> {item.label}
          </span>)}
        </>}
      <span className="polygon-selected-key"><i className="polygon-swatch selected" /> Selected</span>
    </div>
  </div>;
}
