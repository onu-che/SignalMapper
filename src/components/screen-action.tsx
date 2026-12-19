import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

type Props = Omit<ComponentProps<typeof Pressable>, 'children' | 'style'> & {
  children: string;
  variant?: 'text' | 'tonal' | 'primary' | 'destructive';
  centered?: boolean;
};

export function ScreenAction({ children, variant = 'text', centered, disabled, accessibilityState, ...props }: Props) {
  const colors = useTheme();
  const tonal = variant === 'tonal';
  const primary = variant === 'primary' && !disabled;
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      disabled={disabled}
      accessibilityState={{ ...accessibilityState, disabled: !!disabled }}
      style={({ pressed }) => [
        styles.action, tonal && styles.tonal,
        centered && styles.centered,
        (pressed || tonal) && { backgroundColor: pressed && tonal ? colors.border : colors.backgroundSelected },
        primary && { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <ThemedText type="smallBold" style={styles.label}
        themeColor={disabled ? 'textSecondary' : primary ? 'onPrimary' : variant === 'destructive' ? 'danger' : 'accent'}>
        {children}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  action: {
    minHeight: 48,
    minWidth: 48,
    maxWidth: '100%',
    flexShrink: 1,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 12,
  },
  tonal: { alignSelf: 'stretch', alignItems: 'center', minHeight: 52, paddingHorizontal: 16 },
  centered: { alignSelf: 'center' },
  label: { textAlign: 'center' },
});
