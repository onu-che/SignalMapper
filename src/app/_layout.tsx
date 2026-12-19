import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { MeasurementsProvider } from '@/hooks/use-measurements';
import { useTheme } from '@/hooks/use-theme';

export const unstable_settings = { initialRouteName: '(tabs)' };

export default function RootLayout() {
  const dark = useColorScheme() === 'dark';
  const colors = useTheme();
  const base = dark ? DarkTheme : DefaultTheme;
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);
  return (
    <ThemeProvider value={{ ...base, colors: {
      ...base.colors, background: colors.background, card: colors.background, text: colors.text,
      border: colors.border, primary: colors.accent, notification: colors.danger,
    } }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <MeasurementsProvider>
        <Stack screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.background },
        }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
          <Stack.Screen name="measurement/[id]" options={{ title: 'Measurement' }} />
        </Stack>
      </MeasurementsProvider>
    </ThemeProvider>
  );
}
