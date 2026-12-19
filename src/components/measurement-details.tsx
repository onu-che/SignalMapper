import { ThemedText } from '@/components/themed-text';
import { QualityLabel } from '@/components/quality-label';
import type { Measurement } from '@/types/measurement';

export function measurementLocation(record: Measurement) {
  return record.location_name ?? `${record.latitude.toFixed(5)}, ${record.longitude.toFixed(5)}`;
}

export function MeasurementDetails({ record }: { record: Measurement }) {
  return <>
    <QualityLabel quality={record.quality} />
    <ThemedText style={{ fontSize: 28, lineHeight: 36, fontWeight: '700' }}>{record.download_speed.toFixed(2)} Mbps</ThemedText>
    <ThemedText>{record.latency.toFixed(0)} ms HTTP latency</ThemedText>
    <ThemedText type="small" themeColor="textSecondary">{record.test_server ?? 'OVHcloud Roubaix (legacy)'}</ThemedText>
    {record.method !== 'adaptive-body-v2'
      ? <ThemedText type="small" themeColor="textSecondary">Legacy 1 MiB test: included request waiting. Not directly comparable with revised tests.</ThemedText>
      : <ThemedText type="small" themeColor="textSecondary">Adaptive transfer · {((record.payload_bytes ?? 0) / 1_000_000).toFixed(2)} MB total payload · HTTP latency, not ping</ThemedText>}
    <ThemedText selectable>{measurementLocation(record)}</ThemedText>
    <ThemedText type="small" themeColor="textSecondary">{record.network_type} · {new Date(record.timestamp).toLocaleString()}</ThemedText>
    <ThemedText type="small" themeColor="textSecondary">Location accuracy: {record.accuracy === null ? 'unavailable' : `±${Math.round(record.accuracy)} m`}</ThemedText>
  </>;
}
