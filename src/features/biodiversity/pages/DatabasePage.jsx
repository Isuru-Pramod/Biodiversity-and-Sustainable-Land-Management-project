import { useEffect, useState } from 'react';
import { AlertCircle, ArrowDownAZ, ArrowUpAZ, Check, Database, Download, Plus, RefreshCw, Save, Search, Trash2, X } from 'lucide-react';
import {
  addBiodiversityDatabaseRow,
  deleteBiodiversityDatabaseRow,
  getBiodiversityDatabaseExport,
  getBiodiversityDatabaseTable,
  getBiodiversityDatabaseTables,
  updateBiodiversityDatabaseRow,
} from '../services/api';
import { downloadExcelWorkbook } from '../utils/downloadExcelWorkbook';
import './DatabasePage.css';

const DEFAULT_TABLE = 'All_Species';
const DATABASE_PAGE_SIZE = 100;

function displayValue(value) {
  if (value === null || value === undefined || value === '') return '—';
  if (value instanceof Date) return value.toLocaleString();
  return String(value);
}

function makeEmptyRow(columns) {
  return Object.fromEntries(columns.filter(column => column.editable).map(column => [column.name, '']));
}

function rowKey(row, index, columns) {
  const keys = columns.filter(column => column.primaryKeyOrder > 0)
    .sort((left, right) => left.primaryKeyOrder - right.primaryKeyOrder);
  return keys.length
    ? keys.map(column => String(row[column.name] ?? '')).join('\u001f')
    : `database-row-${index}`;
}

function validateValues(values, columns, originalRow) {
  const missing = columns.filter(column => {
    if (!column.editable || column.nullable || column.hasDefault) return false;
    const value = values[column.name];
    const changed = !originalRow || String(value ?? '') !== String(originalRow[column.name] ?? '');
    return changed && (value === null || value === undefined || String(value).trim() === '');
  });

  return missing.map(column => column.name);
}

function prepareNewRow(values, columns) {
  return Object.fromEntries(columns.filter(column => {
    if (!column.editable) return false;
    const value = values[column.name];
    // Omit blank columns with SQL defaults so SQL Server can generate their configured values.
    return !(value === '' && column.hasDefault);
  }).map(column => [
    column.name,
    values[column.name] === '' && column.nullable ? null : values[column.name],
  ]));
}

function getChangedFields(draft, originalRow, columns) {
  return Object.fromEntries(columns.filter(column => {
    if (!column.editable) return false;
    return String(draft[column.name] ?? '') !== String(originalRow[column.name] ?? '');
  }).map(column => [
    column.name,
    draft[column.name] === '' && column.nullable ? null : draft[column.name],
  ]));
}

export default function DatabasePage() {
  const [tables, setTables] = useState([]);
  const [tableName, setTableName] = useState(DEFAULT_TABLE);
  const [database, setDatabase] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState({ column: '', direction: 'asc' });
  const [editing, setEditing] = useState(null);
  const [newRow, setNewRow] = useState(null);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [completedQueryKey, setCompletedQueryKey] = useState('');

  useEffect(() => {
    let isCurrent = true;

    getBiodiversityDatabaseTables()
      .then(availableTables => {
        if (!isCurrent) return;
        setTables(availableTables);
        if (!availableTables.length) {
          setError('The database does not contain All_Species or Galle_Biodiversity.');
          setLoading(false);
        }
        setTableName(current => availableTables.some(table => table.name === current)
          ? current
          : availableTables[0]?.name || '');
      })
      .catch(requestError => {
        if (isCurrent) {
          setError(requestError.response?.data?.message || 'Could not connect to the Biodiversity database.');
          setLoading(false);
        }
      });

    return () => { isCurrent = false; };
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => setAppliedSearch(search.trim()), 350);
    return () => window.clearTimeout(timeout);
  }, [search]);

  const databaseQueryKey = JSON.stringify([tableName, page, appliedSearch, sort.column, sort.direction, reloadKey]);
  const hasActiveTable = tables.some(table => table.name === tableName);
  const isTableLoading = loading || (hasActiveTable && completedQueryKey !== databaseQueryKey);

  useEffect(() => {
    if (!tableName || !hasActiveTable) return undefined;

    let isCurrent = true;

    getBiodiversityDatabaseTable(tableName, {
      page,
      pageSize: DATABASE_PAGE_SIZE,
      search: appliedSearch,
      sort: sort.column || undefined,
      direction: sort.direction,
    })
      .then(data => { if (isCurrent) setDatabase(data); })
      .catch(requestError => {
        if (isCurrent) {
          setDatabase(null);
          setError(requestError.response?.data?.message || 'Could not load this database table.');
        }
      })
      .finally(() => {
        if (!isCurrent) return;
        setLoading(false);
        setCompletedQueryKey(databaseQueryKey);
      });

    return () => { isCurrent = false; };
  }, [tables, hasActiveTable, tableName, page, appliedSearch, sort, reloadKey, databaseQueryKey]);

  const columns = database?.columns || [];
  const rows = database?.rows || [];
  const totalRows = database?.totalRows || 0;
  const totalPages = database?.totalPages || 1;
  const firstVisibleRow = totalRows ? (page - 1) * DATABASE_PAGE_SIZE + 1 : 0;
  const lastVisibleRow = totalRows ? Math.min(page * DATABASE_PAGE_SIZE, totalRows) : 0;

  function startAddRow() {
    setEditing(null);
    setNewRow(makeEmptyRow(columns));
    setActionError('');
    setNotice('');
  }

  function updateSearch(value) {
    setSearch(value);
    setPage(1);
    setError('');
    setActionError('');
    setEditing(null);
    setNewRow(null);
  }

  function startEditing(row) {
    setNewRow(null);
    setEditing({ originalRow: row, draft: { ...row } });
    setActionError('');
    setNotice('');
  }

  function updateDraftField(field, value) {
    if (newRow) setNewRow(current => ({ ...current, [field]: value }));
    if (editing) setEditing(current => ({ ...current, draft: { ...current.draft, [field]: value } }));
  }

  async function saveNewRow() {
    const requiredFields = validateValues(newRow, columns);
    if (requiredFields.length) {
      setActionError(`Enter values for required fields: ${requiredFields.join(', ')}`);
      return;
    }

    setSaving(true);
    setActionError('');
    setNotice('');
    try {
      await addBiodiversityDatabaseRow(tableName, prepareNewRow(newRow, columns));
      setNewRow(null);
      setNotice('New row added to the database.');
      setSearch('');
      setAppliedSearch('');
      setPage(Math.max(1, Math.ceil((totalRows + 1) / DATABASE_PAGE_SIZE)));
      setReloadKey(current => current + 1);
    } catch (requestError) {
      setActionError(requestError.response?.data?.message || 'Could not add this row. Check the entered values.');
    } finally {
      setSaving(false);
    }
  }

  async function saveEditedRow() {
    const { originalRow, draft } = editing;
    const requiredFields = validateValues(draft, columns, originalRow);
    if (requiredFields.length) {
      setActionError(`Required fields cannot be blank: ${requiredFields.join(', ')}`);
      return;
    }

    const changes = getChangedFields(draft, originalRow, columns);
    if (!Object.keys(changes).length) {
      setEditing(null);
      return;
    }

    setSaving(true);
    setActionError('');
    setNotice('');
    try {
      await updateBiodiversityDatabaseRow(tableName, originalRow, changes);
      setEditing(null);
      setNotice('Row updated in the database.');
      setReloadKey(current => current + 1);
    } catch (requestError) {
      setActionError(requestError.response?.data?.message || 'Could not save this row. Refresh the table and try again.');
    } finally {
      setSaving(false);
    }
  }

  async function removeRow(row) {
    const confirmed = window.confirm(`Delete this row from ${database.table.tableName}? This change cannot be undone.`);
    if (!confirmed) return;

    setSaving(true);
    setActionError('');
    setNotice('');
    try {
      await deleteBiodiversityDatabaseRow(tableName, row);
      setNotice('Row deleted from the database.');
      if (rows.length === 1 && page === totalPages && page > 1) setPage(current => current - 1);
      else setReloadKey(current => current + 1);
    } catch (requestError) {
      setActionError(requestError.response?.data?.message || 'Could not delete this row. Refresh the table and try again.');
    } finally {
      setSaving(false);
    }
  }

  async function downloadFullTable() {
    setExporting(true);
    setActionError('');
    try {
      const completeTable = await getBiodiversityDatabaseExport(tableName);
      downloadExcelWorkbook(completeTable);
    } catch (requestError) {
      setActionError(requestError.response?.data?.message || 'Could not prepare the full Excel download.');
    } finally {
      setExporting(false);
    }
  }

  function changeSort(columnName) {
    setPage(1);
    setError('');
    setActionError('');
    setEditing(null);
    setNewRow(null);
    setSort(current => ({
      column: columnName,
      direction: current.column === columnName && current.direction === 'asc' ? 'desc' : 'asc',
    }));
  }

  function renderCell(column, row, isDraft = false) {
    const value = row?.[column.name];
    if (isDraft && column.editable) {
      return <input
        className="biodiversity-database-cell-input"
        value={value ?? ''}
        onChange={event => updateDraftField(column.name, event.target.value)}
        aria-label={`${column.name}${column.nullable ? '' : ' (required)'}`}
      />;
    }
    if (isDraft && column.identity) return <span className="biodiversity-database-generated">Auto</span>;
    if (isDraft && (column.computed || column.generated)) return <span className="biodiversity-database-generated">Generated</span>;
    return displayValue(value);
  }

  return <section className="flex flex-col gap-[15px] pb-7" aria-label="Biodiversity database">
    <header className="biodiversity-database-heading">
      <div>
        <span className="biodiversity-database-eyebrow"><Database size={14} /> BIODIVERSITY DATA</span>
        <h1>Database</h1>
        <p>View and maintain the full database tables used by Biodiversity reports and maps.</p>
      </div>
      {database && <div className="biodiversity-database-counts">
        <span><strong>{totalRows.toLocaleString()}</strong> rows</span>
        <span><strong>{columns.length.toLocaleString()}</strong> fields</span>
      </div>}
    </header>

    <section className="biodiversity-database-card">
      <div className="biodiversity-database-toolbar">
        <label className="biodiversity-database-table-picker">
          <span>Database table</span>
          <select
            value={tableName}
            onChange={event => {
              setTableName(event.target.value);
              updateSearch('');
              setAppliedSearch('');
              setPage(1);
              setSort({ column: '', direction: 'asc' });
              setError('');
              setEditing(null);
              setNewRow(null);
              setNotice('');
              setActionError('');
            }}
            disabled={!tables.length || saving || Boolean(editing || newRow)}
          >
            {tables.map(table => <option key={table.name} value={table.name}>{table.label}</option>)}
          </select>
        </label>
          <label className="biodiversity-database-search">
          <span>Search all fields</span>
          <div><Search size={16} /><input value={search} onChange={event => updateSearch(event.target.value)} placeholder="Search this table…" /></div>
        </label>
        <div className="biodiversity-database-actions">
          <button type="button" className="button-secondary" onClick={() => { setError(''); setActionError(''); setReloadKey(current => current + 1); }} disabled={isTableLoading || saving || !tableName || Boolean(editing || newRow)}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button type="button" className="button-secondary" onClick={startAddRow} disabled={isTableLoading || saving || !database}>
            <Plus size={15} /> Add row
          </button>
          <button type="button" className="button-primary" onClick={downloadFullTable} disabled={!database || isTableLoading || !totalRows || exporting || Boolean(editing || newRow)}>
            {exporting ? <RefreshCw size={15} className="database-export-spinner" /> : <Download size={15} />}
            {exporting ? 'Preparing Excel…' : 'Download Excel'}
          </button>
        </div>
      </div>

      {database?.table && <div className="biodiversity-database-table-caption">
        <strong>{database.table.label}</strong><span>{database.table.description}</span>
      </div>}

      {actionError && <div className="biodiversity-database-message error" role="alert"><AlertCircle size={16} /> {actionError}</div>}
      {notice && <div className="biodiversity-database-message success" role="status"><Check size={16} /> {notice}</div>}
      {error && <div className="biodiversity-database-load-error" role="alert"><AlertCircle size={18} /><span>{error}</span></div>}

      {isTableLoading ? <div className="biodiversity-database-empty"><span className="size-[18px] animate-spin rounded-full border-2 border-[#d9e8dc] border-t-[#398152]" /> Loading complete table…</div>
        : database && <>
          <div className="biodiversity-database-grid-scroll" role="region" aria-label={`${database.table.tableName} full database table`} tabIndex="0">
            <table className="biodiversity-database-grid">
              <thead><tr>
                {columns.map(column => <th key={column.name} title={`${column.dataType}${column.nullable ? '' : ' · required'}`}>
                  <button type="button" className="biodiversity-database-sort" onClick={() => changeSort(column.name)}>
                    <span>{column.name}{!column.nullable && !column.hasDefault && !column.identity && !column.computed && !column.generated && <span className="required-mark"> *</span>}</span>
                    {sort.column === column.name
                      ? sort.direction === 'asc' ? <ArrowUpAZ size={13} /> : <ArrowDownAZ size={13} />
                      : <span className="database-sort-placeholder">↕</span>}
                  </button>
                </th>)}
                <th className="biodiversity-database-actions-heading">Row actions</th>
              </tr></thead>
              <tbody>
                {newRow && <tr className="biodiversity-database-edit-row">
                  {columns.map(column => <td key={column.name}>{renderCell(column, newRow, true)}</td>)}
                  <td className="biodiversity-database-row-actions">
                    <button type="button" className="database-row-save" onClick={saveNewRow} disabled={saving}><Save size={14} /> Add</button>
                    <button type="button" className="database-row-cancel" onClick={() => setNewRow(null)} disabled={saving}><X size={14} /> Cancel</button>
                  </td>
                </tr>}
                {rows.map((row, index) => {
                  const isEditing = editing?.originalRow === row;
                  const visibleRow = isEditing ? editing.draft : row;
                  return <tr key={rowKey(row, index, columns)} className={isEditing ? 'biodiversity-database-edit-row' : ''}>
                    {columns.map(column => <td key={column.name} title={displayValue(visibleRow[column.name])}>
                      {renderCell(column, visibleRow, isEditing)}
                    </td>)}
                    <td className="biodiversity-database-row-actions">
                      {isEditing ? <>
                        <button type="button" className="database-row-save" onClick={saveEditedRow} disabled={saving}><Save size={14} /> Save</button>
                        <button type="button" className="database-row-cancel" onClick={() => setEditing(null)} disabled={saving}><X size={14} /> Cancel</button>
                      </> : <>
                        <button type="button" className="database-row-edit" onClick={() => startEditing(row)} disabled={saving}><Database size={13} /> Edit</button>
                        <button type="button" className="database-row-delete" onClick={() => removeRow(row)} disabled={saving}><Trash2 size={13} /> Delete</button>
                      </>}
                    </td>
                  </tr>;
                })}
                {!newRow && rows.length === 0 && <tr><td className="biodiversity-database-no-results" colSpan={columns.length + 1}>
                  {appliedSearch ? 'No rows match your search.' : 'This database table has no rows yet.'}
                </td></tr>}
              </tbody>
            </table>
          </div>
          <footer className="biodiversity-database-footer">
            <span>Rows {firstVisibleRow.toLocaleString()}–{lastVisibleRow.toLocaleString()} of {totalRows.toLocaleString()}</span>
            <div className="biodiversity-database-pagination">
              <button type="button" onClick={() => setPage(current => Math.max(1, current - 1))} disabled={page <= 1 || isTableLoading || Boolean(editing || newRow)}>Previous</button>
              <span>Page {page.toLocaleString()} of {totalPages.toLocaleString()}</span>
              <button type="button" onClick={() => setPage(current => Math.min(totalPages, current + 1))} disabled={page >= totalPages || isTableLoading || Boolean(editing || newRow)}>Next</button>
            </div>
            <span>100 rows per page · search covers every field · download includes the full table.</span>
          </footer>
        </>}
    </section>
  </section>;
}
