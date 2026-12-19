import assert from 'node:assert/strict';
import test from 'node:test';

import { SCAN } from '../src/constants/scan.ts';
import { chooseDownloadBytes, runPerformanceTest } from '../src/services/performance-test.ts';
import { PayloadBudget } from '../src/utils/payload-budget.ts';

// Deterministic HTTP transport: no fixture traffic or fake results reach the application/database.
function transport(options = {}) {
  let clock = 0;
  let downloads = 0;
  let heads = 0;
  const calls = [];
  async function fetcher(url, init) {
    calls.push({ url, ...init });
    if (!url.startsWith(SCAN.servers[0].origin)) throw new Error('Region unavailable');
    const bytes = url.includes('/10Mb.dat') ? SCAN.largeBytes : SCAN.smallBytes;
    const headers = new Headers({ 'content-length': String(bytes), 'cache-control': options.cache ?? 'no-store' });
    if (init.method === 'HEAD') {
      clock += [20, 20, 300, 20, 30][heads++] ?? 20;
      return { status: 200, headers, body: null, redirected: false };
    }
    downloads++;
    const number = downloads;
    clock += 1000; // Deliberately large header wait: this MUST NOT enter body-throughput timing.
    if (number === 2 && options.finalFailure) throw new Error('Connection lost');
    let read = false;
    const duration = number === 1 ? (options.warmupMs ?? 500) : (options.sampleMs ?? 250);
    const body = { getReader: () => ({
      async read() {
        if (options.cancel) {
          options.cancel.abort(new Error('Cancelled by user'));
          return new Promise(() => {});
        }
        if (read) return { done: true };
        read = true;
        clock += duration;
        const size = number === 2 && options.incomplete ? bytes - 1 : number === 2 && options.oversized ? bytes + 1 : bytes;
        return { done: false, value: new Uint8Array(size) };
      },
      releaseLock() {},
    }) };
    return { status: 200, headers, body, redirected: false };
  }
  return { fetcher, calls, now: () => clock };
}

test('budget uses decimal MB and failed requests never refund their reservations', () => {
  const budget = new PayloadBudget(20_000_000);
  budget.reserve(1_048_576);
  budget.receive(500_000); // Partial failed warm-up still spends its entire reservation.
  budget.reserve(10_485_760);
  assert.throws(() => budget.reserve(10_485_760), /budget/);
  assert.equal(budget.reserved, 11_534_336);
  assert.equal(budget.received, 500_000);
  assert.throws(() => budget.receive(20_000_000), /reserved payload/);
});

test('download sizing adapts without exceeding remaining budget', () => {
  assert.equal(chooseDownloadBytes(500, 18_951_424), 10_485_760);
  assert.equal(chooseDownloadBytes(1500, 18_951_424), 1_048_576);
  assert.equal(chooseDownloadBytes(100, 2_000_000), 1_048_576);
  assert.throws(() => chooseDownloadBytes(100, 1_000_000), /budget/);
});

test('actual engine separates header latency, excludes warm-up, uses median HTTP latency and accounts all payload', async () => {
  const mock = transport();
  const result = await runPerformanceTest(mock.fetcher, new AbortController().signal, () => {}, mock.now);
  assert.equal(result.server, SCAN.servers[0].name);
  assert.equal(result.measuredBytes, 10_485_760);
  assert.equal(result.durationMs, 250);
  assert.equal(result.downloadMbps, 335.54432); // 10 MiB/250 ms, not request total or warm-up.
  assert.equal(result.latencyMs, 30); // Median of 300, 20, 30, not minimum 20.
  assert.equal(result.receivedBytes, 11_534_336);
  assert.equal(result.reservedBytes, 11_534_336);
  assert.equal(result.method, 'adaptive-body-v2');
  assert.ok(result.reservedBytes <= SCAN.payloadBudget);
  for (const call of mock.calls) {
    assert.equal(call.redirect, 'error');
    assert.equal(call.credentials, 'omit');
    assert.equal(call.headers['Cache-Control'], 'no-cache, no-store');
    assert.match(call.url, /\?scan=/);
  }
  assert.equal(new Set(mock.calls.map((call) => call.url)).size, mock.calls.length);
});

test('slow warm-up selects the smaller final transfer', async () => {
  const mock = transport({ warmupMs: 1500, sampleMs: 1200 });
  const result = await runPerformanceTest(mock.fetcher, new AbortController().signal, () => {}, mock.now);
  assert.equal(result.measuredBytes, SCAN.smallBytes);
  assert.equal(result.receivedBytes, 2_097_152);
});

test('cached or invalid regional probes prevent downloads rather than falling back to arbitrary sites', async () => {
  const mock = transport({ cache: 'max-age=3600' });
  await assert.rejects(runPerformanceTest(mock.fetcher, new AbortController().signal, () => {}, mock.now), /No authorized test server/);
  assert.equal(mock.calls.filter((call) => call.method === 'GET').length, 0);
});

test('a failed measured download stops; no invisible download retry exceeds the budget', async () => {
  const mock = transport({ finalFailure: true });
  await assert.rejects(runPerformanceTest(mock.fetcher, new AbortController().signal, () => {}, mock.now), /Connection lost/);
  assert.equal(mock.calls.filter((call) => call.method === 'GET').length, 2);
  assert.ok(mock.calls.every((call) => call.signal.aborted));
});

test('incomplete, oversized and instant buffered samples never become inflated results', async () => {
  for (const options of [{ incomplete: true }, { oversized: true }, { sampleMs: 0 }, { sampleMs: 99 }]) {
    const mock = transport(options);
    await assert.rejects(runPerformanceTest(mock.fetcher, new AbortController().signal, () => {}, mock.now));
  }
});

test('cancellation aborts in-flight body reads and prevents the measured download', async () => {
  const parent = new AbortController();
  const mock = transport({ cancel: parent });
  await assert.rejects(runPerformanceTest(mock.fetcher, parent.signal, () => {}, mock.now), /Cancelled by user/);
  assert.equal(mock.calls.filter((call) => call.method === 'GET').length, 1);
  assert.ok(mock.calls.every((call) => call.signal.aborted));
});
