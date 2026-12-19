import { Link } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ScreenProps = PropsWithChildren<{
  title?: string;
  brand?: boolean;
  immersive?: boolean;
  scroll?: boolean;
}>;

export function Screen({ title, brand, immersive, scroll = true, children }: ScreenProps) {
  const colors = useTheme();
  const { width } = useWindowDimensions();
  const gutter = width < 360 ? Spacing.three : Spacing.four;
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}
      edges={title || brand ? ['top', 'left', 'right'] : ['left', 'right', 'bottom']}>
      {(title || brand) && (
        <View style={[styles.header, { paddingStart: gutter, paddingEnd: gutter - 8 }]}>
          {brand ? <View style={styles.lockup}>
            <Image source={require('../../assets/images/brand-mark.png')} style={styles.logo}
              fadeDuration={0} accessible={false} importantForAccessibility="no" />
            <ThemedText type="smallBold" style={styles.shrink}>SignalMapper</ThemedText>
          </View> : <ThemedText type="screenTitle" accessibilityRole="header" style={styles.shrink}>{title}</ThemedText>}
          <Link href="/settings" asChild>
            <Pressable accessibilityRole="button" accessibilityLabel="Settings"
              style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: colors.backgroundSelected }]}>
              <AppIcon name="settings" />
            </Pressable>
          </Link>
        </View>
      )}
      {scroll ? (
        <ScrollView style={styles.screen} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
          contentContainerStyle={immersive ? styles.immersive : [styles.content, { paddingHorizontal: gutter }]}>
          {children}
        </ScrollView>
      ) : <View style={styles.screen}>{children}</View>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, width: '100%', maxWidth: 680, alignSelf: 'center', paddingTop: 12, paddingBottom: 20 },
  immersive: { flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 60,
    width: '100%', maxWidth: 680, alignSelf: 'center' },
  lockup: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  shrink: { flexShrink: 1 },
  logo: { width: 30, height: 30, borderRadius: 8 },
  iconButton: { minWidth: 48, minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
