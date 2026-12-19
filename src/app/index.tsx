import * as Network from 'expo-network';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Screen, Section } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { SCAN } from '@/constants/scan';
import { useScan } from '@/hooks/use-scan';
import { useTheme } from '@/hooks/use-theme';
import { connectionLabel } from '@/services/network-test';

export default function HomeScreen() {
  const colors = useTheme();
  const connection = Network.useNetworkState();
  const { start, cancel, stage, result, message, showSettings, openSettings } = useScan();
  return (
    <Screen title="SignalMapper" subtitle="Know where to connect.">
      <View accessibilityLiveRegion="polite">
        <ThemedText style={{ color: colors.accent }}>{connectionLabel(connection)}</ThemedText>
      </View>
      <Section title="Your next connection starts here">
        <ThemedText themeColor="textSecondary">Test your internet, save the location and find your best previously tested spot.</ThemedText>
        <Pressable disabled={stage !== null} onPress={start} accessibilityRole="button" accessibilityState={{ disabled: stage !== null }}
          style={({ pressed }) => [styles.button, { backgroundColor: colors.backgroundSelected, opacity: pressed || stage ? 0.65 : 1 }]}>
          <ThemedText style={{ color: colors.accent, fontWeight: '700' }}>{stage ? 'Scanning…' : 'Scan network'}</ThemedText>
        </Pressable>
        <ThemedText type="small" themeColor="textSecondary">Each scan downloads 1 MiB (about 1 MB), plus request overhead. Uses {SCAN.provider}. Location is requested only when you scan.</ThemedText>
        {stage && <>
          <View style={styles.progress} accessibilityLiveRegion="polite">
            <ActivityIndicator color={colors.accent} />
            <ThemedText style={styles.progressText}>{stage}…</ThemedText>
          </View>
          <Pressable accessibilityRole="button" onPress={() => cancel()} style={styles.button}>
            <ThemedText style={{ color: colors.accent, fontWeight: '700' }}>Cancel scan</ThemedText>
          </Pressable>
        </>}
        {message ? <ThemedText accessibilityLiveRegion="polite" type="small" themeColor="textSecondary">{message}</ThemedText> : null}
        {showSettings && <Pressable accessibilityRole="button" style={styles.button}
          onPress={openSettings}>
          <ThemedText style={{ color: colors.accent }}>Open app settings</ThemedText>
        </Pressable>}
      </Section>
      <Section title="Latest successful test">
        {result ? <>
          <ThemedText style={styles.speed}>{result.downloadMbps.toFixed(2)} Mbps</ThemedText>
          <ThemedText>Download speed · approximate</ThemedText>
          <ThemedText>{result.latencyMs.toFixed(0)} ms HTTP latency</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">{result.networkType} · {new Date(result.timestamp).toLocaleString()}</ThemedText>
          <ThemedText selectable type="small" themeColor="textSecondary">{result.latitude.toFixed(5)}, {result.longitude.toFixed(5)}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">Location accuracy: {result.accuracy === null ? 'unavailable' : `±${Math.round(result.accuracy)} m`}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">Received {result.receivedBytes.toLocaleString()} bytes in {(result.durationMs / 1000).toFixed(2)} s. Server cache policy: no-store.</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">Not saved yet. Quality classification and local saving come next. A small download may underestimate fast connections; latency includes server and connection overhead.</ThemedText>
        </> : <ThemedText themeColor="textSecondary">No measurements yet. Your first successful scan will appear here.</ThemedText>}
      </Section>
      <Section title="Best previously tested location">
        <ThemedText themeColor="textSecondary">Save a measurement to start comparing locations.</ThemedText>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  speed: { fontSize: 32, lineHeight: 40, fontWeight: '700' },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  progressText: { flexShrink: 1 },
  button: { minHeight: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', padding: 14, marginTop: 8 },
});
