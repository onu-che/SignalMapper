import { Link, router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { MeasurementDetails } from '@/components/measurement-details';
import { useQualityColors } from '@/components/quality-label';
import SavedMap from '@/components/saved-map';
import { Screen, Section } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { useMeasurements } from '@/hooks/use-measurements';
import type { Measurement } from '@/types/measurement';

const qualities = ['Good', 'Moderate', 'Poor'] as const;

function pinKey(record: Measurement) {
  return `${record.latitude},${record.longitude}`;
}

function selectMeasurement(id: number) {
  router.setParams({ measurementId: String(id) });
}

export default function MapScreen() {
  const { records, loading, error, reload } = useMeasurements();
  const colors = useQualityColors();
  const focused = useIsFocused();
  const { measurementId } = useLocalSearchParams<{ measurementId?: string }>();
  const [overviewRevision, setOverviewRevision] = useState(0);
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

  return (
    <Screen title="Map" subtitle="Explore your saved connection tests.">
      {error ? <Section title="Saved locations unavailable">
        <ThemedText>{error}</ThemedText>
        <Pressable accessibilityRole="button" onPress={reload} style={styles.action}>
          <ThemedText type="smallBold" themeColor="accent">Retry</ThemedText>
        </Pressable>
      </Section> : !pins.length ? <Section title={loading ? 'Loading locations…' : 'No tested locations yet'}>
        {!loading && <Link href="/" asChild>
          <Pressable style={styles.action}>
            <ThemedText type="smallBold" themeColor="accent">Go to Scan network</ThemedText>
          </Pressable>
        </Link>}
      </Section> : <>
        <View style={styles.mapGroup}>
          {focused && <SavedMap pins={pins} selected={selected} onSelect={selectMeasurement} overviewRevision={overviewRevision} />}
          {Platform.OS !== 'web' && <View style={styles.legend} accessibilityLabel="Map quality legend">
            {qualities.map((quality) => (
              <View key={quality} style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: colors[quality] }]} />
                <ThemedText type="small">{quality}</ThemedText>
              </View>
            ))}
          </View>}
          <View style={styles.controls}>
            {Platform.OS !== 'web' && <Pressable accessibilityRole="button" style={styles.action} onPress={() => {
              router.setParams({ measurementId: '' });
              setOverviewRevision((value) => value + 1);
            }}>
              <ThemedText type="smallBold" themeColor="accent">Fit all pins</ThemedText>
            </Pressable>}
            <Link href="/history" asChild>
              <Pressable style={styles.action}>
                <ThemedText type="smallBold" themeColor="accent">View history</ThemedText>
              </Pressable>
            </Link>
          </View>
        </View>
        {selected ? <Section title={selected.location_name ?? 'Selected test'}>
          <MeasurementDetails record={selected} />
          {testsAtPin.length > 1 && <>
            <ThemedText type="small" themeColor="textSecondary">Test {selectedIndex + 1} of {testsAtPin.length} at this pin, newest first.</ThemedText>
            <View style={styles.controls}>
              {selectedIndex > 0 && <Pressable accessibilityRole="button" style={styles.action}
                onPress={() => selectMeasurement(testsAtPin[selectedIndex - 1].id)}>
                <ThemedText type="smallBold" themeColor="accent">Newer test</ThemedText>
              </Pressable>}
              {selectedIndex < testsAtPin.length - 1 && <Pressable accessibilityRole="button" style={styles.action}
                onPress={() => selectMeasurement(testsAtPin[selectedIndex + 1].id)}>
                <ThemedText type="smallBold" themeColor="accent">Older test</ThemedText>
              </Pressable>}
            </View>
          </>}
        </Section> : Platform.OS !== 'web' && <ThemedText themeColor="textSecondary">Tap a pin to see the test. Shared pins show the latest test at those coordinates first.</ThemedText>}
      </>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  mapGroup: { gap: 12 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 },
  action: { minHeight: 48, justifyContent: 'center', paddingVertical: 10 },
});
