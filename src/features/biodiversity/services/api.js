import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 120000,
});

export async function getBiodiversitySourceData() {
  const response = await API.get('/biodiversity/source-data');
  return response.data.data;
}

export async function getBiodiversityMapData() {
  const response = await API.get('/biodiversity/map-data');
  return response.data.data;
}

export async function getBiodiversityDatabaseTables() {
  const response = await API.get('/biodiversity/database/tables');
  return response.data.data.tables;
}

export async function getBiodiversityDatabaseTable(tableName, params = {}) {
  const response = await API.get(`/biodiversity/database/${encodeURIComponent(tableName)}`, { params });
  return response.data.data;
}

export async function getBiodiversityDatabaseExport(tableName) {
  const response = await API.get(`/biodiversity/database/${encodeURIComponent(tableName)}/export`);
  return response.data.data;
}

export async function addBiodiversityDatabaseRow(tableName, values) {
  const response = await API.post(`/biodiversity/database/${encodeURIComponent(tableName)}`, { values });
  return response.data.data.row;
}

export async function updateBiodiversityDatabaseRow(tableName, originalRow, changes) {
  const response = await API.patch(`/biodiversity/database/${encodeURIComponent(tableName)}`, { originalRow, changes });
  return response.data;
}

export async function deleteBiodiversityDatabaseRow(tableName, originalRow) {
  const response = await API.delete(`/biodiversity/database/${encodeURIComponent(tableName)}`, { data: { originalRow } });
  return response.data;
}
