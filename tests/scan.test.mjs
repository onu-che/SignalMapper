import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateMbps, isOffline, validateResponse } from '../src/utils/measurement.ts';
import { withDeadline } from '../src/utils/scan-control.ts';

const size = 1_048_576;
const headers = (overrides = {}) => new Headers({
  'cache-control': 'no-store', 'content-length': String(size), ...overrides,
});

test('download uses actual byte count and decimal Mbps', () => {
  assert.equal(calculateMbps(size, size, 1000), 8.388608);
});

test('incomplete or oversized data and invalid timing never become results', () => {
  for (const bytes of [0, size - 1, size + 1]) assert.throws(() => calculateMbps(bytes, size, 1000));
  for (const time of [0, -1, NaN, Infinity]) assert.throws(() => calculateMbps(size, size, time));
});

test('only successful, uncached, uncompressed responses of the expected size pass', () => {
  assert.doesNotThrow(() => validateResponse(200, headers(), size));
  for (const status of [204, 206, 404, 429, 500]) assert.throws(() => validateResponse(status, headers(), size));
  for (const invalid of [
    { 'cache-control': 'max-age=3600' }, { age: '5' },
    { 'content-encoding': 'gzip' }, { 'content-length': '20' },
  ]) assert.throws(() => validateResponse(200, headers(invalid), size));
});

test('unknown connectivity is not assumed offline', () => {
  assert.equal(isOffline({}), false);
  assert.equal(isOffline({ type: 'UNKNOWN', isConnected: false }), false);
  assert.equal(isOffline({ type: 'WIFI', isConnected: true }), false);
  assert.equal(isOffline({ type: 'NONE' }), true);
  assert.equal(isOffline({ type: 'WIFI', isInternetReachable: false }), true);
});

test('deadline completes normally and cleans up its timer', async () => {
  assert.equal(await withDeadline(async () => 42, new AbortController().signal, 1000, 'timeout'), 42);
});

test('deadline aborts a hanging request with a useful error', async () => {
  let child;
  await assert.rejects(withDeadline((signal) => {
    child = signal;
    return new Promise(() => {});
  }, new AbortController().signal, 10, 'Request timed out.'), /Request timed out/);
  assert.equal(child.aborted, true);
});

test('cancellation rejects immediately and late native results cannot replace it', async () => {
  const parent = new AbortController();
  let finish;
  let child;
  const pending = withDeadline((signal) => {
    child = signal;
    return new Promise((resolve) => { finish = resolve; });
  }, parent.signal, 1000, 'timeout');
  await Promise.resolve();
  parent.abort(new Error('Cancelled by user.'));
  await assert.rejects(pending, /Cancelled by user/);
  assert.equal(child.aborted, true);
  finish('late result');
  await Promise.resolve();
});

test('already-cancelled work never starts', async () => {
  const parent = new AbortController();
  parent.abort(new Error('Already cancelled.'));
  let started = false;
  await assert.rejects(withDeadline(async () => { started = true; }, parent.signal, 1000, 'timeout'), /Already cancelled/);
  assert.equal(started, false);
});
