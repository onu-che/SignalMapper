import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

export function Screen({ title, subtitle, children }: PropsWithChildren<{ title: string; subtitle: string }>) {
  const colors = useTheme();
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <ThemedText accessibilityRole="header" style={styles.title}>{title}</ThemedText>
          <ThemedText themeColor="textSecondary">{subtitle}</ThemedText>
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Section({ title, children }: PropsWithChildren<{ title: string }>) {
  const colors = useTheme();
  return (
    <View style={[styles.section, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
      <ThemedText accessibilityRole="header" style={styles.sectionTitle}>{title}</ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 24, paddingBottom: 40, gap: 24, width: '100%', maxWidth: 640, alignSelf: 'center' },
  heading: { gap: 8, paddingVertical: 16 },
  title: { fontSize: 32, lineHeight: 40, fontWeight: '700', letterSpacing: -0.8 },
  section: { padding: 20, borderWidth: 1, borderRadius: 16, gap: 12 },
  sectionTitle: { fontSize: 18, lineHeight: 26, fontWeight: '700' },
});
