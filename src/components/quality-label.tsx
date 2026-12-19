import { StyleSheet, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { Quality } from '@/utils/quality';

const qualityIcons = { Good: 'good', Moderate: 'moderate', Poor: 'poor' } as const;

export function useQualityColors() {
  const theme = useTheme();
  return { Good: theme.good, Moderate: theme.moderate, Poor: theme.danger };
}

export function QualityLabel({ quality }: { quality: Quality }) {
  const colors = useQualityColors();
  return (
    <View style={styles.label}>
      <AppIcon name={qualityIcons[quality]} color={colors[quality]} size={16} />
      <ThemedText type="smallBold" accessibilityLabel={`Quality: ${quality}`}
        style={{ color: colors[quality], flexShrink: 1 }}>{quality}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
