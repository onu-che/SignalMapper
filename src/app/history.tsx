import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet } from 'react-native';

import { Screen, Section } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { MeasurementDetails, measurementLocation } from '@/components/measurement-details';
import { useMeasurements } from '@/hooks/use-measurements';
import { useTheme } from '@/hooks/use-theme';
import type { Measurement } from '@/types/measurement';

export default function HistoryScreen() {
  const { records, loading, error, reload, remove } = useMeasurements();
  const colors = useTheme();
  const busy = useRef(false);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState('');

  async function removeRecord(id: number) {
    if (busy.current) return;
    busy.current = true;
    setDeleting(id);
    setDeleteError('');
    try { await remove(id); }
    catch { setDeleteError('Could not delete this measurement. It remains in your history. Try again.'); }
    finally { busy.current = false; setDeleting(null); }
  }

  function confirmDelete(record: Measurement) {
    Alert.alert('Delete measurement?', `Remove the test at ${measurementLocation(record)} from this device? This cannot be undone.`, [
      { text: 'Keep', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { void removeRecord(record.id); } },
    ]);
  }

  function details(record: Measurement) {
    Alert.alert(measurementLocation(record), [
      `Quality: ${record.quality}`,
      `${record.download_speed.toFixed(2)} Mbps download`,
      `${record.latency.toFixed(0)} ms HTTP latency`,
      `Server: ${record.test_server ?? 'OVHcloud Roubaix (legacy)'}`,
      `Method: ${record.method !== 'adaptive-body-v2' ? 'Legacy 1 MiB, includes request waiting' : 'Adaptive body transfer; HTTP latency is not ICMP ping'}`,
      ...(record.payload_bytes === null ? [] : [`Total payload: ${record.payload_bytes.toLocaleString()} bytes`]),
      ...(record.sample_bytes === null ? [] : [`Measured body: ${record.sample_bytes.toLocaleString()} bytes in ${((record.sample_duration_ms ?? 0) / 1000).toFixed(3)} s`]),
      `Connection: ${record.network_type}`,
      `Coordinates: ${record.latitude.toFixed(5)}, ${record.longitude.toFixed(5)}`,
      `Accuracy: ${record.accuracy === null ? 'unavailable' : `±${Math.round(record.accuracy)} m`}`,
      new Date(record.timestamp).toLocaleString(),
    ].join('\n'), [
      { text: 'Close', style: 'cancel' },
      { text: 'View on map', onPress: () => router.navigate({ pathname: '/map', params: { measurementId: String(record.id) } }) },
    ]);
  }

  return (
    <Screen title="History" subtitle="A record of where you connected.">
      {loading && <ThemedText accessibilityLiveRegion="polite">Loading measurements…</ThemedText>}
      {error ? <Section title="History unavailable">
        <ThemedText>{error}</ThemedText>
        <Pressable accessibilityRole="button" onPress={reload} style={styles.action}><ThemedText style={{ color: colors.accent }}>Retry</ThemedText></Pressable>
      </Section> : null}
      {deleteError ? <ThemedText accessibilityLiveRegion="polite">{deleteError}</ThemedText> : null}
      {!loading && !error && records.length === 0 && <Section title="No measurements yet">
        <ThemedText themeColor="textSecondary">Complete a scan on Home. Successful results are saved here automatically, newest first.</ThemedText>
      </Section>}
      {records.map((record) => <Section key={record.id} title={record.location_name ?? 'Saved measurement'}>
        <MeasurementDetails record={record} />
        <Pressable accessibilityRole="button" accessibilityLabel={`View details for ${measurementLocation(record)}`}
          onPress={() => details(record)} style={styles.action}>
          <ThemedText style={{ color: colors.accent }}>View details</ThemedText>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={deleting !== null} accessibilityState={{ disabled: deleting !== null }}
          accessibilityLabel={`Delete measurement at ${measurementLocation(record)}`} onPress={() => confirmDelete(record)} style={styles.action}>
          <ThemedText style={{ color: colors.accent }}>{deleting === record.id ? 'Deleting…' : 'Delete measurement'}</ThemedText>
        </Pressable>
      </Section>)}
    </Screen>
  );
}

const styles = StyleSheet.create({ action: { minHeight: 48, justifyContent: 'center', paddingVertical: 10 } });
