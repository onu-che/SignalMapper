import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { QualityLabel } from '@/components/quality-label';
import { Screen } from '@/components/screen';
import { ScreenAction } from '@/components/screen-action';
import { StatusMessage } from '@/components/status-message';
import { ThemedText } from '@/components/themed-text';
import { SCAN } from '@/constants/scan';
import { useMeasurements } from '@/hooks/use-measurements';
import { useTheme } from '@/hooks/use-theme';
import { measurementConnection, measurementLocation } from '@/utils/measurement-display';

export default function MeasurementScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const navigation = useNavigation();
  const { records, loading, error, reload, remove } = useMeasurements();
  const theme = useTheme();
  const deletingRef = useRef(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const record = records.find((item) => String(item.id) === id);

  async function deleteRecord(recordId: number) {
    if (deletingRef.current) return;
    deletingRef.current = true;
    setDeleting(true);
    setDeleteFailed(false);
    try {
      await remove(recordId);
      if (!navigation.isFocused()) return;
      if (router.canGoBack()) router.back();
      else router.replace('/history');
    } catch {
      setDeleteFailed(true);
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  }

  if (!record) {
    return (
      <Screen>
        {loading ? <StatusMessage>Loading measurement…</StatusMessage> : error ? <>
          <StatusMessage error>{error}</StatusMessage>
          <ScreenAction onPress={reload}>Retry</ScreenAction>
        </> : <>
          <ThemedText type="sectionTitle">Test not found</ThemedText>
          <ScreenAction onPress={() => router.dismissTo('/history')}>View history</ScreenAction>
        </>}
      </Screen>
    );
  }

  const place = measurementLocation(record);
  const legacy = record.method !== SCAN.method;
  const rows = [
    ['HTTP response time', `${record.latency.toFixed(0)} ms`],
    ['Method', legacy ? 'Legacy 1 MiB' : 'Adaptive download'],
    ['Server', record.test_server || 'Not available'],
  ];
  if (record.payload_bytes !== null) rows.push(['Test payload', `${(record.payload_bytes / 1_000_000).toFixed(2)} MB`]);
  if (record.sample_bytes !== null && record.sample_duration_ms !== null) {
    rows.push(['Measured transfer', `${(record.sample_bytes / 1_048_576).toFixed(0)} MiB in ${(record.sample_duration_ms / 1000).toFixed(3)} s`]);
  }
  const locationRows = [
    ['Coordinates', `${record.latitude.toFixed(5)}, ${record.longitude.toFixed(5)}`],
    ['Location accuracy', record.accuracy === null ? 'Not available' : `±${Math.round(record.accuracy)} m`],
  ];

  return (
    <Screen>
      <View style={styles.summary}>
        <ThemedText type="screenTitle" accessibilityRole="header" selectable>{place}</ThemedText>
        <ThemedText type="metric">{record.download_speed.toFixed(2)} Mbps download</ThemedText>
        <QualityLabel quality={record.quality} />
        <ThemedText type="small" themeColor="textSecondary">
          {new Date(record.timestamp).toLocaleString()} · {measurementConnection(record.network_type)}
        </ThemedText>
      </View>
      <View style={[styles.table, { borderColor: theme.border }]}>
        {rows.map(([label, value]) => <DetailRow key={label} label={label} value={value} />)}
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={styles.explanation}>
        HTTP response time isn’t ICMP ping.
      </ThemedText>
      {legacy && <ThemedText type="small" themeColor="textSecondary" style={styles.explanation}>
        Legacy speeds include request wait time and aren’t directly comparable to newer tests.
      </ThemedText>}
      <View style={[styles.table, { borderColor: theme.border }]}>
        {locationRows.map(([label, value]) => <DetailRow key={label} label={label} value={value} />)}
      </View>
      {deleteFailed && <StatusMessage error>Couldn’t delete this test. Try again.</StatusMessage>}
      <View style={styles.actions}>
        <ScreenAction disabled={deleting}
          onPress={() => router.dismissTo({ pathname: '/map', params: { measurementId: String(record.id) } })}>
          View on map
        </ScreenAction>
        <ScreenAction variant="destructive" disabled={deleting} onPress={() => {
          Alert.alert('Delete test?', `Permanently remove the test at ${place}?`, [
            { text: 'Keep', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => { void deleteRecord(record.id); } },
          ]);
        }}>{deleting ? 'Deleting…' : 'Delete test'}</ScreenAction>
      </View>
    </Screen>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return <View style={styles.row}>
    <ThemedText type="small" themeColor="textSecondary" style={styles.cell}>{label}</ThemedText>
    <ThemedText type="small" selectable style={[styles.cell, styles.value]}>{value}</ThemedText>
  </View>;
}

const styles = StyleSheet.create({
  summary: { gap: 6, marginBottom: 24 },
  table: { paddingVertical: 10, gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, marginBottom: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12, rowGap: 2 },
  cell: { flexShrink: 1 },
  value: { fontVariant: ['tabular-nums'] },
  explanation: { marginBottom: 12 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
