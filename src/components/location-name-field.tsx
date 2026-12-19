import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, TextInput, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

export function LocationNameField({ value, onChangeText, editable }: {
  value: string; onChangeText: (value: string) => void; editable: boolean;
}) {
  const colors = useTheme();
  const [focused, setFocused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [progress] = useState(() => new Animated.Value(value ? 1 : 0));
  useEffect(() => {
    let mounted = true;
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduced(enabled);
    }).catch(() => {});
    return () => { mounted = false; listener.remove(); };
  }, []);
  useEffect(() => {
    progress.stopAnimation();
    const target = focused || value.length > 0 ? 1 : 0;
    if (reduced) { progress.setValue(target); return; }
    const animation = Animated.timing(progress, { toValue: target, duration: 160, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [focused, value, reduced, progress]);
  return (
    <View style={[styles.field, { borderColor: colors.border, opacity: editable ? 1 : 0.65 }]}>
      <Animated.Text accessible={false} pointerEvents="none"
        style={[styles.label, { color: colors.textSecondary, transform: [
          { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }) },
          { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.85] }) },
        ] }]}>
        Location name (optional)
      </Animated.Text>
      <TextInput accessibilityLabel="Location name (optional)" value={value} onChangeText={onChangeText}
        editable={editable} maxLength={80} autoCapitalize="sentences" autoCorrect returnKeyType="done"
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={[styles.input, { color: colors.text }]} />
      <Animated.View pointerEvents="none" style={[styles.underline, {
        backgroundColor: colors.accent, opacity: 0.5, transform: [{ scaleX: progress }],
      }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { borderBottomWidth: 1, minHeight: 72, justifyContent: 'center' },
  label: { position: 'absolute', left: 0, top: 25, fontSize: 16 },
  input: { fontSize: 16, minHeight: 72, paddingTop: 30, paddingBottom: 8, paddingHorizontal: 0 },
  underline: { position: 'absolute', bottom: 0, height: 2, width: '100%' },
});
