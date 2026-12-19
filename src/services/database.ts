import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { CLEAR_MEASUREMENTS, DELETE_MEASUREMENT, INSERT_MEASUREMENT, migrateMeasurementColumns, SCHEMA, SELECT_MEASUREMENTS } from '@/services/measurement-sql';
import { SCAN } from '@/constants/scan';
import type { ScanResult } from '@/services/network-test';
import type { Measurement } from '@/types/measurement';
import { classifyQuality } from '@/utils/quality';

let opening: Promise<SQLiteDatabase> | null = null;

function database() {
  if (!opening) {
    opening = (async () => {
      const db = await openDatabaseAsync('signalmapper.db');
      try {
        await db.execAsync(SCHEMA);
        await migrateMeasurementColumns(db);
        return db;
      } catch (error) {
        await db.closeAsync().catch(() => {});
        throw error;
      }
    })().catch((error) => {
      opening = null;
      throw error;
    });
  }
  return opening;
}

export async function loadMeasurements() {
  const db = await database();
  return db.getAllAsync<Measurement>(SELECT_MEASUREMENTS);
}

export async function saveMeasurement(result: ScanResult, locationName: string) {
  const quality = classifyQuality(result.downloadMbps, result.latencyMs);
  if (!Number.isFinite(result.latitude) || Math.abs(result.latitude) > 90
    || !Number.isFinite(result.longitude) || Math.abs(result.longitude) > 180
    || (result.accuracy !== null && (!Number.isFinite(result.accuracy) || result.accuracy < 0))
    || !result.networkType || !Number.isFinite(Date.parse(result.timestamp))
    || result.method !== SCAN.method || !result.server
    || !Number.isSafeInteger(result.receivedBytes) || result.receivedBytes <= 0
    || !Number.isSafeInteger(result.reservedBytes) || result.reservedBytes <= 0
    || result.receivedBytes > result.reservedBytes || result.reservedBytes > SCAN.payloadBudget
    || !Number.isSafeInteger(result.measuredBytes) || result.measuredBytes <= 0
    || result.measuredBytes > result.receivedBytes || !Number.isFinite(result.durationMs)
    || result.durationMs < SCAN.minimumSampleMs) {
    throw new Error('Cannot save an invalid measurement.');
  }
  const record = {
    location_name: locationName.trim().slice(0, 80) || null,
    latitude: result.latitude, longitude: result.longitude, accuracy: result.accuracy,
    network_type: result.networkType, download_speed: result.downloadMbps,
    latency: result.latencyMs, quality, timestamp: new Date(result.timestamp).toISOString(),
    method: result.method, test_server: result.server, payload_bytes: result.receivedBytes,
    sample_bytes: result.measuredBytes, sample_duration_ms: result.durationMs,
  };
  const db = await database();
  // One atomic INSERT. Do not perform a fallible read after commit and mistake it for a failed save.
  const inserted = await db.runAsync(INSERT_MEASUREMENT,
    record.location_name, record.latitude, record.longitude, record.accuracy,
    record.network_type, record.download_speed, record.latency, record.quality, record.timestamp,
    record.method, record.test_server, record.payload_bytes, record.sample_bytes, record.sample_duration_ms);
  return { ...record, id: inserted.lastInsertRowId };
}

export async function deleteMeasurement(id: number) {
  const db = await database();
  await db.runAsync(DELETE_MEASUREMENT, id);
}

export async function clearMeasurements() {
  const db = await database();
  await db.runAsync(CLEAR_MEASUREMENTS);
}
