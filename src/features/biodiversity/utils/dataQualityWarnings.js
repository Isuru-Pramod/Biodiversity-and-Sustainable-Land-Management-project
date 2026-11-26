export function getBiodiversityWarnings(source) {
  if (!source) return [];

  // Keep these checks beside the messages so each data-quality rule is easy to review and update.
  return [
    ...(source.matchCounts.unmatched > 0 ? [{
      key: 'unmatched',
      title: 'Some species names are not in the reference table',
      message: `${source.matchCounts.unmatched.toLocaleString()} observation rows could not be matched to a unique entry in All_Species. Named taxa remain in the report as “Unmatched / unclassified” and have no reference conservation status.`,
    }] : []),
    ...(source.missingTaxonCount > 0 ? [{
      key: 'missing-taxon',
      title: 'Some rows do not identify a species',
      message: `${source.missingTaxonCount.toLocaleString()} rows are missing Genus or Species, so they cannot be included in distinct-species totals.`,
    }] : []),
    ...(source.matchCounts.speciesFallback > 0 ? [{
      key: 'partial-match',
      title: 'Some names matched without subspecies',
      message: `${source.matchCounts.speciesFallback.toLocaleString()} observations were matched using Genus and Species because an exact subspecies match was unavailable.`,
    }] : []),
    ...(source.missingSurveyYearCount > 0 ? [{
      key: 'missing-year',
      title: 'Some records have no survey year',
      message: `${source.missingSurveyYearCount.toLocaleString()} rows have no readable survey year. They are included in all-years reports, but not in selected-year, cumulative, or first-recorded reports.`,
    }] : []),
  ];
}
