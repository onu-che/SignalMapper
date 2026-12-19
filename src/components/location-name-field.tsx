import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

export function LocationNameField({ value, onChangeText, editable }: {
  value: string; onChangeText: (value: string) => void; editable: boolean;
}) {
  const colors = useTheme();
  const { fontScale, width } = useWindowDimensions();
  // On narrow screens or with larger text, reserve real space for a wrapping label.
  const stacked = fontScale > 1.15 || width < 340;
  const [focused, setFocused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [progress] = useState(() => new Animated.Value(value ? 1 : 0));
  useEffect(() => {
    let mounted = true;
    let changed = false;
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      changed = true;
      setReduced(enabled);
    });
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted && !changed) setReduced(enabled);
    }).catch(() => {});
    return () => { mounted = false; listener.remove(); };
  }, []);
  const floating = focused || value.length > 0;
  useEffect(() => {
    progress.stopAnimation();
    const target = floating ? 1 : 0;
    if (reduced || stacked) { progress.setValue(target); return; }
    const animation = Animated.timing(progress, { toValue: target, duration: 160, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [floating, reduced, stacked, progress]);
  return (
    <View style={[styles.field, { borderColor: colors.textSecondary }]}>
      <Animated.Text accessible={false} importantForAccessibility="no" pointerEvents="none"
        style={[styles.label, { color: focused ? colors.accent : colors.textSecondary },
          !stacked && [styles.floatingLabel, { transform: [
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -18] }) },
          ] }],
        ]}>
        Place name (optional)
      </Animated.Text>
      <TextInput accessibilityLabel="Place name (optional)" value={value} onChangeText={onChangeText}
        accessibilityState={{ disabled: !editable }}
        editable={editable} maxLength={80} autoCapitalize="sentences" autoCorrect returnKeyType="done"
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        underlineColorAndroid="transparent" selectionColor={colors.accent}
        style={[styles.input, !stacked && styles.floatingInput, { color: editable ? colors.text : colors.textSecondary }]} />
      {stacked ? focused && <View pointerEvents="none" style={[styles.underline, { backgroundColor: colors.accent }]} /> :
        <Animated.View pointerEvents="none" style={[styles.underline, {
          backgroundColor: colors.accent, transform: [{ scaleX: progress }],
        }]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { borderBottomWidth: 1 },
  label: { fontSize: 16 },
  floatingLabel: { position: 'absolute', start: 0, top: 23 },
  input: { fontSize: 16, minHeight: 48, paddingVertical: 8, paddingHorizontal: 0 },
  floatingInput: { minHeight: 64, paddingTop: 28 },
  underline: { position: 'absolute', bottom: 0, height: 2, width: '100%', opacity: 0.85 },
});
