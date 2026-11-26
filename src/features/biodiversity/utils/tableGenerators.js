export const BIODIVERSITY_TABLE_TYPES = [
  { id: 'all-years-overall', label: '1a · Composite table · all years · all estates' },
  { id: 'all-years-estate', label: '1b · Estate-wise table · all years' },
  { id: 'year-overall', label: '2a · Selected-year table · all estates' },
  { id: 'year-estate', label: '2b · Selected-year table · estate-wise' },
  { id: 'cumulative-overall', label: '3a · Cumulative species · all estates' },
  { id: 'cumulative-estate', label: '3b · Cumulative species · selected estate' },
  { id: 'new-overall', label: '4 · New species records · all estates' },
  { id: 'new-estate', label: '4b · New species records · estate-wise' },
  { id: 'country-native-share', label: 'Table 1 · Native + endemic species (% of country)', group: 'format-2' },
  { id: 'country-endemic-share', label: 'Table 2 · Endemic species (% of country)', group: 'format-2' },
  { id: 'country-threatened-share', label: 'Table 3 · Threatened species (% of country)', group: 'format-2' },
  { id: 'estate-cr-count', label: 'Table 4 · CR and CR(PE) species', group: 'format-2' },
  { id: 'estate-dd-flagship', label: 'Table 5 · DD and Flagship species', group: 'format-2' },
  { id: 'estate-exotic-share', label: 'Table 6 · Exotic species (%)', group: 'format-2' },
  { id: 'estate-ias-plants', label: 'Table 7 · Invasive alien plants', group: 'format-2' },
];

export const TAXA_ORDER = [
  'dragonflies',
  'butterflies',
  'freshwater fish',
  'amphibians',
  'reptiles',
  'birds',
  'mammals',
  'plants',
];

const GROUP_LABELS = {
  dragonflies: 'Dragonflies',
  butterflies: 'Butterflies',
  'freshwater fish': 'Freshwater Fish',
  amphibians: 'Amphibians',
  reptiles: 'Reptiles',
  birds: 'Birds',
  mammals: 'Mammals',
  plants: 'Plants',
  unmatched: 'Unmatched / unclassified',
};

const SUMMARY_COLUMNS = [
  { key: 'total', label: 'Total species' },
  { key: 'endemic', label: 'Endemic species' },
  { key: 'exotic', label: 'Exotic species' },
  { key: 'cr', label: 'CR' },
  { key: 'en', label: 'EN' },
  { key: 'vu', label: 'VU' },
  { key: 'nt', label: 'NT' },
  { key: 'dd', label: 'DD' },
];

const SUMMARY_COLUMN_GROUPS = [
  { label: '', keys: ['total', 'endemic', 'exotic'] },
  { label: 'National conservation status', keys: ['cr', 'en', 'vu', 'nt', 'dd'] },
];

// Taxa displayed by the seven additional report-format tables.
const FORMAT_TWO_GROUPS = [
  'plants',
  'amphibians',
  'reptiles',
  'birds',
  'mammals',
  'freshwater fish',
  'dragonflies',
  'butterflies',
];

const FORMAT_TWO_LABELS = {
  ...GROUP_LABELS,
  'freshwater fish': 'Fish',
};

// National comparison denominators supplied with the requested report format.
const COUNTRY_TOTALS = {
  nativeEndemic: {
    plants: 3229,
    amphibians: 121,
    reptiles: 239,
    birds: 246,
    mammals: 94,
    'freshwater fish': 96,
    dragonflies: 133,
    butterflies: 245,
  },
  endemic: {
    plants: 932,
    amphibians: 108,
    reptiles: 157,
    birds: 35,
    mammals: 24,
    'freshwater fish': 56,
    dragonflies: 60,
    butterflies: 31,
  },
  threatened: {
    plants: 1687,
    amphibians: 71,
    reptiles: 101,
    birds: 81,
    mammals: 53,
    'freshwater fish': 45,
    dragonflies: 60,
    butterflies: 99,
  },
};

const THREATENED_STATUSES_BY_GROUP = {
  plants: ['cr', 'cr(pe)', 'en', 'vu'],
  amphibians: ['cr', 'en', 'vu'],
  reptiles: ['cr', 'en', 'vu'],
  birds: ['cr', 'cr(pe)', 'en', 'vu'],
  mammals: ['cr', 'en', 'vu'],
  'freshwater fish': ['cr', 'en', 'vu'],
  dragonflies: ['cr', 'en', 'vu'],
  butterflies: ['cr', 'en', 'vu'],
};

// Shared normalization and counting helpers used by every report format.
function normalize(value) {
  return String(value ?? '').trim().toLocaleLowerCase().replace(/\s+/g, ' ');
}

function getScopeRows(observations, { year, estate, beforeYear } = {}) {
  return observations.filter(row => {
    if (!row.speciesKey) return false;
    if (year !== undefined && row.surveyYear !== year) return false;
    if (estate !== undefined && row.estate !== estate) return false;
    if (beforeYear !== undefined && !(Number.isInteger(row.surveyYear) && row.surveyYear <= beforeYear)) return false;
    return true;
  });
}

function matchQuality(row) {
  if (row.referenceMatch === 'exact') return 3;
  if (row.referenceMatch === 'speciesFallback') return 2;
  return 1;
}

function getUniqueSpecies(observations) {
  const species = new Map();
  for (const row of observations) {
    const current = species.get(row.speciesKey);
    // Keep the richest reference match if the same taxon appears in both exact and fallback rows.
    if (!current || matchQuality(row) > matchQuality(current)) species.set(row.speciesKey, row);
  }
  return [...species.values()];
}

function statusIs(row, value) {
  return normalize(row.nationalStatus).replace(/[\s.]/g, '') === value;
}

function countSpecies(species) {
  return {
    total: species.length,
    endemic: species.filter(row => normalize(row.taxonomicStatus) === 'endemic').length,
    exotic: species.filter(row => normalize(row.taxonomicStatus) === 'exotic').length,
    cr: species.filter(row => statusIs(row, 'cr') || statusIs(row, 'cr(pe)')).length,
    en: species.filter(row => statusIs(row, 'en')).length,
    vu: species.filter(row => statusIs(row, 'vu')).length,
    nt: species.filter(row => statusIs(row, 'nt')).length,
    dd: species.filter(row => statusIs(row, 'dd')).length,
  };
}

function sumRows(rows) {
  return SUMMARY_COLUMNS.reduce((result, column) => {
    result[column.key] = rows.reduce((sum, row) => sum + Number(row[column.key] || 0), 0);
    return result;
  }, {});
}

// Formats 1a/2a list each fauna group, then subtotal fauna, flora, and all classified/unclassified species.
function summaryRows(observations, { estateWise = false, year } = {}) {
  const scoped = getScopeRows(observations, { year });
  const estates = estateWise
    ? [...new Set(scoped.map(row => row.estate))].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
    : [null];
  const rows = [];

  for (const estate of estates) {
    const estateRows = estate === null ? scoped : scoped.filter(row => row.estate === estate);
    const unique = getUniqueSpecies(estateRows);
    const byGroup = new Map();
    for (const group of [...TAXA_ORDER, 'unmatched']) {
      byGroup.set(group, countSpecies(unique.filter(row => row.group === group)));
    }

    for (const group of TAXA_ORDER) {
      rows.push({ ...(estateWise ? { estate } : {}), taxa: GROUP_LABELS[group], ...byGroup.get(group) });
    }
    const faunaRows = TAXA_ORDER.filter(group => group !== 'plants').map(group => byGroup.get(group));
    rows.push({ ...(estateWise ? { estate } : {}), taxa: 'Fauna subtotal', ...sumRows(faunaRows), rowKind: 'subtotal' });
    rows.push({ ...(estateWise ? { estate } : {}), taxa: 'Plants', ...byGroup.get('plants') });
    rows.push({ ...(estateWise ? { estate } : {}), taxa: 'Total species', ...countSpecies(unique), rowKind: 'total' });
    // Keep unmatched taxa visible while counting them once in the overall total.
    if (byGroup.get('unmatched').total > 0) {
      rows.splice(rows.length - 1, 0, {
        ...(estateWise ? { estate } : {}),
        taxa: GROUP_LABELS.unmatched,
        ...byGroup.get('unmatched'),
      });
    }
  }

  return rows;
}

// Formats 1b/2b use the compact Fauna, Flora, Unclassified, Total layout for each estate.
function estateSummaryRows(observations, { year } = {}) {
  const scoped = getScopeRows(observations, { year });
  const estates = [...new Set(scoped.map(row => row.estate))]
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
  const rows = [];

  for (const estate of estates) {
    const species = getUniqueSpecies(scoped.filter(row => row.estate === estate));
    const fauna = species.filter(row => row.group !== 'plants' && row.group !== 'unmatched');
    const flora = species.filter(row => row.group === 'plants');
    const unclassified = species.filter(row => row.group === 'unmatched');
    rows.push({ estate, taxa: 'Fauna', ...countSpecies(fauna), rowKind: 'subtotal' });
    rows.push({ estate, taxa: 'Flora', ...countSpecies(flora), rowKind: 'subtotal' });
    rows.push({ estate, taxa: 'Unclassified', ...countSpecies(unclassified), rowKind: 'subtotal' });
    rows.push({ estate, taxa: 'Total', ...countSpecies(species), rowKind: 'total' });
  }

  return rows;
}

function makeSummaryColumns(estateWise) {
  return [
    ...(estateWise ? [{ key: 'estate', label: 'Estate' }] : []),
    { key: 'taxa', label: 'Taxa' },
    ...SUMMARY_COLUMNS,
  ];
}

function makeSummaryModel(observations, { title, description, estateWise = false, year } = {}) {
  return {
    title,
    description,
    columns: makeSummaryColumns(estateWise),
    columnGroups: SUMMARY_COLUMN_GROUPS,
    rows: estateWise ? estateSummaryRows(observations, { year }) : summaryRows(observations, { year }),
    estateWise,
    footnote: estateWise
      ? 'Fauna combines the fauna groups; Flora covers Plants. Unclassified taxa are included in Total. CR includes CR and CR(PE). Species are counted once per estate and report scope.'
      : '¹ CR includes CR and CR(PE), following the supplied table format. Species are counted once per selected scope.',
  };
}

// Formats 3a/3b count each species once using records observed through each selected year.
function cumulativeRows(observations, years, estate) {
  const rows = [];
  const taxaColumns = ['plants', ...TAXA_ORDER.filter(group => group !== 'plants'), 'unmatched'];
  for (const year of years) {
    const species = getUniqueSpecies(getScopeRows(observations, { beforeYear: year, estate }));
    const groups = new Map(taxaColumns.map(group => [group, species.filter(row => row.group === group)]));
    const metrics = [
      { key: 'total', label: 'Cumulative total' },
      { key: 'endemic', label: 'Cumulative endemic' },
      { key: 'threatened', label: 'Cumulative threatened' },
    ];
    for (const metric of metrics) {
      const row = { year, measure: metric.label };
      for (const group of taxaColumns) {
        const records = groups.get(group);
        row[group] = metric.key === 'total'
          ? records.length
          : metric.key === 'endemic'
            ? records.filter(record => normalize(record.taxonomicStatus) === 'endemic').length
            : records.filter(record => ['cr', 'cr(pe)', 'en', 'vu'].includes(normalize(record.nationalStatus).replace(/[\s.]/g, ''))).length;
      }
      row.total = metric.key === 'total'
        ? species.length
        : metric.key === 'endemic'
          ? species.filter(record => normalize(record.taxonomicStatus) === 'endemic').length
          : species.filter(record => ['cr', 'cr(pe)', 'en', 'vu'].includes(normalize(record.nationalStatus).replace(/[\s.]/g, ''))).length;
      rows.push(row);
    }
  }
  return { rows, taxaColumns };
}

function makeCumulativeModel(observations, years, estate) {
  const { rows, taxaColumns } = cumulativeRows(observations, years, estate);
  return {
    title: estate ? `Cumulative species · ${estate}` : 'Cumulative species by survey year',
    description: 'Species observed up to and including each survey year, with endemic and nationally threatened counts.',
    columns: [
      { key: 'year', label: 'Year of survey' },
      { key: 'measure', label: 'Cumulative measure' },
      ...taxaColumns.map(key => ({ key, label: GROUP_LABELS[key] })),
      { key: 'total', label: 'Total' },
    ],
    rows,
    footnote: 'Threatened includes national statuses CR, CR(PE), EN and VU. Each scientific species is counted once in each cumulative scope. Unmatched taxa appear in their own column.',
  };
}

// Formats 4/4b mean first seen in the selected database scope, not newly discovered species.
function newSpeciesForYear(observations, year, estateWise) {
  const eligible = observations.filter(row => row.speciesKey && Number.isInteger(row.surveyYear));
  if (estateWise) {
    const estates = [...new Set(eligible.map(row => row.estate))]
      .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
    const rows = [];
    for (const estate of estates) {
      const estateRows = eligible.filter(row => row.estate === estate);
      const earlierKeys = new Set(estateRows.filter(row => row.surveyYear < year).map(row => row.speciesKey));
      const newlySeen = getUniqueSpecies(estateRows.filter(row => row.surveyYear === year && !earlierKeys.has(row.speciesKey)));
      for (const group of TAXA_ORDER) {
        const groupSpecies = newlySeen.filter(row => row.group === group);
        rows.push({ estate, taxa: GROUP_LABELS[group], ...newCountSpecies(groupSpecies) });
      }
      rows.push({ estate, taxa: 'Total species', ...newCountSpecies(newlySeen), rowKind: 'total' });
      const unmatched = newlySeen.filter(row => row.group === 'unmatched');
      if (unmatched.length) rows.splice(rows.length - 1, 0, { estate, taxa: GROUP_LABELS.unmatched, ...newCountSpecies(unmatched) });
    }
    return rows;
  }

  const earlierKeys = new Set(eligible.filter(row => row.surveyYear < year).map(row => row.speciesKey));
  const newlySeen = getUniqueSpecies(eligible.filter(row => row.surveyYear === year && !earlierKeys.has(row.speciesKey)));
  const rows = TAXA_ORDER.map(group => ({ taxa: GROUP_LABELS[group], ...newCountSpecies(newlySeen.filter(row => row.group === group)) }));
  const unmatched = newlySeen.filter(row => row.group === 'unmatched');
  if (unmatched.length) rows.push({ taxa: GROUP_LABELS.unmatched, ...newCountSpecies(unmatched) });
  rows.push({ taxa: 'Total species', ...newCountSpecies(newlySeen), rowKind: 'total' });
  return rows;
}

function newCountSpecies(species) {
  return {
    total: species.length,
    endemic: species.filter(row => normalize(row.taxonomicStatus) === 'endemic').length,
    threatened: species.filter(row => ['cr', 'cr(pe)', 'en', 'vu'].includes(normalize(row.nationalStatus).replace(/[\s.]/g, ''))).length,
  };
}

function makeNewModel(observations, year, estateWise) {
  const rows = newSpeciesForYear(observations, year, estateWise);
  return {
    title: estateWise ? `First recorded on each estate · ${year}` : `First recorded in Galle · ${year}`,
    description: estateWise
      ? 'Taxa first appearing in the selected year within each estate’s available records.'
      : 'Taxa first appearing in the selected year within the available Galle survey records.',
    columns: [
      ...(estateWise ? [{ key: 'estate', label: 'Estate' }] : []),
      { key: 'taxa', label: 'Taxa' },
      { key: 'total', label: 'New species' },
      { key: 'endemic', label: 'New endemic species' },
      { key: 'threatened', label: 'New threatened species' },
    ],
    rows,
    footnote: '“First recorded” means first appearance in this database scope. The uploaded Galle table begins in 2025, so this does not establish that a species is newly discovered or absent from earlier surveys.',
  };
}

// The source reference table uses several text/boolean spellings for Yes flags.
function isMarked(value) {
  return ['yes', 'y', 'true', '1', 'ias', 'flagship'].includes(normalize(value));
}

function getEstates(observations) {
  return [...new Set(observations.map(row => row.estate).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
}

function getEstateTaxa(observations, estate) {
  return getUniqueSpecies(getScopeRows(observations, { estate }));
}

// Shared estate-by-taxon layout for report format tables 1-6.
function makeTaxonMatrix(observations, { title, description, valueForGroup, denominatorSet, footnote }) {
  const columns = [
    { key: 'estate', label: 'Estate' },
    ...FORMAT_TWO_GROUPS.map(group => ({
      key: group,
      label: denominatorSet
        ? `${FORMAT_TWO_LABELS[group]} (${denominatorSet[group].toLocaleString()})`
        : FORMAT_TWO_LABELS[group],
    })),
  ];
  const rows = getEstates(observations).map(estate => {
    const species = getEstateTaxa(observations, estate);
    const row = { estate };
    for (const group of FORMAT_TWO_GROUPS) {
      row[group] = valueForGroup(species.filter(record => record.group === group), group);
    }
    return row;
  });

  return {
    title,
    description,
    columns,
    rows,
    footnote: `${footnote} Unmatched or unclassified species cannot be assigned to these taxon columns.`,
  };
}

// National denominators come from the supplied report-format reference figures.
function makeCountryPercentageTable(observations, { title, numerator, denominatorSet, formula, threatened = false }) {
  return makeTaxonMatrix(observations, {
    title,
    description: 'Estate species as a percentage of the national total shown in each taxon heading.',
    denominatorSet,
    valueForGroup: (species, group) => {
      const denominator = denominatorSet[group];
      const count = threatened
        // National threatened totals can differ by group, so each group has an explicit included status set.
        ? species.filter(record => THREATENED_STATUSES_BY_GROUP[group].includes(normalize(record.nationalStatus).replace(/[\s.]/g, ''))).length
        : species.filter(numerator).length;
      return denominator ? `${((count / denominator) * 100).toFixed(2)}%` : 'N/A';
    },
    footnote: `${formula} The number in parentheses in each heading is that group’s country denominator. Only taxa assigned to a listed group are included.`,
  });
}

function makeCrCountTable(observations) {
  return makeTaxonMatrix(observations, {
    title: 'Table 4 · CR and CR(PE) species',
    description: 'Count of distinct CR and CR(PE) species recorded for each estate and taxonomic group.',
    valueForGroup: species => species.filter(record => statusIs(record, 'cr') || statusIs(record, 'cr(pe)')).length,
    footnote: 'Each cell counts distinct species with National Conservation Status CR or CR(PE).',
  });
}

function makeDdFlagshipTable(observations, referenceFields = {}) {
  const hasFlagshipData = referenceFields.hasFlagshipData === true;
  return makeTaxonMatrix(observations, {
    title: 'Table 5 · DD and Flagship species',
    description: 'DD and Flagship counts for each estate and taxonomic group.',
    valueForGroup: species => {
      const dd = species.filter(record => statusIs(record, 'dd')).length;
      const flagship = hasFlagshipData
        ? species.filter(record => isMarked(record.flagshipStatus)).length
        : 'N/A';
      return `DD: ${dd} · Flagship: ${flagship}`;
    },
    footnote: hasFlagshipData
      ? 'Cells show distinct DD species and distinct species marked as Flagship in All_Species.'
      : 'Cells show DD counts. Flagship counts are N/A because All_Species has no populated Flagship field.',
  });
}

function makeExoticPercentageTable(observations) {
  return makeTaxonMatrix(observations, {
    title: 'Table 6 · Exotic species (%)',
    description: 'Exotic species as a percentage of native plus endemic species for each estate and taxonomic group.',
    valueForGroup: species => {
      const nativeAndEndemic = species.filter(record => ['native', 'endemic'].includes(normalize(record.taxonomicStatus))).length;
      const exotic = species.filter(record => normalize(record.taxonomicStatus) === 'exotic').length;
      return nativeAndEndemic > 0 ? `${((exotic / nativeAndEndemic) * 100).toFixed(2)}%` : 'N/A';
    },
    footnote: 'Formula: distinct Exotic species ÷ (distinct Native species + distinct Endemic species) × 100. N/A means the denominator is zero.',
  });
}

function makeIasPlantsTable(observations) {
  const rows = getEstates(observations).map(estate => {
    const plants = getEstateTaxa(observations, estate).filter(record => record.group === 'plants');
    return {
      estate,
      ias: plants.filter(record => isMarked(record.invasiveAlienStatus)).length,
    };
  });
  return {
    title: 'Table 7 · Invasive Alien Species · Plants',
    description: 'Count of distinct plant species marked as Invasive Alien Species for each estate.',
    columns: [
      { key: 'estate', label: 'Estate' },
      { key: 'ias', label: 'IAS species (plants)' },
    ],
    rows,
    footnote: 'Counts are limited to plant taxa with Invasive Alien Species marked Yes in All_Species. Unmatched or unclassified species cannot be assigned to Plants.',
  };
}

export function generateBiodiversityTable({ type, observations, years, year, estate, referenceFields }) {
  const selectedYear = Number(year);
  const selectedEstate = estate || undefined;
  switch (type) {
    case 'all-years-overall':
      return makeSummaryModel(observations, {
        title: '1a · Composite table · all years · all estates',
        description: 'Distinct species recorded across every available year and estate.',
      });
    case 'all-years-estate':
      return makeSummaryModel(observations, {
        title: '1b · Estate-wise table · all years',
        description: 'Fauna, flora, and total species counts for each estate across all years.',
        estateWise: true,
      });
    case 'year-overall':
      return makeSummaryModel(observations, {
        title: `2a · ${selectedYear} · all estates`,
        description: `Distinct species recorded in ${selectedYear} across all available estates.`,
        year: selectedYear,
      });
    case 'year-estate':
      return makeSummaryModel(observations, {
        title: `2b · ${selectedYear} · estate-wise`,
        description: `Fauna, flora, and total species counts for each estate in ${selectedYear}.`,
        estateWise: true,
        year: selectedYear,
      });
    case 'cumulative-overall':
      return { ...makeCumulativeModel(observations, years, undefined), title: '3a · Cumulative species · all estates' };
    case 'cumulative-estate':
      return { ...makeCumulativeModel(observations, years, selectedEstate), title: `3b · Cumulative species · ${selectedEstate}` };
    case 'new-overall':
      return { ...makeNewModel(observations, selectedYear, false), title: `4 · New species records · all estates · ${selectedYear}` };
    case 'new-estate':
      return { ...makeNewModel(observations, selectedYear, true), title: `4b · New species records · estate-wise · ${selectedYear}` };
    case 'country-native-share':
      return makeCountryPercentageTable(observations, {
        title: 'Table 1 · Native + endemic species (% of country)',
        numerator: record => ['native', 'endemic'].includes(normalize(record.taxonomicStatus)),
        denominatorSet: COUNTRY_TOTALS.nativeEndemic,
        formula: 'Formula: distinct Native + Endemic species in estate ÷ national Native + Endemic total in the column heading × 100.',
      });
    case 'country-endemic-share':
      return makeCountryPercentageTable(observations, {
        title: 'Table 2 · Endemic species (% of country)',
        numerator: record => normalize(record.taxonomicStatus) === 'endemic',
        denominatorSet: COUNTRY_TOTALS.endemic,
        formula: 'Formula: distinct Endemic species in estate ÷ national Endemic total in the column heading × 100.',
      });
    case 'country-threatened-share':
      return makeCountryPercentageTable(observations, {
        title: 'Table 3 · Threatened species (% of country)',
        denominatorSet: COUNTRY_TOTALS.threatened,
        formula: 'Formula: distinct threatened species ÷ the national total in the column heading × 100. CR + EN + VU are counted for each group; Plants and Birds also include CR(PE), following the column formulas.',
        threatened: true,
      });
    case 'estate-cr-count':
      return makeCrCountTable(observations);
    case 'estate-dd-flagship':
      return makeDdFlagshipTable(observations, referenceFields);
    case 'estate-exotic-share':
      return makeExoticPercentageTable(observations);
    case 'estate-ias-plants':
      return makeIasPlantsTable(observations);
    default:
      return makeSummaryModel(observations, {
        title: '1a · Composite table · all years · all estates',
        description: 'Distinct species recorded across every available year and estate.',
      });
  }
}
