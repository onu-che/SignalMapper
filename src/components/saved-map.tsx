import { ThemedText } from '@/components/themed-text';
import type { Measurement } from '@/types/measurement';

export type SavedMapProps = {
  pins: Measurement[];
  selected?: Measurement;
  onSelect: (id: number) => void;
  overviewRevision: number;
};

export default function SavedMap(_props: SavedMapProps) {
  return <ThemedText themeColor="textSecondary">The interactive map is available in the mobile app.</ThemedText>;
}
