import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, RefreshCw, TriangleAlert } from 'lucide-react';
import AnalysisTable from '../components/AnalysisTable';
import './TablesAnalysisPage.css';
import { getBiodiversitySourceData } from '../services/api';
import { getBiodiversityWarnings } from '../utils/dataQualityWarnings';
import { downloadTableCsv } from '../utils/downloadTableCsv';
import { BIODIVERSITY_TABLE_TYPES, generateBiodiversityTable } from '../utils/tableGenerators';

const YEAR_FILTERED_TABLE_TYPES = ['year-overall', 'year-estate', 'new-overall', 'new-estate'];

function ErrorNotice({ message, onRetry }) {
  return <div className="biodiversity-analysis-error" role="alert">
    <AlertCircle size={19} />
    <div><strong>Could not load biodiversity data</strong><p>{message}</p></div>
    <button type="button" className="button-secondary" onClick={onRetry}><RefreshCw size={14} /> Try again</button>
  </div>;
}

export default function TablesAnalysisPage() {
  const [source, setSource] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tableType, setTableType] = useState(BIODIVERSITY_TABLE_TYPES[0].id);
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedEstate, setSelectedEstate] = useState('');
  const [warningsOpen, setWarningsOpen] = useState(false);

  const applySourceData = useCallback(data => {
    setSource(data);
    setSelectedYear(previous => {
      if (data.years.includes(Number(previous))) return previous;
      const preferredYear = data.years.includes(2025) ? 2025 : data.years.at(-1);
      return preferredYear ? String(preferredYear) : '';
    });
    setSelectedEstate(previous => data.estates.includes(previous) ? previous : data.estates[0] || '');
  }, []);

  const loadSource = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      applySourceData(await getBiodiversitySourceData());
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'The biodiversity API is not responding. Start the backend and confirm the SQL tables are available.');
    } finally {
      setLoading(false);
    }
  }, [applySourceData]);

  useEffect(() => {
    let isCurrent = true;
    getBiodiversitySourceData()
      .then(data => { if (isCurrent) applySourceData(data); })
      .catch(requestError => {
        if (isCurrent) setError(requestError.response?.data?.message || 'The biodiversity API is not responding. Start the backend and confirm the SQL tables are available.');
      })
      .finally(() => { if (isCurrent) setLoading(false); });

    return () => { isCurrent = false; };
  }, [applySourceData]);

  const selectedTypeNeedsYear = YEAR_FILTERED_TABLE_TYPES.includes(tableType);
  const selectedTypeNeedsEstate = tableType === 'cumulative-estate';
  const model = useMemo(() => source ? generateBiodiversityTable({
    type: tableType,
    observations: source.observations,
    years: source.years,
    year: selectedYear,
    estate: selectedEstate,
    referenceFields: source.referenceFields,
  }) : null, [source, tableType, selectedYear, selectedEstate]);

  const uniqueSpeciesCount = source
    ? new Set(source.observations.map(row => row.speciesKey).filter(Boolean)).size
    : 0;
  const warnings = getBiodiversityWarnings(source);

  return <section className="flex flex-col gap-4 pb-[30px]" aria-label="Biodiversity tables and analysis">
      {loading && <div className="biodiversity-analysis-loading"><span className="size-[18px] animate-spin rounded-full border-2 border-[#d9e8dc] border-t-[#398152]" /> Loading source tables…</div>}
      {!loading && error && <ErrorNotice message={error} onRetry={loadSource} />}

      {!loading && source && <>
        <div className="biodiversity-analysis-stats">
          <div><span>Distinct species</span><strong>{uniqueSpeciesCount.toLocaleString()}</strong></div>
          <div><span>Survey years</span><strong>{source.years.length}</strong></div>
        </div>

        <div className="biodiversity-analysis-controls">
          <label className="biodiversity-analysis-select table-type-select">
            <span>Report format</span>
            <select value={tableType} onChange={event => setTableType(event.target.value)}>
              {BIODIVERSITY_TABLE_TYPES.filter(option => !option.group).map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
              <optgroup label="Additional tables · format 2">
                {BIODIVERSITY_TABLE_TYPES.filter(option => option.group === 'format-2').map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
              </optgroup>
            </select>
          </label>
          {selectedTypeNeedsYear && <label className="biodiversity-analysis-select">
            <span>Survey year</span>
            <select value={selectedYear} onChange={event => setSelectedYear(event.target.value)}>
              {source.years.map(year => <option key={year} value={year}>{year}</option>)}
            </select>
          </label>}
          {selectedTypeNeedsEstate && <label className="biodiversity-analysis-select">
            <span>Estate</span>
            <select value={selectedEstate} onChange={event => setSelectedEstate(event.target.value)}>
              {source.estates.map(estate => <option key={estate} value={estate}>{estate}</option>)}
            </select>
          </label>}
          <button
            type="button"
            className={`biodiversity-warning-toggle ${warnings.length ? 'has-warnings' : 'no-warnings'}`}
            onClick={() => setWarningsOpen(open => !open)}
            aria-expanded={warningsOpen}
            aria-controls="biodiversity-warning-details"
          >
            {warnings.length ? <TriangleAlert size={16} /> : <CheckCircle2 size={16} />}
            <span>{warnings.length ? 'Data warnings' : 'No data warnings'}</span>
            {warnings.length > 0 && <span className="biodiversity-warning-count">{warnings.length}</span>}
          </button>
          <button type="button" className="button-secondary analysis-refresh-button" onClick={loadSource} disabled={loading}>
            <RefreshCw size={14} /> Refresh data
          </button>
        </div>

        {warningsOpen && <div id="biodiversity-warning-details" className={`biodiversity-warning-details ${warnings.length ? '' : 'all-clear'}`} role="region" aria-label="Data quality messages">
          {warnings.length ? warnings.map(warning => <div className="biodiversity-warning-item" key={warning.key}>
            <AlertCircle size={17} />
            <div><strong>{warning.title}</strong><p>{warning.message}</p></div>
          </div>) : <div className="biodiversity-warning-item">
            <CheckCircle2 size={17} />
            <div><strong>Everything looks good</strong><p>No data-quality warnings were found in the loaded source tables.</p></div>
          </div>}
        </div>}

        {model && <section className="biodiversity-generated-table-card" aria-live="polite">
          <div className="biodiversity-generated-table-heading">
            <div><span className="analysis-card-eyebrow">GENERATED TABLE</span><h2>{model.title}</h2><p>{model.description}</p></div>
            <button type="button" className="button-primary analysis-download-button" onClick={() => downloadTableCsv(model)} disabled={!model.rows.length}>
              <Download size={15} /> Download CSV
            </button>
          </div>
          <AnalysisTable model={model} />
          <div className='h-[10px]'></div>
        </section>}

      </>}
  </section>;
}
