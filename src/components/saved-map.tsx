import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ScreenAction } from '@/components/screen-action';
import { StatusMessage } from '@/components/status-message';
import type { Measurement } from '@/types/measurement';

export type SavedMapProps = {
  pins: Measurement[];
  selected?: Measurement;
  onSelect: (id: number) => void;
  onFitAll: () => void;
  compact?: boolean;
};

export default function SavedMap(_props: SavedMapProps) {
  return (
    <View style={styles.fallback}>
      <StatusMessage>Map available in the mobile app.</StatusMessage>
      <Link href="/history" asChild><ScreenAction centered>View history</ScreenAction></Link>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { flex: 1, minHeight: 300, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 8 },
});
