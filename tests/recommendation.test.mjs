import assert from 'node:assert/strict';
import test from 'node:test';

import { bestMeasurement } from '../src/utils/recommendation.ts';

const measurement = (id, values = {}) => ({
  id,
  method: 'adaptive-body-v2',
  quality: 'Moderate',
  download_speed: 30,
  latency: 150,
  timestamp: '2026-12-19T18:00:00.000Z',
  ...values,
});

test('recommendation checks quality before throughput, latency, then recency', () => {
  const low = measurement(1, { quality: 'Poor', download_speed: 70, latency: 300 });
  const moderate = measurement(2, { download_speed: 60 });
  const good = measurement(3, { quality: 'Good', download_speed: 20, latency: 100 });
  assert.equal(bestMeasurement([low, moderate, good]), good);

  const slower = measurement(4, { download_speed: 29, latency: 110 });
  const higherLatency = measurement(5, { latency: 170, timestamp: '2026-12-19T19:00:00.000Z' });
  const older = measurement(6, { timestamp: '2026-12-19T17:00:00.000Z' });
  const newer = measurement(7);
  assert.equal(bestMeasurement([slower, higherLatency, older, newer]), newer);
});

test('recommendation uses revised results when available and falls back to clearly marked legacy records', () => {
  const legacy = measurement(1, { method: 'legacy-1mib-v1', quality: 'Good', download_speed: 80, latency: 60 });
  const revised = measurement(2, { quality: 'Poor', latency: 300 });
  assert.equal(bestMeasurement([legacy, revised]), revised);
  assert.equal(bestMeasurement([legacy]), legacy);
  assert.equal(bestMeasurement([]), undefined);
});
