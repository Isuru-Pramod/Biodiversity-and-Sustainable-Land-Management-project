function TableHeaders({ columns, columnGroups }) {
  if (!columnGroups) {
    return <tr>{columns.map(column => <th key={column.key} scope="col">{column.label}</th>)}</tr>;
  }

  const leadingCount = columns.findIndex(column => column.key === 'total');
  const leading = columns.slice(0, leadingCount);
  const grouped = columnGroups.flatMap(group => {
    const included = group.keys.map(key => columns.find(column => column.key === key)).filter(Boolean);
    if (!included.length) return [];
    return [{ label: group.label, columns: included }];
  });

  return <>
    <tr>
      {leading.map(column => <th key={column.key} scope="col" rowSpan={2}>{column.label}</th>)}
      {grouped.map(group => <th key={group.label || 'species-metrics'} scope="colgroup" colSpan={group.columns.length}>{group.label || 'Species summary'}</th>)}
    </tr>
    <tr>
      {grouped.flatMap(group => group.columns.map(column => <th key={column.key} scope="col">{column.label}</th>))}
    </tr>
  </>;
}

export default function AnalysisTable({ model }) {
  const hasEstate = model.columns.some(column => column.key === 'estate');
  const estateRowSpans = new Map();

  if (hasEstate) {
    let start = 0;
    while (start < model.rows.length) {
      let end = start + 1;
      while (end < model.rows.length && model.rows[end].estate === model.rows[start].estate) end += 1;
      estateRowSpans.set(start, end - start);
      start = end;
    }
  }

  return <div className="biodiversity-table-scroll ">
    <table className={`biodiversity-analysis-table ${model.estateWise ? 'estate-summary-table' : ''}`}>
      <thead><TableHeaders columns={model.columns} columnGroups={model.columnGroups} /></thead>
      <tbody>
        {model.rows.map((row, rowIndex) => {
          const previous = model.rows[rowIndex - 1];
          const estateStarts = hasEstate && row.estate !== previous?.estate;
          const taxaLabel = String(row.taxa || '').trim().toLocaleLowerCase();
          const isTotalRow = row.rowKind === 'total' || taxaLabel === 'total' || taxaLabel === 'total species';
          const rowClass = isTotalRow ? 'total' : row.rowKind || '';
          const highlightTotal = isTotalRow && !model.estateWise ? 'highlighted-total-row' : '';

          return <tr
            key={`${row.estate || ''}-${row.taxa || row.measure || row.year}-${rowIndex}`}
            className={`${rowClass} ${highlightTotal} ${estateStarts ? 'estate-start' : ''}`}
          >
            {model.columns.map(column => {
              const value = row[column.key];
              if (column.key === 'estate') {
                if (!estateStarts) return null;
                // Repeated estate values are represented by one vertically merged cell.
                return <td key={column.key} rowSpan={estateRowSpans.get(rowIndex)} className="estate-name-cell">{value}</td>;
              }
              return <td key={column.key} className={column.key === 'total' ? 'numeric-cell emphasis-cell' : column.key === 'taxa' || column.key === 'measure' ? 'taxa-cell' : 'numeric-cell'}>
                {value === null || value === undefined ? '—' : value}
              </td>;
            })}
          </tr>;
        })}
        {model.rows.length === 0 && <tr><td className="analysis-no-results" colSpan={model.columns.length}>No species records match these filters.</td></tr>}
      </tbody>
    </table>
  </div>;
}
