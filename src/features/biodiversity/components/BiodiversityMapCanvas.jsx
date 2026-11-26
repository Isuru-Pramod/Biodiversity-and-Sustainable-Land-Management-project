import { useEffect, useMemo, useRef, useState } from 'react';
import { Layers, MapPin } from 'lucide-react';
import L from 'leaflet';
import { GeoJSON, MapContainer, TileLayer, ZoomControl, useMap } from 'react-leaflet';

function FitPolygonBounds({ estateFeatures, districtFeatures }) {
  const map = useMap();
  const featureCollection = useMemo(() => ({
    type: 'FeatureCollection',
    features: estateFeatures.length
      ? estateFeatures.map(location => location.feature)
      : districtFeatures,
  }), [estateFeatures, districtFeatures]);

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

function speciesFill(speciesCount) {
  if (speciesCount === 0) return '#b8c7d1';
  if (speciesCount <= 50) return '#C5D18E';
  if (speciesCount <= 100) return '#D1CF56';
  if (speciesCount <= 150) return '#72D12B';
  if (speciesCount <= 200) return '#00A603';
  if (speciesCount <= 300) return '#004D01';
  return '#087f73';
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
  selectedLocationId,
  onSelectLocation,
  loading,
  error,
  hasData,
}) {
  // Start with the clean district boundary view; street tiles remain an optional context layer.
  const [baseLayer, setBaseLayer] = useState('district');
  const selectedLocationIdRef = useRef(selectedLocationId);
  selectedLocationIdRef.current = selectedLocationId;
  const locationById = useMemo(() => new Map(locations.map(location => [location.id, location])), [locations]);
  const estateFeatureCollection = useMemo(() => ({
    type: 'FeatureCollection',
    features: locations.map(location => location.feature),
  }), [locations]);
  const districtFeatureCollection = useMemo(() => ({ type: 'FeatureCollection', features: districtFeatures }), [districtFeatures]);

  function styleEstate(feature) {
    const properties = feature.properties || {};
    const selected = properties.mapId === selectedLocationId;
    const speciesCount = locationById.get(properties.mapId)?.species.length || 0;
    return {
      color: selected ? '#582c83' : '#234536',
      weight: selected ? 3.2 : 1.8,
      opacity: 1,
      fillColor: selected ? '#a855f7' : speciesFill(speciesCount),
      fillOpacity: selected ? 0.88 : 0.9,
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
      <FitPolygonBounds estateFeatures={locations} districtFeatures={districtFeatures} />
      {districtFeatures.length > 0 && <GeoJSON
        data={districtFeatureCollection}
        interactive={false}
        style={districtStyle}
      />}
      {locations.length > 0 && <GeoJSON
        data={estateFeatureCollection}
        style={styleEstate}
        onEachFeature={(feature, layer) => EstateTooltip(feature, layer, onSelectLocation, selectedLocationIdRef)}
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

    {loading && <div className="biodiversity-map-loading"><span className="analysis-spinner" /> Loading estate boundaries…</div>}
    {!loading && !error && hasData && locations.length === 0 && <div className="biodiversity-map-empty-overlay">
      <MapPin size={21} /><strong>No estate polygons are available</strong><span>Check the Estate_boun_galle table and its AS_WKT geometry values.</span>
    </div>}
    <div className="biodiversity-map-legend polygon-legend">
      <strong>Species per estate</strong>
      <span><i className="polygon-swatch no-records" /> 0</span>
      <span><i className="polygon-swatch very low" /> 1–50</span>
      <span><i className="polygon-swatch low" /> 51–100</span>
      <span><i className="polygon-swatch medium" /> 101–150</span>
      <span><i className="polygon-swatch high" /> 151–200</span>
      <span><i className="polygon-swatch very-high" /> 201–300</span>
      <span><i className="polygon-swatch Ultra" /> 300+</span>
      <span className="polygon-selected-key"><i className="polygon-swatch selected" /> Selected</span>
    </div>
  </div>;
}
