import { Screen, Section } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';

export default function MapScreen() {
  return (
    <Screen title="Map" subtitle="Your tested locations, in one place.">
      <Section title="No locations yet">
        <ThemedText themeColor="textSecondary">Saved measurements will appear as map markers, with their quality and test time.</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">Map display will be connected after scanning and saving are ready. No location permission is needed to browse saved records.</ThemedText>
      </Section>
    </Screen>
  );
}
