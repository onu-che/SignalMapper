// Fixed statements only. All user-supplied values are bound separately.
export const SCHEMA = `
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS measurements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    location_name TEXT,
    latitude REAL NOT NULL CHECK(latitude BETWEEN -90 AND 90),
    longitude REAL NOT NULL CHECK(longitude BETWEEN -180 AND 180),
    accuracy REAL CHECK(accuracy IS NULL OR accuracy >= 0),
    network_type TEXT NOT NULL,
    download_speed REAL NOT NULL CHECK(download_speed >= 0),
    latency REAL NOT NULL CHECK(latency >= 0),
    quality TEXT NOT NULL CHECK(quality IN ('Good', 'Moderate', 'Poor')),
    timestamp TEXT NOT NULL,
    method TEXT NOT NULL DEFAULT 'legacy-1mib-v1',
    test_server TEXT NOT NULL DEFAULT 'OVHcloud Roubaix (legacy)',
    payload_bytes INTEGER,
    sample_bytes INTEGER,
    sample_duration_ms REAL
  );
`;
export const INSERT_MEASUREMENT = `INSERT INTO measurements
  (location_name, latitude, longitude, accuracy, network_type, download_speed, latency, quality, timestamp,
   method, test_server, payload_bytes, sample_bytes, sample_duration_ms)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
export const SELECT_MEASUREMENTS = 'SELECT * FROM measurements ORDER BY timestamp DESC, id DESC';
export const DELETE_MEASUREMENT = 'DELETE FROM measurements WHERE id = ?';
export const CLEAR_MEASUREMENTS = 'DELETE FROM measurements';

// Additive migration: old rows keep their original metrics and are explicitly marked legacy.
const additions = [
  ['method', "TEXT NOT NULL DEFAULT 'legacy-1mib-v1'"],
  ['test_server', "TEXT NOT NULL DEFAULT 'OVHcloud Roubaix (legacy)'"],
  ['payload_bytes', 'INTEGER'], ['sample_bytes', 'INTEGER'], ['sample_duration_ms', 'REAL'],
] as const;

export async function migrateMeasurementColumns(db: {
  getAllAsync<T>(query: string): Promise<T[]>;
  execAsync(query: string): Promise<void>;
}) {
  const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(measurements)');
  for (const [name, definition] of additions) {
    if (!columns.some((column) => column.name === name)) {
      await db.execAsync(`ALTER TABLE measurements ADD COLUMN ${name} ${definition}`);
    }
  }
}
