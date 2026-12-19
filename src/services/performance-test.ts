import { SCAN } from '../constants/scan.ts';
import { calculateMbps, validateResponse } from '../utils/measurement.ts';
import { PayloadBudget } from '../utils/payload-budget.ts';
import { withDeadline } from '../utils/scan-control.ts';

type Server = typeof SCAN.servers[number];
type FetchLike = (url: string, init: {
  method: 'HEAD' | 'GET'; signal: AbortSignal; credentials: 'omit'; redirect: 'error'; headers: Record<string, string>;
}) => Promise<Pick<Response, 'status' | 'headers' | 'body' | 'redirected'>>;

export type PerformanceStage = 'Selecting test server' | 'Warming connection' | 'Measuring HTTP latency' | 'Downloading test file';

export function chooseDownloadBytes(warmupMs: number, remaining: number) {
  // Coarse adaptation deliberately uses published fixed-size files, not unbounded streams.
  const preferred = warmupMs <= 1000 ? SCAN.largeBytes : SCAN.smallBytes;
  if (preferred <= remaining) return preferred;
  if (SCAN.smallBytes <= remaining) return SCAN.smallBytes;
  throw new Error('Not enough payload budget for a complete test.');
}

export async function runPerformanceTest(
  fetcher: FetchLike,
  signal: AbortSignal,
  onStage: (stage: PerformanceStage) => void,
  now = () => performance.now(),
) {
  const budget = new PayloadBudget(SCAN.payloadBudget);
  return withDeadline(async (scanSignal) => {
    async function request(server: Server, method: 'HEAD' | 'GET', expectedBytes: number) {
      if (scanSignal.aborted) throw scanSignal.reason;
      if (method === 'GET') budget.reserve(expectedBytes);
      const timeout = method === 'HEAD' ? SCAN.probeTimeoutMs : SCAN.requestTimeoutMs;
      return withDeadline(async (requestSignal) => {
        const file = expectedBytes === SCAN.smallBytes ? '1Mb.dat' : '10Mb.dat';
        const url = `${server.origin}/files/${file}?scan=${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const started = now();
        const response = await fetcher(url, {
          method, signal: requestSignal, credentials: 'omit', redirect: 'error',
          headers: { 'Cache-Control': 'no-cache, no-store', Pragma: 'no-cache' },
        });
        const headersAt = now();
        if (response.redirected) throw new Error('The test endpoint redirected. Result discarded.');
        validateResponse(response.status, response.headers, expectedBytes);
        const latencyMs = headersAt - started;
        if (!Number.isFinite(latencyMs) || latencyMs < 0) throw new Error('Invalid HTTP response timing.');
        if (method === 'HEAD') return { latencyMs, bytes: 0, durationMs: 0 };
        if (!response.body) throw new Error('The test server returned no download body.');
        const reader = response.body.getReader();
        let bytes = 0;
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            budget.receive(value.byteLength);
            bytes += value.byteLength;
            if (bytes > expectedBytes) throw new Error('The server sent more data than requested.');
          }
        } finally {
          reader.releaseLock();
        }
        // Start at THIS GET's headers, not at request initiation or at its first buffered chunk.
        const durationMs = now() - headersAt;
        if (bytes !== expectedBytes) throw new Error('Incomplete test download. No measurement was saved.');
        if (!Number.isFinite(durationMs) || durationMs < 0) throw new Error('Invalid body-transfer timing.');
        return { latencyMs, bytes, durationMs };
      }, scanSignal, timeout, `Test request timed out after ${timeout / 1000} seconds.`);
    }

    onStage('Selecting test server');
    const candidates = await Promise.all(SCAN.servers.map(async (server) => {
      try {
        await request(server, 'HEAD', SCAN.smallBytes); // Establish the route/connection.
        const probe = await request(server, 'HEAD', SCAN.smallBytes);
        return { server, latency: probe.latencyMs };
      } catch {
        return null; // No GET retries or payloads spent on failed regional probes.
      }
    }));
    if (scanSignal.aborted) throw scanSignal.reason;
    const valid = candidates.filter((candidate) => candidate !== null).sort((a, b) => a.latency - b.latency);
    const selected = valid[0]?.server;
    if (!selected) throw new Error('No authorized test server is reachable with valid cache headers. Try again later.');

    onStage('Warming connection');
    const warmup = await request(selected, 'GET', SCAN.smallBytes);

    onStage('Measuring HTTP latency');
    const samples: number[] = [];
    for (let index = 0; index < 3; index++) {
      samples.push((await request(selected, 'HEAD', SCAN.smallBytes)).latencyMs);
    }
    samples.sort((a, b) => a - b);

    onStage('Downloading test file');
    const bytes = chooseDownloadBytes(warmup.durationMs, budget.limit - budget.reserved);
    const download = await request(selected, 'GET', bytes);
    if (download.durationMs < SCAN.minimumSampleMs) {
      throw new Error('The sample completed too quickly to time reliably within this data budget. No result was saved.');
    }
    return {
      downloadMbps: calculateMbps(download.bytes, bytes, download.durationMs),
      latencyMs: samples[1], // Median, not the smallest observed HTTP latency.
      receivedBytes: budget.received,
      reservedBytes: budget.reserved,
      measuredBytes: download.bytes,
      durationMs: download.durationMs,
      server: selected.name,
      method: SCAN.method,
    };
  }, signal, SCAN.measurementTimeoutMs, 'The performance test reached its 40-second time limit. No result was saved.');
}
