import { Link } from 'expo-router';
import * as Network from 'expo-network';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Screen, Section } from '@/components/screen';
import { LocationNameField } from '@/components/location-name-field';
import { MeasurementDetails } from '@/components/measurement-details';
import { ThemedText } from '@/components/themed-text';
import { SCAN } from '@/constants/scan';
import { useScan } from '@/hooks/use-scan';
import { useMeasurements } from '@/hooks/use-measurements';
import { useTheme } from '@/hooks/use-theme';
import { connectionLabel } from '@/services/network-test';
import { bestMeasurement } from '@/utils/recommendation';

export default function HomeScreen() {
  const colors = useTheme();
  const connection = Network.useNetworkState();
  const [locationName, setLocationName] = useState('');
  const { records, loading, error, reload } = useMeasurements();
  const { start, cancel, stage, unsaved, retrySave, discardUnsaved, message, showSettings, openSettings } = useScan();
  const disabled = stage !== null || loading || !!error || !!unsaved;
  const latest = records[0];
  const best = bestMeasurement(records);
  return (
    <Screen title="SignalMapper" subtitle="Know where to connect.">
      <View accessibilityLiveRegion="polite">
        <ThemedText style={{ color: colors.accent }}>{connectionLabel(connection)}</ThemedText>
      </View>
      {loading && <ThemedText accessibilityLiveRegion="polite">Loading saved measurements…</ThemedText>}
      {error ? <Section title="History unavailable">
        <ThemedText accessibilityLiveRegion="polite">{error}</ThemedText>
        <Pressable accessibilityRole="button" style={styles.button} onPress={reload}>
          <ThemedText style={{ color: colors.accent }}>Retry</ThemedText>
        </Pressable>
      </Section> : null}
      <Section title="Your next connection starts here">
        <ThemedText themeColor="textSecondary">Test your internet, save the location and find your best previously tested spot.</ThemedText>
        <LocationNameField value={locationName} onChangeText={setLocationName} editable={!disabled} />
        <Pressable disabled={disabled} onPress={() => start(locationName)} accessibilityRole="button" accessibilityState={{ disabled }}
          style={({ pressed }) => [styles.button, { backgroundColor: colors.backgroundSelected, opacity: pressed || disabled ? 0.65 : 1 }]}>
          <ThemedText style={{ color: colors.accent, fontWeight: '700' }}>{stage === 'Saving result' ? 'Saving…' : stage ? 'Scanning…' : 'Scan network'}</ThemedText>
        </Pressable>
        <ThemedText type="small" themeColor="textSecondary">Up to {SCAN.payloadBudget / 1_000_000} MB of test payload per scan, plus network overhead. Adaptive downloads use {SCAN.provider}. Location is requested only when you scan.</ThemedText>
        {stage && <>
          <View style={styles.progress} accessibilityLiveRegion="polite">
            <ActivityIndicator color={colors.accent} />
            <ThemedText style={styles.progressText}>{stage}…</ThemedText>
          </View>
          {stage !== 'Saving result' && <Pressable accessibilityRole="button" onPress={() => cancel()} style={styles.button}>
            <ThemedText style={{ color: colors.accent, fontWeight: '700' }}>Cancel scan</ThemedText>
          </Pressable>}
        </>}
        {message ? <ThemedText accessibilityLiveRegion="polite" type="small" themeColor="textSecondary">{message}</ThemedText> : null}
        {unsaved && <>
          <ThemedText>Not saved: {unsaved.result.downloadMbps.toFixed(2)} Mbps · {unsaved.result.latencyMs.toFixed(0)} ms</ThemedText>
          <Pressable disabled={stage !== null} accessibilityState={{ disabled: stage !== null }} accessibilityRole="button" onPress={retrySave} style={styles.button}>
            <ThemedText style={{ color: colors.accent }}>Retry saving</ThemedText>
          </Pressable>
          <Pressable disabled={stage !== null} accessibilityState={{ disabled: stage !== null }} accessibilityRole="button" onPress={discardUnsaved} style={styles.button}>
            <ThemedText style={{ color: colors.accent }}>Discard unsaved result</ThemedText>
          </Pressable>
        </>}
        {showSettings && <Pressable accessibilityRole="button" style={styles.button}
          onPress={openSettings}>
          <ThemedText style={{ color: colors.accent }}>Open app settings</ThemedText>
        </Pressable>}
      </Section>
      <Section title="Latest saved measurement">
        {latest ? <>
          <MeasurementDetails record={latest} />
          <ThemedText type="small" themeColor="textSecondary">Saved on this device. Throughput is an estimate to the selected test server, not a guarantee of your line speed. HTTP latency is not ICMP ping.</ThemedText>
        </> : <ThemedText themeColor="textSecondary">{loading ? 'Loading history…' : error ? 'Saved history could not be loaded.' : 'No saved measurements yet. Complete a scan to save your first result.'}</ThemedText>}
      </Section>
      <Section title="Best previously tested location">
        {best ? <>
          <MeasurementDetails record={best} />
          <ThemedText type="small" themeColor="textSecondary">
            {best.method === SCAN.method ? 'Ranked among revised scans.' : 'Ranked among legacy scans. Run a new scan for a revised result.'}
            {' Conditions may have changed since this test.'}
          </ThemedText>
          <Link href={{ pathname: '/map', params: { measurementId: String(best.id) } }} asChild>
            <Pressable style={styles.button}>
              <ThemedText type="smallBold" themeColor="accent">View on map</ThemedText>
            </Pressable>
          </Link>
        </> : <ThemedText themeColor="textSecondary">
          {loading ? 'Loading saved measurements…' : error ? 'Saved measurements are unavailable.' : 'Complete a scan to start comparing locations.'}
        </ThemedText>}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  progressText: { flexShrink: 1 },
  button: { minHeight: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', padding: 14, marginTop: 8 },
});
