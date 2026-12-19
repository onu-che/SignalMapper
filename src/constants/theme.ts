/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#241E24',
    background: '#FBF5EF',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#F3DFD4',
    textSecondary: '#655C66',
    accent: '#A3452E',
    primary: '#A3452E',
    onPrimary: '#FFF7F0',
    good: '#226347',
    moderate: '#805100',
    danger: '#A12D3A',
    border: '#DED2CC',
  },
  dark: {
    text: '#F8F0E8',
    background: '#121623',
    backgroundElement: '#1B2030',
    backgroundSelected: '#402A32',
    textSecondary: '#B9BECC',
    accent: '#F2A486',
    primary: '#E88E6C',
    onPrimary: '#271913',
    good: '#8ED9B3',
    moderate: '#F2C77C',
    danger: '#FFA8AB',
    border: '#303545',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
