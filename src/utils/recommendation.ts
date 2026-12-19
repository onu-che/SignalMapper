import { SCAN } from '../constants/scan.ts';
import type { Measurement } from '../types/measurement';

const rank = { Good: 3, Moderate: 2, Poor: 1 };

function compare(a: Measurement, b: Measurement) {
  return rank[b.quality] - rank[a.quality]
    || b.download_speed - a.download_speed
    || a.latency - b.latency
    || b.timestamp.localeCompare(a.timestamp)
    || b.id - a.id;
}

export function bestMeasurement(records: readonly Measurement[]) {
  const revised = records.filter((record) => record.method === SCAN.method);
  const comparable = revised.length ? revised : records.filter((record) => record.method === 'legacy-1mib-v1');
  return comparable.reduce<Measurement | undefined>(
    (best, record) => !best || compare(record, best) < 0 ? record : best,
    undefined,
  );
}
