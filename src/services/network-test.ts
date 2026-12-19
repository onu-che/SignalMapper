import { fetch } from 'expo/fetch';
import * as Network from 'expo-network';

import { locate } from '@/services/location';
import { runPerformanceTest, type PerformanceStage } from '@/services/performance-test';
import { isOffline } from '@/utils/measurement';
import { withDeadline } from '@/utils/scan-control';

export type ScanStage = 'Checking connection' | 'Getting location' | 'Verifying connection' | PerformanceStage;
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
    const performance = await runPerformanceTest(fetch, signal, onStage);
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
      ...performance,
      networkType: before.type ?? 'UNKNOWN',
      timestamp: new Date().toISOString(),
    };
  } finally {
    subscription.remove();
  }
}
