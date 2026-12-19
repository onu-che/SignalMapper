import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

const symbols = {
  settings: { ios: 'gearshape', android: 'settings', web: 'settings' },
  scan: { ios: 'waveform', android: 'graphic_eq', web: 'graphic_eq' },
  wifi: { ios: 'wifi', android: 'wifi', web: 'wifi' },
  cellular: { ios: 'antenna.radiowaves.left.and.right', android: 'signal_cellular_alt', web: 'signal_cellular_alt' },
  offline: { ios: 'wifi.slash', android: 'wifi_off', web: 'wifi_off' },
  place: { ios: 'mappin', android: 'location_on', web: 'location_on' },
  next: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  expand: { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' },
  collapse: { ios: 'chevron.up', android: 'expand_less', web: 'expand_less' },
  good: { ios: 'checkmark.circle', android: 'check_circle', web: 'check_circle' },
  moderate: { ios: 'minus.circle', android: 'remove_circle', web: 'remove_circle' },
  poor: { ios: 'exclamationmark.circle', android: 'error', web: 'error' },
} as const satisfies Record<string, SymbolViewProps['name']>;

export function AppIcon({ name, color, size = 22 }: {
  name: keyof typeof symbols;
  color?: ColorValue;
  size?: number;
}) {
  const theme = useTheme();
  return <SymbolView name={symbols[name]} size={size} tintColor={color ?? theme.text}
    accessible={false} importantForAccessibility="no" aria-hidden />;
}
