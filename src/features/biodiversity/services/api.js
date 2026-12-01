import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 120000,
});

const BIODIVERSITY_MAP_CACHE_TTL_MS = 60_000;
let biodiversityMapCache = null;
let biodiversityMapCachedAt = 0;
let biodiversityMapRequest = null;
let biodiversityMapCacheVersion = 0;

// Drop cached map data after database writes or when the user explicitly refreshes the map.
export function invalidateBiodiversityMapDataCache() {
  biodiversityMapCache = null;
  biodiversityMapCachedAt = 0;
  biodiversityMapRequest = null;
  biodiversityMapCacheVersion += 1;
}

export async function getBiodiversitySourceData() {
  const response = await API.get('/biodiversity/source-data');
  return response.data.data;
}

export async function getBiodiversityMapData({ forceRefresh = false } = {}) {
  if (forceRefresh) {
    invalidateBiodiversityMapDataCache();
  } else {
    if (biodiversityMapRequest) return biodiversityMapRequest;

    const cacheIsFresh = Date.now() - biodiversityMapCachedAt < BIODIVERSITY_MAP_CACHE_TTL_MS;
    if (biodiversityMapCache && cacheIsFresh) return biodiversityMapCache;
  }

  const requestVersion = biodiversityMapCacheVersion;
  const request = API.get('/biodiversity/map-data', { params: forceRefresh ? { refresh: 1 } : undefined })
    .then(response => {
      const data = response.data.data;
      if (requestVersion === biodiversityMapCacheVersion) {
        biodiversityMapCache = data;
        biodiversityMapCachedAt = Date.now();
      }
      return data;
    })
    .finally(() => {
      if (biodiversityMapRequest === request) biodiversityMapRequest = null;
    });
  biodiversityMapRequest = request;
  return request;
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
  invalidateBiodiversityMapDataCache();
  return response.data.data.row;
}

export async function updateBiodiversityDatabaseRow(tableName, originalRow, changes) {
  const response = await API.patch(`/biodiversity/database/${encodeURIComponent(tableName)}`, { originalRow, changes });
  invalidateBiodiversityMapDataCache();
  return response.data;
}

export async function deleteBiodiversityDatabaseRow(tableName, originalRow) {
  const response = await API.delete(`/biodiversity/database/${encodeURIComponent(tableName)}`, { data: { originalRow } });
  invalidateBiodiversityMapDataCache();
  return response.data;
}
