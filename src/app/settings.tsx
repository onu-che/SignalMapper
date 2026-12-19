import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Switch, View } from 'react-native';

import { useQualityColors } from '@/components/quality-label';
import { Screen, Section } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { useMeasurements } from '@/hooks/use-measurements';
import { useTheme } from '@/hooks/use-theme';
import { getScanHaptics, setScanHaptics } from '@/services/scan-haptics';

export default function SettingsScreen() {
  const colors = useTheme();
  const qualityColors = useQualityColors();
  const { records, loading, error, clear } = useMeasurements();
  const hapticsAvailable = Platform.OS === 'android' || Platform.OS === 'ios';
  const [haptics, setHaptics] = useState<boolean | null>(null);
  const [hapticsError, setHapticsError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [updating, setUpdating] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearMessage, setClearMessage] = useState('');
  const updatingRef = useRef(false);
  const clearingRef = useRef(false);

  useEffect(() => {
    if (!hapticsAvailable) return;
    let active = true;
    getScanHaptics().then((enabled) => {
      if (active) setHaptics(enabled);
    }).catch(() => {
      if (active) setHapticsError('Could not load the haptic preference.');
    });
    return () => { active = false; };
  }, [hapticsAvailable, loadAttempt]);

  async function changeHaptics(enabled: boolean) {
    if (updatingRef.current || haptics === null) return;
    updatingRef.current = true;
    setUpdating(true);
    setHapticsError('');
    try {
      await setScanHaptics(enabled);
      setHaptics(enabled);
    } catch {
      setHapticsError('Could not change haptics. Your previous preference was kept.');
    } finally {
      updatingRef.current = false;
      setUpdating(false);
    }
  }

  async function confirmClear() {
    if (clearingRef.current || !records.length || loading || error) return;
    clearingRef.current = true;
    setClearing(true);
    setClearMessage('');
    try {
      await clear();
      setConfirming(false);
      setClearMessage('Saved measurements cleared.');
    } catch {
      setClearMessage('Could not clear history. Your measurements were kept. Try again.');
    } finally {
      clearingRef.current = false;
      setClearing(false);
    }
  }

  const canClear = !!records.length && !loading && !error && !clearing;
  return (
    <Screen title="Settings" subtitle="Simple, local and in your control.">
      {hapticsAvailable && <Section title="Feedback">
        <View style={styles.switchRow}>
          <View style={styles.switchCopy}>
            <ThemedText>Completion haptics</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">Feel a tap when a scan is saved.</ThemedText>
          </View>
          <Switch
            accessibilityLabel="Completion haptics"
            accessibilityHint="Feels a tap after a successful save"
            disabled={haptics === null || updating}
            value={haptics === true}
            onValueChange={changeHaptics}
            trackColor={{ true: colors.accent }}
          />
        </View>
        {hapticsError ? <ThemedText type="small" accessibilityLiveRegion="polite">{hapticsError}</ThemedText> : null}
        {haptics === null && hapticsError ? <Pressable accessibilityRole="button" style={styles.action} onPress={() => {
          setHapticsError('');
          setLoadAttempt((attempt) => attempt + 1);
        }}>
          <ThemedText type="smallBold" themeColor="accent">Retry loading preference</ThemedText>
        </Pressable> : null}
      </Section>}
      <Section title="Saved history">
        <ThemedText type="small" themeColor="textSecondary">
          {error ? 'Saved measurements are unavailable.' : loading ? 'Loading saved measurements…'
            : records.length === 0 ? 'No saved measurements.' : `${records.length} saved ${records.length === 1 ? 'measurement' : 'measurements'} on this device.`}
        </ThemedText>
        {confirming && records.length > 0 ? <>
          <ThemedText accessibilityLiveRegion="polite">Delete all saved measurements? This cannot be undone.</ThemedText>
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" disabled={clearing} style={styles.action} onPress={() => {
              setConfirming(false);
              setClearMessage('');
            }}>
              <ThemedText type="smallBold" themeColor="accent">Keep history</ThemedText>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={!canClear} style={styles.action} onPress={confirmClear}>
              <ThemedText type="smallBold" style={{ color: qualityColors.Poor }}>{clearing ? 'Clearing…' : 'Delete all measurements'}</ThemedText>
            </Pressable>
          </View>
        </> : canClear ? <Pressable accessibilityRole="button" style={styles.action} onPress={() => {
          setClearMessage('');
          setConfirming(true);
        }}>
          <ThemedText type="smallBold" style={{ color: qualityColors.Poor }}>Clear history</ThemedText>
        </Pressable> : null}
        {clearMessage ? <ThemedText type="small" accessibilityLiveRegion="polite">{clearMessage}</ThemedText> : null}
      </Section>
      <Section title="About measurements">
        <ThemedText themeColor="textSecondary">Download speed and HTTP latency describe experienced internet performance, not radio signal strength. Results depend on the test server and conditions at the time.</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">Scans select a regional test server and adapt the download size. The 20 MB payload cap includes warm-up data and failed attempts; network overhead is additional. HTTP response latency is not ICMP ping. Results need not match FAST or Speedtest.</ThemedText>
      </Section>
      <Section title="Privacy">
        <ThemedText themeColor="textSecondary">The app is designed to keep saved measurements and coordinates on your device. No account or cloud sync.</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">OVHcloud receives normal request metadata such as your IP address, but not your coordinates. Opening Map sends map tile requests for the area you view.</ThemedText>
      </Section>
      <Section title="SignalMapper">
        <ThemedText themeColor="textSecondary">IFT403 · Mobile and Pervasive Computing</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">Version 1.0.0</ThemedText>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  switchCopy: { flex: 1, gap: 4 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 },
  action: { minHeight: 48, justifyContent: 'center', paddingVertical: 10 },
});
