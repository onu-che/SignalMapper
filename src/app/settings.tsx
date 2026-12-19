import { type PropsWithChildren, useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Switch, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { Screen } from '@/components/screen';
import { ScreenAction } from '@/components/screen-action';
import { StatusMessage } from '@/components/status-message';
import { ThemedText } from '@/components/themed-text';
import { useMeasurements } from '@/hooks/use-measurements';
import { useTheme } from '@/hooks/use-theme';
import { getScanHaptics, setScanHaptics } from '@/services/scan-haptics';

export default function SettingsScreen() {
  const colors = useTheme();
  const { records, loading, error, reload, clear } = useMeasurements();
  const hapticsAvailable = Platform.OS === 'android' || Platform.OS === 'ios';
  const [haptics, setHaptics] = useState<boolean | null>(null);
  const [hapticsError, setHapticsError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [updating, setUpdating] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearFailed, setClearFailed] = useState(false);
  const [cleared, setCleared] = useState(false);
  const updatingRef = useRef(false);
  const clearingRef = useRef(false);

  useEffect(() => {
    if (!hapticsAvailable) return;
    let active = true;
    getScanHaptics().then((enabled) => {
      if (active) setHaptics(enabled);
    }).catch(() => {
      if (active) setHapticsError('Couldn’t load the vibration setting.');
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
      setHapticsError('Couldn’t change the vibration setting.');
    } finally {
      updatingRef.current = false;
      setUpdating(false);
    }
  }

  async function confirmClear() {
    if (clearingRef.current || !records.length || loading || error) return;
    clearingRef.current = true;
    setClearing(true);
    setClearFailed(false);
    setCleared(false);
    try {
      await clear();
      setCleared(true);
    } catch {
      setClearFailed(true);
    } finally {
      clearingRef.current = false;
      setClearing(false);
    }
  }

  const canClear = !!records.length && !loading && !error && !clearing;
  return (
    <Screen>
      {hapticsAvailable && <View style={styles.group}>
        <View style={styles.switchRow}>
          <View style={styles.switchCopy}>
            <ThemedText>Vibrate on save</ThemedText>
          </View>
          {haptics !== null && <Switch
            style={styles.switchTarget}
            accessibilityLabel="Vibrate when a scan is saved"
            accessibilityState={{ busy: updating, disabled: updating }}
            disabled={updating}
            value={haptics}
            onValueChange={changeHaptics}
            trackColor={{ true: colors.primary }}
            thumbColor={haptics ? colors.onPrimary : undefined}
          />}
        </View>
        {hapticsError ? <StatusMessage error>{hapticsError}</StatusMessage>
          : haptics === null ? <StatusMessage>Loading vibration setting…</StatusMessage>
          : updating ? <StatusMessage>Saving vibration setting…</StatusMessage> : null}
        {haptics === null && hapticsError ? <ScreenAction accessibilityLabel="Retry loading vibration setting" onPress={() => {
          setHapticsError('');
          setLoadAttempt((attempt) => attempt + 1);
        }}>Retry</ScreenAction> : null}
      </View>}
      <View style={[styles.group, styles.separated, { borderColor: colors.border }]}>
        {error ? <>
          <StatusMessage error>{error}</StatusMessage>
          <ScreenAction accessibilityLabel="Retry loading history" onPress={reload}>Retry</ScreenAction>
        </>
          : loading ? <StatusMessage>Loading saved tests…</StatusMessage>
          : records.length > 0 ? <Pressable accessibilityRole="button" disabled={!canClear}
            accessibilityState={{ disabled: !canClear, busy: clearing }}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.backgroundSelected }]}
            onPress={() => Alert.alert('Clear history?', 'This permanently deletes all saved tests.', [
              { text: 'Keep', style: 'cancel' },
              { text: 'Clear history', style: 'destructive', onPress: () => { void confirmClear(); } },
            ])}>
            <ThemedText type="smallBold" themeColor="danger" style={styles.switchCopy}>
              {clearing ? 'Clearing…' : 'Clear history'}
            </ThemedText>
            <AppIcon name="next" size={18} color={colors.textSecondary} />
          </Pressable> : !cleared && <StatusMessage>No saved tests.</StatusMessage>}
        {clearFailed && <StatusMessage error>Couldn’t clear history. Try again.</StatusMessage>}
        {cleared && !records.length && <StatusMessage>History cleared.</StatusMessage>}
      </View>
      <View style={[styles.group, styles.separated, { borderColor: colors.border }]}>
        <ThemedText type="smallBold" themeColor="accent" accessibilityRole="header">About</ThemedText>
        <SettingsDisclosure title="How scans work">
          <ThemedText type="small" themeColor="textSecondary">
            Scans measure download speed and HTTP response time, not signal strength or ping. Results vary by server and connection.
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            The 20 MB cap includes warm-up and failed attempts. Network overhead is extra.
          </ThemedText>
        </SettingsDisclosure>
        <SettingsDisclosure title="Privacy">
          <ThemedText type="small" themeColor="textSecondary">
            Saved tests and coordinates stay on this device. Location is requested only when you scan.
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            The test server sees your IP, not your coordinates. The map provider receives tile requests for the area you view.
          </ThemedText>
        </SettingsDisclosure>
        <View style={[styles.info, { borderColor: colors.border }]}>
          <ThemedText type="smallBold">SignalMapper</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">v1.0.0 · IFT403 Mobile and Pervasive Computing</ThemedText>
        </View>
      </View>
    </Screen>
  );
}

function SettingsDisclosure({ title, children }: PropsWithChildren<{ title: string }>) {
  const colors = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={[styles.disclosure, { borderColor: colors.border }]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.backgroundSelected }]}
        onPress={() => setOpen((value) => !value)}>
        <ThemedText type="smallBold" style={styles.switchCopy}>{title}</ThemedText>
        <AppIcon name={open ? 'collapse' : 'expand'} color={colors.textSecondary} size={18} />
      </Pressable>
      {open && <View style={styles.disclosureBody}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8, paddingVertical: 12 },
  separated: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 6, paddingTop: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7, minHeight: 52 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  switchCopy: { flex: 1 },
  switchTarget: { minWidth: 48, minHeight: 48 },
  disclosure: { borderBottomWidth: StyleSheet.hairlineWidth },
  disclosureBody: { gap: 8, paddingBottom: 12 },
  info: { gap: 2, paddingVertical: 8 },
});
