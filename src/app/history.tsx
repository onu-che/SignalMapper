import { Screen, Section } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';

export default function HistoryScreen() {
  return (
    <Screen title="History" subtitle="A record of where you connected.">
      <Section title="No measurements yet">
        <ThemedText themeColor="textSecondary">Your successful scans will appear here, newest first, with download speed, HTTP latency and location.</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">Only real, completed measurements will be saved.</ThemedText>
      </Section>
    </Screen>
  );
}
