import { Link, router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { QualityLabel } from '@/components/quality-label';
import SavedMap from '@/components/saved-map';
import { Screen } from '@/components/screen';
import { ScreenAction } from '@/components/screen-action';
import { StatusMessage } from '@/components/status-message';
import { ThemedText } from '@/components/themed-text';
import { SCAN } from '@/constants/scan';
import { useMeasurements } from '@/hooks/use-measurements';
import { useTheme } from '@/hooks/use-theme';
import type { Measurement } from '@/types/measurement';
import { measurementDay, measurementLocation, measurementTime } from '@/utils/measurement-display';

function pinKey(record: Measurement) {
  return `${record.latitude},${record.longitude}`;
}

function selectMeasurement(id: number) {
  router.setParams({ measurementId: String(id) });
}

export default function ExploreScreen() {
  const { records, loading, error, reload } = useMeasurements();
  const theme = useTheme();
  const focused = useIsFocused();
  const { height, fontScale } = useWindowDimensions();
  const { measurementId } = useLocalSearchParams<{ measurementId?: string }>();
  const selected = records.find((record) => String(record.id) === measurementId);
  const groups = useMemo(() => {
    const locations = new Map<string, Measurement[]>();
    for (const record of records) {
      const key = pinKey(record);
      const group = locations.get(key);
      if (group) group.push(record);
      else locations.set(key, [record]);
    }
    return locations;
  }, [records]);
  const pins = useMemo(() => Array.from(groups, ([key, group]) =>
    selected && key === pinKey(selected) ? selected : group[0]), [groups, selected]);
  const testsAtPin = selected ? groups.get(pinKey(selected)) ?? [] : [];
  const selectedIndex = selected ? testsAtPin.indexOf(selected) : -1;
  const compact = fontScale >= 1.35 || height < 620;

  useEffect(() => {
    if (Platform.OS !== 'web' && focused && selected) {
      AccessibilityInfo.announceForAccessibility(
        `Selected ${measurementLocation(selected)}. ${selected.download_speed.toFixed(1)} Mbps. Quality: ${selected.quality}.`,
      );
    }
  }, [focused, selected]);

  if (!pins.length || error) {
    return (
      <Screen title="Explore">
        <View style={styles.state}>
          {error ? <>
            <StatusMessage error>{error}</StatusMessage>
            <ScreenAction onPress={reload}>Retry</ScreenAction>
          </> : loading ? <StatusMessage>Loading spots…</StatusMessage> : <>
            <ThemedText type="sectionTitle">No tested spots</ThemedText>
            <Link href="/" asChild><ScreenAction>Go to Scan</ScreenAction></Link>
          </>}
        </View>
      </Screen>
    );
  }

  return (
    <Screen title="Explore" immersive scroll={compact}>
      <SavedMap pins={pins} selected={selected} onSelect={selectMeasurement} compact={compact}
        onFitAll={() => router.setParams({ measurementId: '' })} />
      <View style={[styles.panel, { backgroundColor: theme.background }]}>
        {selected ? <>
          <View style={styles.panelRow}>
            <ThemedText type="sectionTitle" accessibilityRole="header" style={styles.place}>
              {measurementLocation(selected)}
            </ThemedText>
            <ThemedText type="smallBold">{selected.download_speed.toFixed(1)} Mbps</ThemedText>
          </View>
          <View style={styles.panelRow}>
            <View style={styles.place}>
              <QualityLabel quality={selected.quality} />
              <ThemedText type="small" themeColor="textSecondary">
                {measurementDay(selected.timestamp)}, {measurementTime(selected.timestamp)}
                {selected.method !== SCAN.method ? ' · Legacy test' : ''}
              </ThemedText>
            </View>
            <Link href={{ pathname: '/measurement/[id]', params: { id: String(selected.id) } }} asChild>
              <ScreenAction>Details</ScreenAction>
            </Link>
          </View>
          {testsAtPin.length > 1 && <View style={styles.panelRow}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.place}>
              Test {selectedIndex + 1} of {testsAtPin.length}
            </ThemedText>
            {selectedIndex > 0 && <ScreenAction onPress={() => selectMeasurement(testsAtPin[selectedIndex - 1].id)}>Newer</ScreenAction>}
            {selectedIndex < testsAtPin.length - 1 && <ScreenAction onPress={() => selectMeasurement(testsAtPin[selectedIndex + 1].id)}>Older</ScreenAction>}
          </View>}
        </> : (
          <View style={styles.legend}>
            <QualityLabel quality="Good" /><QualityLabel quality="Moderate" /><QualityLabel quality="Poor" />
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  state: { gap: 8, marginTop: 16 },
  panel: { paddingHorizontal: 20, paddingVertical: 12, gap: 4 },
  panelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    flexWrap: 'wrap', columnGap: 12, rowGap: 2 },
  place: { flex: 1, minWidth: 110, gap: 4 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
