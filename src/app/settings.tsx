import { Screen, Section } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';

export default function SettingsScreen() {
  return (
    <Screen title="Settings" subtitle="Simple, local and in your control.">
      <Section title="About measurements">
        <ThemedText themeColor="textSecondary">Download speed and HTTP latency describe experienced internet performance, not radio signal strength. Results depend on the test server and conditions at the time.</ThemedText>
      </Section>
      <Section title="Privacy">
        <ThemedText themeColor="textSecondary">The app is designed to keep saved measurements and coordinates on your device. No account or cloud sync.</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">Network tests use OVHcloud, which receives normal request metadata such as your IP address, but not your coordinates. Map providers may receive map requests when maps are enabled.</ThemedText>
      </Section>
      <Section title="SignalMapper">
        <ThemedText themeColor="textSecondary">IFT403 · Mobile and Pervasive Computing</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">Version 1.0.0 · Network test preview</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">Haptic feedback and history controls will be added with saved measurements.</ThemedText>
      </Section>
    </Screen>
  );
}
