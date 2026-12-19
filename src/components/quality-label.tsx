import { useColorScheme } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { Quality } from '@/utils/quality';

const qualityColors = {
  light: { Good: '#176B39', Moderate: '#875600', Poor: '#B42332' },
  dark: { Good: '#81DBA3', Moderate: '#F2C565', Poor: '#FFA0A8' },
};

export function useQualityColors() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return qualityColors[scheme];
}

export function QualityLabel({ quality }: { quality: Quality }) {
  const colors = useQualityColors();
  return <ThemedText style={{ color: colors[quality], fontWeight: '700' }}>Quality: {quality}</ThemedText>;
}
