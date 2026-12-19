import * as Network from 'expo-network';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { LocationNameField } from '@/components/location-name-field';
import { QualityLabel } from '@/components/quality-label';
import { Screen } from '@/components/screen';
import { ScreenAction } from '@/components/screen-action';
import { StatusMessage } from '@/components/status-message';
import { ThemedText } from '@/components/themed-text';
import { SCAN } from '@/constants/scan';
import { useMeasurements } from '@/hooks/use-measurements';
import { useScan } from '@/hooks/use-scan';
import { useTheme } from '@/hooks/use-theme';
import { connectionLabel, type ScanStage } from '@/services/network-test';
import { isOffline } from '@/utils/measurement';
import { measurementConnection, measurementDay, measurementLocation, measurementTime } from '@/utils/measurement-display';
import { classifyQuality } from '@/utils/quality';
import { bestMeasurement } from '@/utils/recommendation';

const scanLabels: Record<ScanStage | 'Saving result', string> = {
  'Checking connection': 'Checking…',
  'Getting location': 'Locating…',
  'Selecting test server': 'Testing…',
  'Warming connection': 'Testing…',
  'Measuring HTTP latency': 'Testing…',
  'Downloading test file': 'Testing…',
  'Verifying connection': 'Verifying…',
  'Saving result': 'Saving…',
};

export default function HomeScreen() {
  const theme = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const connection = Network.useNetworkState();
  const offline = isOffline(connection);
  const [locationName, setLocationName] = useState('');
  const [nameVisible, setNameVisible] = useState(false);
  const { records, loading, error, reload } = useMeasurements();
  const scan = useScan();
  const { stage, unsaved, savedId } = scan;
  const saved = records.find((item) => item.id === savedId);
  const best = bestMeasurement(records);
  const result = !stage && (unsaved || saved);
  const speed = unsaved?.result.downloadMbps ?? saved?.download_speed;
  const quality = unsaved ? classifyQuality(unsaved.result.downloadMbps, unsaved.result.latencyMs) : saved?.quality;
  const scanWide = width < 335 || fontScale >= 1.5;
  const stackBest = width < 360 || fontScale > 1.2;
  const canStart = !stage && !unsaved && !loading && !error && !offline;
  const wifi = connection.type === 'CELLULAR' ? 'cellular' : 'wifi';

  const dataNotice = <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
    Up to <ThemedText type="smallBold">{SCAN.payloadBudget / 1_000_000} MB per scan</ThemedText> + network overhead
  </ThemedText>;

  function start() {
    Keyboard.dismiss();
    void scan.start(locationName);
  }

  return (
    <Screen brand>
      {!stage && !result && !offline && <ThemedText type="headline" accessibilityRole="header">
        Know where{'\n'}<ThemedText type="headline" themeColor="accent">to connect.</ThemedText>
      </ThemedText>}
      {(!offline || stage || result) && <View style={styles.connection}>
        <AppIcon name={offline ? 'offline' : wifi} color={theme.accent} size={18} />
        <ThemedText type="small" themeColor="textSecondary" style={styles.shrink}>
          {result && saved ? `${measurementConnection(saved.network_type)} · ${measurementLocation(saved)}`
            : result && unsaved ? `${measurementConnection(unsaved.result.networkType)} · ${unsaved.name.trim() || 'Unnamed spot'}`
            : connectionLabel(connection)}
        </ThemedText>
      </View>}
      {stage ? (
        <View style={[styles.focus, styles.center]}>
          <View style={[styles.orbit, { borderColor: theme.border }, scanWide && styles.wide]}>
            <View style={[styles.innerOrbit, { borderColor: theme.backgroundSelected }, scanWide && styles.wide]}>
              <View style={[styles.disc, { backgroundColor: theme.backgroundSelected }, scanWide && styles.wide]}>
                <AppIcon name={stage === 'Getting location' ? 'place' : 'scan'} color={theme.accent} size={28} />
                <ThemedText type="smallBold" themeColor="accent" accessibilityLiveRegion="polite"
                  style={styles.centerText}>{scanLabels[stage]}</ThemedText>
              </View>
            </View>
          </View>
          {stage !== 'Saving result' && <ScreenAction centered onPress={() => scan.cancel()}>Cancel scan</ScreenAction>}
        </View>
      ) : result && quality && speed !== undefined ? (
        <View style={[styles.focus, styles.center]}>
          <ThemedText type="display" accessibilityRole="header" accessibilityLiveRegion="polite"
            accessibilityLabel={`${speed.toFixed(1)} megabits per second download`}
            style={[styles.centerText, scanWide && styles.compactNumber]}>
            {speed.toFixed(1)}
          </ThemedText>
          <ThemedText themeColor="textSecondary" aria-hidden>Mbps download</ThemedText>
          <QualityLabel quality={quality} />
          {unsaved ? <>
            <StatusMessage error>Result not saved.</StatusMessage>
            <View style={styles.actions}>
              <ScreenAction variant="primary" accessibilityHint="Does not run another scan"
                onPress={scan.retrySave}>Retry save</ScreenAction>
              <ScreenAction variant="destructive" onPress={scan.discardUnsaved}>Discard</ScreenAction>
            </View>
          </> : saved && <>
            {canStart && dataNotice}
            {offline && <StatusMessage>Reconnect to scan again.</StatusMessage>}
            <View style={styles.actions}>
              {canStart && <ScreenAction variant="primary" onPress={start}>Scan again</ScreenAction>}
              <Link href={{ pathname: '/measurement/[id]', params: { id: String(saved.id) } }} asChild>
                <ScreenAction>Details</ScreenAction>
              </Link>
            </View>
          </>}
        </View>
      ) : (
        <View style={[styles.focus, styles.center]}>
          {error ? <>
            <StatusMessage error>{error}</StatusMessage>
            <ScreenAction centered onPress={reload}>Retry</ScreenAction>
          </> : loading ? <StatusMessage>Loading saved tests…</StatusMessage> : offline ? <>
            <AppIcon name="offline" color={theme.accent} size={32} />
            <ThemedText type="sectionTitle" accessibilityRole="header" accessibilityLiveRegion="polite">You’re offline</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
              Connect to Wi-Fi or mobile data.
            </ThemedText>
          </> : <>
            {scan.message !== '' && <StatusMessage error={scan.failed}>{scan.message}</StatusMessage>}
            {scan.showSettings && <ScreenAction centered onPress={scan.openSettings}>Open settings</ScreenAction>}
            {dataNotice}
            {scanWide || scan.failed ? <ScreenAction centered variant="primary" onPress={start}>
              {scan.failed ? 'Try again' : 'Scan'}
            </ScreenAction> : (
              <View style={[styles.orbit, { borderColor: theme.border }]}>
                <View style={[styles.innerOrbit, { borderColor: theme.backgroundSelected }]}>
                  <Pressable accessibilityRole="button" accessibilityLabel="Scan network" onPress={start}
                    style={({ pressed }) => [styles.disc, { backgroundColor: theme.primary, opacity: pressed ? 0.82 : 1 }]}>
                    <AppIcon name="scan" color={theme.onPrimary} size={30} />
                    <ThemedText type="metric" themeColor="onPrimary">Scan</ThemedText>
                  </Pressable>
                </View>
              </View>
            )}
          </>}
        </View>
      )}
      {canStart && (
        <View style={styles.nameSlot}>
          {nameVisible ? <LocationNameField value={locationName} onChangeText={setLocationName} editable />
            : <ScreenAction centered onPress={() => setNameVisible(true)}>Name this spot</ScreenAction>}
        </View>
      )}
      {best ? (
        <View style={styles.best}>
          <ThemedText type="smallBold" themeColor="textSecondary">Best spot tested</ThemedText>
          <Link href={{ pathname: '/map', params: { measurementId: String(best.id) } }} asChild>
            <Pressable accessibilityRole="link" accessibilityHint="Opens the saved test in Explore"
              style={({ pressed }) => [styles.bestRow, {
                backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement,
              }]}>
              <View style={[styles.pin, { backgroundColor: theme.backgroundSelected }]}>
                <AppIcon name="place" color={theme.accent} size={18} />
              </View>
              <View style={styles.place}>
                <ThemedText type="smallBold">{measurementLocation(best)}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {measurementDay(best.timestamp)}, {measurementTime(best.timestamp)}
                  {best.method !== SCAN.method ? ' · Legacy test' : ''}
                </ThemedText>
                {stackBest && <ThemedText type="smallBold">{best.download_speed.toFixed(1)} Mbps</ThemedText>}
              </View>
              {!stackBest && <ThemedText type="smallBold">{best.download_speed.toFixed(1)} Mbps</ThemedText>}
              <AppIcon name="next" color={theme.textSecondary} size={18} />
            </Pressable>
          </Link>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  connection: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  shrink: { flexShrink: 1 },
  focus: { flexGrow: 1, justifyContent: 'center', gap: 10, paddingVertical: 20, minHeight: 260 },
  center: { alignItems: 'center' },
  centerText: { textAlign: 'center', maxWidth: 310 },
  orbit: { borderWidth: 1, padding: 10, borderRadius: 120, alignSelf: 'center' },
  innerOrbit: { borderWidth: 1, padding: 9, borderRadius: 112, alignItems: 'center' },
  disc: { width: 180, height: 180, alignItems: 'center', justifyContent: 'center', borderRadius: 90, gap: 8, padding: 12 },
  wide: { width: '100%', height: 'auto', borderRadius: 16, minHeight: 56 },
  compactNumber: { fontSize: 42, lineHeight: 48, letterSpacing: -1 },
  actions: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 8 },
  nameSlot: { marginBottom: 12 },
  best: { marginTop: 'auto', paddingTop: 8, gap: 8 },
  bestRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, minHeight: 64, borderRadius: 16 },
  pin: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  place: { flex: 1, gap: 2 },
});
