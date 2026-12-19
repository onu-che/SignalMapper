export type Quality = 'Good' | 'Moderate' | 'Poor';

export function classifyQuality(downloadMbps: number, latencyMs: number): Quality {
  if (!Number.isFinite(downloadMbps) || !Number.isFinite(latencyMs) || downloadMbps < 0 || latencyMs < 0) {
    throw new Error('Invalid measurement. A failed test cannot be classified.');
  }
  if (downloadMbps >= 20 && latencyMs <= 100) return 'Good';
  if (downloadMbps >= 5 && latencyMs <= 250) return 'Moderate';
  return 'Poor';
}
