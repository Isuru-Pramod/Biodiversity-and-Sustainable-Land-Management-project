function csvValue(value) {
  let text = value === null || value === undefined ? '' : String(value);

  // Prefix spreadsheet formula starters so downloaded text cannot execute as a CSV formula.
  if (/^[\s]*[=+@]/.test(text) || /^[\s]*-[A-Za-z=+@]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function downloadTableCsv(model) {
  const header = model.columns.map(column => csvValue(column.label)).join(',');
  const body = model.rows.map(row => model.columns.map(column => csvValue(row[column.key])).join(','));
  const blob = new Blob(['\uFEFF', [header, ...body].join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeTitle = model.title.toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  link.href = url;
  link.download = `biodiversity-${safeTitle || 'analysis'}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
