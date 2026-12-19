export function validateResponse(status: number, headers: Pick<Headers, 'get'>, expectedBytes: number) {
  if (status !== 200) throw new Error(`Test server returned HTTP ${status}. Try again later.`);
  const cacheDirectives = (headers.get('cache-control') ?? '').toLowerCase().split(',').map((value) => value.trim());
  if (!cacheDirectives.includes('no-store') || Number(headers.get('age') ?? 0) !== 0) {
    throw new Error('The server did not confirm an uncached response. Result discarded.');
  }
  const encoding = headers.get('content-encoding');
  if (encoding && encoding !== 'identity') throw new Error('The server compressed the test payload. Result discarded.');
  if (Number(headers.get('content-length')) !== expectedBytes) {
    throw new Error('The server reported an unexpected payload size. Result discarded.');
  }
}

export function calculateMbps(bytes: number, expectedBytes: number, elapsedMs: number) {
  if (bytes !== expectedBytes) throw new Error('The download was incomplete or had an unexpected size. Try again.');
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) throw new Error('Could not measure elapsed time. Try again.');
  const mbps = bytes * 8 / (elapsedMs * 1000);
  if (!Number.isFinite(mbps) || mbps <= 0) throw new Error('Invalid download measurement. Try again.');
  return mbps;
}
export function isOffline(state: { type?: string; isConnected?: boolean; isInternetReachable?: boolean }) {
  return state.type === 'NONE' || state.isInternetReachable === false
    || (state.isConnected === false && state.type !== undefined && state.type !== 'UNKNOWN');
}

