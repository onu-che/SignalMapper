import { fetch } from 'expo/fetch';
import * as Network from 'expo-network';

import { SCAN } from '@/constants/scan';
import { locate } from '@/services/location';
import { calculateMbps, isOffline, validateResponse } from '@/utils/measurement';
import { withDeadline } from '@/utils/scan-control';

export type ScanStage = 'Checking connection' | 'Getting location' | 'Measuring HTTP latency' | 'Downloading test file' | 'Verifying connection';
export type ScanResult = Awaited<ReturnType<typeof scanNetwork>>;

export function connectionLabel(state: Network.NetworkState) {
  const type = state.type === 'WIFI' ? 'Wi-Fi' : state.type === 'CELLULAR' ? 'Cellular' : state.type ?? 'Unknown';
  if (state.isInternetReachable === false) return `${type} · Internet unavailable`;
  if (isOffline(state)) return `${type} · Offline`;
  return `${type} · ${state.isInternetReachable === true ? 'Connected' : 'Reachability unknown'}`;
}

async function getNetwork(signal: AbortSignal) {
  return withDeadline(() => Network.getNetworkStateAsync(), signal, 5000, 'Could not check the connection. Try again.');
}

function requireConnection(state: Network.NetworkState) {
  if (isOffline(state)) {
    throw new Error('No internet connection. Connect to Wi-Fi or mobile data, then retry.');
  }
}

async function request(method: 'HEAD' | 'GET', signal: AbortSignal) {
  return withDeadline(async (requestSignal) => {
    // A unique query and explicit request/response cache controls prevent a local cache hit.
    const url = `${SCAN.endpoint}?scan=${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const started = performance.now();
    const response = await fetch(url, {
      method,
      signal: requestSignal,
      credentials: 'omit',
      redirect: 'error',
      headers: { 'Cache-Control': 'no-cache, no-store', Pragma: 'no-cache' },
    });
    const latencyMs = performance.now() - started;
    validateResponse(response.status, response.headers, SCAN.bytes);
    if (!Number.isFinite(latencyMs) || latencyMs < 0) throw new Error('Could not measure HTTP latency. Try again.');
    if (method === 'HEAD') return { latencyMs, bytes: 0, downloadMbps: 0, durationMs: latencyMs };
    if (!response.body) throw new Error('The test server returned no download body. Try again.');
    const reader = response.body.getReader();
    let bytes = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > SCAN.bytes) throw new Error('The server sent too much data. Result discarded.');
      }
    } finally {
      reader.releaseLock();
    }
    const durationMs = performance.now() - started;
    return { latencyMs, bytes, durationMs, downloadMbps: calculateMbps(bytes, SCAN.bytes, durationMs) };
  }, signal, SCAN.requestTimeoutMs, 'The test request timed out after 15 seconds. Try again.');
}

export async function scanNetwork(signal: AbortSignal, onStage: (stage: ScanStage) => void) {
  onStage('Checking connection');
  const before = await getNetwork(signal);
  requireConnection(before);
  // Catch observed changes even when the connection has returned to its starting type.
  let networkChanged = false;
  const subscription = Network.addNetworkStateListener((next) => {
    if (next.type !== before.type || next.isConnected !== before.isConnected
      || next.isInternetReachable !== before.isInternetReachable) networkChanged = true;
  });
  try {
    onStage('Getting location');
    const location = await locate(signal);
    onStage('Measuring HTTP latency');
    const latency = await request('HEAD', signal);
    onStage('Downloading test file');
    const download = await request('GET', signal);
    onStage('Verifying connection');
    const after = await getNetwork(signal);
    requireConnection(after);
    if (networkChanged || before.type !== after.type || before.isConnected !== after.isConnected
      || before.isInternetReachable !== after.isInternetReachable) {
      throw new Error('The connection changed during the scan. Result discarded. Retry on a stable connection.');
    }
    if (signal.aborted) throw new Error('Scan cancelled.');
    return {
      ...location,
      downloadMbps: download.downloadMbps,
      latencyMs: latency.latencyMs,
      receivedBytes: download.bytes,
      durationMs: download.durationMs,
      networkType: before.type ?? 'UNKNOWN',
      timestamp: new Date().toISOString(),
    };
  } finally {
    subscription.remove();
  }
}
