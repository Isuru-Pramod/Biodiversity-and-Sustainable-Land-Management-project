export const GROUP_LABELS = {
  dragonflies: 'Dragonflies',
  butterflies: 'Butterflies',
  'freshwater fish': 'Freshwater fish',
  amphibians: 'Amphibians',
  reptiles: 'Reptiles',
  birds: 'Birds',
  mammals: 'Mammals',
  plants: 'Plants',
  unmatched: 'Unclassified',
};

export const GROUP_ORDER = Object.keys(GROUP_LABELS);

export function normalizeEstateCode(value) {
  const code = String(value ?? '').trim();
  return code.replace(/\.0+$/, '').replace(/\s+/g, '').toLocaleUpperCase();
}

function groupSpecies(records) {
  const speciesByKey = new Map();

  for (const record of records) {
    const key = record.speciesKey || `${record.genus || ''} ${record.species || ''}`.trim();
    if (!key) continue;

    if (!speciesByKey.has(key)) {
      speciesByKey.set(key, {
        key,
        genus: record.genus || '',
        species: record.species || '',
        scientificName: record.scientificName || [record.genus, record.species].filter(Boolean).join(' '),
        subspecies: new Set(),
        englishName: record.englishName,
        sinhalaName: record.sinhalaName,
        group: record.group || 'unmatched',
        order: record.order,
        family: record.family,
        habit: record.habit,
        taxonomicStatus: record.taxonomicStatus,
        nationalStatus: record.nationalStatus,
        globalStatus: record.globalStatus,
        invasiveAlienStatus: record.invasiveAlienStatus,
        estates: new Set(),
        years: new Set(),
        records: 0,
      });
    }

    const species = speciesByKey.get(key);
    if (record.subspecies) species.subspecies.add(record.subspecies);
    if (record.estate) species.estates.add(record.estate);
    if (Number.isInteger(record.surveyYear)) species.years.add(record.surveyYear);
    species.records += 1;
  }

  return [...speciesByKey.values()].map(item => ({
    ...item,
    subspecies: [...item.subspecies].sort(),
    estates: [...item.estates].sort((a, b) => a.localeCompare(b)),
    years: [...item.years].sort((a, b) => a - b),
  })).sort((a, b) => {
    const groupDifference = GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group);
    return groupDifference || a.scientificName.localeCompare(b.scientificName);
  });
}

export function makeEstateLocations(records, estateFeatures) {
  const recordsByEstateCode = new Map();

  for (const record of records) {
    const code = normalizeEstateCode(record.estateCode);
    if (!code) continue;
    if (!recordsByEstateCode.has(code)) recordsByEstateCode.set(code, []);
    recordsByEstateCode.get(code).push(record);
  }

  const featuresByEstateCode = new Map();
  const featuresWithoutCode = [];
  for (const feature of estateFeatures) {
    const code = normalizeEstateCode(feature.properties?.estateCode);
    if (!code) {
      featuresWithoutCode.push(feature);
      continue;
    }

    const existing = featuresByEstateCode.get(code);
    if (!existing) {
      featuresByEstateCode.set(code, feature);
      continue;
    }

    // Combine separate polygon parts for the same Es_code into one estate feature.
    const polygonParts = geometry => geometry?.type === 'Polygon'
      ? [geometry.coordinates]
      : geometry?.type === 'MultiPolygon' ? geometry.coordinates : [];
    const combinedParts = [...polygonParts(existing.geometry), ...polygonParts(feature.geometry)];
    featuresByEstateCode.set(code, {
      ...existing,
      geometry: { type: 'MultiPolygon', coordinates: combinedParts },
    });
  }

  const mergedFeatures = [...featuresByEstateCode.values(), ...featuresWithoutCode];
  return mergedFeatures.flatMap((feature, index) => {
    const properties = feature.properties || {};
    const code = normalizeEstateCode(properties.estateCode);

    const estateRecords = code ? recordsByEstateCode.get(code) || [] : [];
    const species = groupSpecies(estateRecords);
    const id = properties.mapId || `estate-${code || index}`;
    const estateFeature = {
      ...feature,
      properties: {
        ...properties,
        mapId: id,
        recordCount: estateRecords.length,
        speciesCount: species.length,
      },
    };

    return [{
      id,
      estateCode: properties.estateCode || null,
      estateName: properties.estateName || properties.estateCode || `Estate ${index + 1}`,
      geometry: feature.geometry,
      feature: estateFeature,
      species,
      recordCount: estateRecords.length,
    }];
  }).sort((left, right) => left.estateName.localeCompare(right.estateName, undefined, { sensitivity: 'base' }));
}
