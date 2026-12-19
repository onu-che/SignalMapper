import { Link } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { QualityLabel } from '@/components/quality-label';
import { Screen } from '@/components/screen';
import { ScreenAction } from '@/components/screen-action';
import { StatusMessage } from '@/components/status-message';
import { ThemedText } from '@/components/themed-text';
import { SCAN } from '@/constants/scan';
import { useMeasurements } from '@/hooks/use-measurements';
import { useTheme } from '@/hooks/use-theme';
import { historyByDate, measurementLocation, measurementTime } from '@/utils/measurement-display';

export default function HistoryScreen() {
  const { records, loading, error, reload } = useMeasurements();
  const theme = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width < 340 || fontScale >= 1.35;
  return (
    <Screen title="History">
      {error ? <View style={styles.state}>
        <StatusMessage error>{error}</StatusMessage>
        <ScreenAction onPress={reload}>Retry</ScreenAction>
      </View> : loading ? <View style={styles.state}>
        <StatusMessage>Loading saved tests…</StatusMessage>
      </View> : !records.length ? <View style={styles.state}>
        <ThemedText type="sectionTitle">No saved tests</ThemedText>
        <Link href="/" asChild><ScreenAction>Go to Scan</ScreenAction></Link>
      </View> : historyByDate(records).map((group) => (
        <View key={group.key} style={styles.group}>
          <ThemedText accessibilityRole="header" type="smallBold" themeColor="accent">{group.title}</ThemedText>
          {group.records.map((record) => {
            const place = measurementLocation(record);
            const legacy = record.method !== SCAN.method;
            return (
              <Link key={record.id} href={{ pathname: '/measurement/[id]', params: { id: String(record.id) } }} asChild>
                <Pressable accessibilityRole="link"
                  accessibilityLabel={`${place}, ${measurementTime(record.timestamp)}, ${record.download_speed.toFixed(1)} megabits per second, quality ${record.quality}${legacy ? ', legacy test' : ''}`}
                  style={({ pressed }) => [styles.row, {
                    borderColor: theme.border, backgroundColor: pressed ? theme.backgroundSelected : theme.background,
                  }]}>
                  <View style={[styles.rowBody, stacked && styles.stacked]}>
                    <View style={styles.place}>
                      <ThemedText type="smallBold">{place}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {measurementTime(record.timestamp)}{legacy ? ' · Legacy test' : ''}
                      </ThemedText>
                    </View>
                    <View style={[styles.value, stacked && styles.stackedValue]}>
                      <ThemedText type="smallBold" style={styles.number}>{record.download_speed.toFixed(1)} Mbps</ThemedText>
                      <QualityLabel quality={record.quality} />
                    </View>
                  </View>
                  <AppIcon name="next" size={15} color={theme.textSecondary} />
                </Pressable>
              </Link>
            );
          })}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  state: { marginTop: 24, gap: 8 },
  group: { marginTop: 22, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 64, borderBottomWidth: StyleSheet.hairlineWidth },
  rowBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  place: { flex: 1, gap: 2 },
  value: { alignItems: 'flex-end', maxWidth: '50%' },
  stacked: { flexDirection: 'column', alignItems: 'stretch', gap: 4 },
  stackedValue: { alignItems: 'flex-start', maxWidth: '100%' },
  number: { fontVariant: ['tabular-nums'] },
});
