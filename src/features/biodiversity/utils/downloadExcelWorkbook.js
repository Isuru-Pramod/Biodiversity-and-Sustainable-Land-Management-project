function escapeXml(value) {
  let sanitized = '';
  for (const character of String(value)) {
    const code = character.codePointAt(0);
    const isDisallowedControl = code <= 0x08 || code === 0x0b || code === 0x0c || (code >= 0x0e && code <= 0x1f);
    if (!isDisallowedControl) sanitized += character;
  }

  return sanitized
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function makeCell(value) {
  if (value === null || value === undefined) return '<Cell><Data ss:Type="String"></Data></Cell>';
  if (typeof value === 'number' && Number.isFinite(value)) {
    return `<Cell><Data ss:Type="Number">${value}</Data></Cell>`;
  }
  if (typeof value === 'boolean') {
    return `<Cell><Data ss:Type="Boolean">${value ? 1 : 0}</Data></Cell>`;
  }
  // Keep text as text so taxon codes and leading zeroes survive a round trip through Excel.
  return `<Cell><Data ss:Type="String">${escapeXml(value instanceof Date ? value.toISOString() : value)}</Data></Cell>`;
}

export function downloadExcelWorkbook({ table, columns, rows }) {
  const headerRow = `<Row>${columns.map(column => makeCell(column.name)).join('')}</Row>`;
  const dataRows = rows.map(row => `<Row>${columns.map(column => makeCell(row[column.name])).join('')}</Row>`).join('');
  const workbook = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="${escapeXml(table.tableName.slice(0, 31))}">
    <Table>${headerRow}${dataRows}</Table>
  </Worksheet>
</Workbook>`;

  const blob = new Blob([workbook], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${table.tableName}_${new Date().toISOString().slice(0, 10)}.xls`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
