import { ThemedText } from '@/components/themed-text';

export function StatusMessage({ children, error = false }: { children: string; error?: boolean }) {
  return (
    <ThemedText accessibilityLiveRegion="polite" type="small" themeColor={error ? 'danger' : 'textSecondary'}>
      {children}
    </ThemedText>
  );
}
