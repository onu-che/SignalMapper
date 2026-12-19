import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

import { classifyQuality } from '../src/utils/quality.ts';
import { SCHEMA, INSERT_MEASUREMENT, SELECT_MEASUREMENTS, DELETE_MEASUREMENT, CLEAR_MEASUREMENTS, migrateMeasurementColumns } from '../src/services/measurement-sql.ts';

const metadata = ['adaptive-body-v2', 'OVHcloud London', 11_534_336, 10_485_760, 1000];

test('quality matches the specification using unrounded values and both metrics', () => {
  for (const [speed, latency, quality] of [
    [20, 100, 'Good'], [5, 250, 'Moderate'], [4.9, 50, 'Poor'], [30, 300, 'Poor'],
    [19.9999, 100, 'Moderate'], [20, 100.0001, 'Moderate'],
    [4.9999, 100, 'Poor'], [20, 250.0001, 'Poor'], [0, 0, 'Poor'],
  ]) assert.equal(classifyQuality(speed, latency), quality);
});

test('invalid metrics are errors, never invented Poor results', () => {
  for (const invalid of [-1, NaN, Infinity, -Infinity]) {
    assert.throws(() => classifyQuality(invalid, 50));
    assert.throws(() => classifyQuality(30, invalid));
  }
});

test('actual SQLite statements persist across reopen, bind labels safely, order newest first and delete only the chosen record', () => {
  const directory = mkdtempSync(join(tmpdir(), 'signalmapper-test-'));
  const filename = join(directory, 'history.db');
  let db;
  try {
    db = new DatabaseSync(filename);
    db.exec(SCHEMA);
    // Re-initialization must never wipe existing records.
    const label = "Library'); DROP TABLE measurements; --";
    const first = db.prepare(INSERT_MEASUREMENT).run(label, 9.5, 6.4, 15, 'WIFI', 20, 100, 'Good', '2026-12-19T17:00:00.000Z', ...metadata);
    const second = db.prepare(INSERT_MEASUREMENT).run(null, 9.6, 6.5, null, 'CELLULAR', 7, 200, 'Moderate', '2026-12-19T18:00:00.000Z', ...metadata);
    db.close();
    db = new DatabaseSync(filename);
    db.exec(SCHEMA);
    const records = db.prepare(SELECT_MEASUREMENTS).all();
    assert.equal(records.length, 2);
    assert.equal(records[0].id, Number(second.lastInsertRowid));
    assert.equal(records[0].location_name, null);
    assert.equal(records[0].accuracy, null);
    assert.equal(records[1].location_name, label);
    assert.equal(records[1].download_speed, 20);
    assert.equal(records[1].quality, 'Good');
    assert.equal(records[1].method, 'adaptive-body-v2');
    assert.equal(records[1].payload_bytes, 11_534_336);
    db.prepare(DELETE_MEASUREMENT).run(Number(first.lastInsertRowid));
    assert.equal(db.prepare(SELECT_MEASUREMENTS).all().length, 1);
    db.close();
    db = new DatabaseSync(filename);
    assert.equal(db.prepare(SELECT_MEASUREMENTS).all()[0].id, Number(second.lastInsertRowid));
    db.prepare(CLEAR_MEASUREMENTS).run();
    db.close();
    db = new DatabaseSync(filename);
    assert.equal(db.prepare(SELECT_MEASUREMENTS).all().length, 0);
  } finally {
    db?.close();
    for (const name of ['history.db', 'history.db-wal', 'history.db-shm']) {
      const target = join(directory, name);
      if (existsSync(target)) unlinkSync(target);
    }
    rmdirSync(directory);
  }
});

test('SQLite constraints reject records without coordinates or with invalid metrics/quality', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(SCHEMA);
    const insert = db.prepare(INSERT_MEASUREMENT);
    for (const values of [
      [null, null, 6, 10, 'WIFI', 20, 100, 'Good', '2026-12-19T17:00:00.000Z'],
      [null, 91, 6, 10, 'WIFI', 20, 100, 'Good', '2026-12-19T17:00:00.000Z'],
      [null, 9, 6, 10, 'WIFI', -1, 100, 'Good', '2026-12-19T17:00:00.000Z'],
      [null, 9, 6, 10, 'WIFI', 20, 100, 'Error', '2026-12-19T17:00:00.000Z'],
    ]) assert.throws(() => insert.run(...values, ...metadata));
    assert.equal(db.prepare(SELECT_MEASUREMENTS).all().length, 0);
  } finally { db.close(); }
});

test('additive migration preserves old metrics and labels legacy records; it is safe to run twice', async () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(`CREATE TABLE measurements (
      id INTEGER PRIMARY KEY, location_name TEXT, latitude REAL, longitude REAL, accuracy REAL,
      network_type TEXT, download_speed REAL, latency REAL, quality TEXT, timestamp TEXT
    ); INSERT INTO measurements VALUES (7, 'Old scan', 9, 6, 15, 'WIFI', 6.67, 617, 'Poor', '2026-12-19T18:00:00.000Z');`);
    const adapter = {
      async getAllAsync(sql) { return db.prepare(sql).all(); },
      async execAsync(sql) { db.exec(sql); },
    };
    await migrateMeasurementColumns(adapter);
    await migrateMeasurementColumns(adapter);
    const old = db.prepare(SELECT_MEASUREMENTS).get();
    assert.equal(old.id, 7);
    assert.equal(old.download_speed, 6.67);
    assert.equal(old.latency, 617);
    assert.equal(old.quality, 'Poor');
    assert.equal(old.method, 'legacy-1mib-v1');
    assert.equal(old.payload_bytes, null);
    db.prepare(INSERT_MEASUREMENT).run('New scan', 9, 6, 15, 'WIFI', 50, 90, 'Good', '2026-12-19T19:00:00.000Z', ...metadata);
    assert.equal(db.prepare(SELECT_MEASUREMENTS).all().length, 2);
  } finally { db.close(); }
});
