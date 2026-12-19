import * as Network from 'expo-network';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { measurementLocation } from '@/components/measurement-details';
import { useQualityColors } from '@/components/quality-label';
import type { SavedMapProps } from '@/components/saved-map';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { isOffline } from '@/utils/measurement';

const edgePadding = { top: 44, bottom: 44, left: 44, right: 44 };
const neighborhood = { latitudeDelta: 0.012, longitudeDelta: 0.012 };

export default function SavedMap({ pins, selected, onSelect, overviewRevision }: SavedMapProps) {
  const colors = useTheme();
  const qualityColors = useQualityColors();
  const connection = Network.useNetworkState();
  const map = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const [laidOut, setLaidOut] = useState(false);
  const [tilesLoaded, setTilesLoaded] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!laidOut || !ready || !pins.length) return;
    const target = selected ?? (pins.length === 1 ? pins[0] : undefined);
    if (target) {
      const { latitude, longitude } = target;
      map.current?.animateToRegion({ latitude, longitude, ...neighborhood }, 0);
    } else {
      map.current?.fitToCoordinates(pins.map(({ latitude, longitude }) => ({ latitude, longitude })), {
        animated: false, edgePadding,
      });
    }
  }, [laidOut, ready, pins, selected, overviewRevision]);

  useEffect(() => {
    // Android exposes tile completion; Apple Maps does not expose that event.
    const loaded = Platform.OS === 'android' ? tilesLoaded : ready;
    if (loaded) return;
    const timer = setTimeout(() => setSlow(true), 8_000);
    return () => clearTimeout(timer);
  }, [ready, tilesLoaded]);

  const first = selected ?? pins[0];
  const loaded = Platform.OS === 'android' ? tilesLoaded : ready;
  return (
    <>
      <View style={[styles.frame, { borderColor: colors.border, backgroundColor: colors.backgroundElement }]}
        onLayout={() => setLaidOut(true)}>
        <MapView
          ref={map}
          style={StyleSheet.absoluteFill}
          initialRegion={{ latitude: first.latitude, longitude: first.longitude, ...neighborhood }}
          onMapReady={() => setReady(true)}
          onMapLoaded={() => setTilesLoaded(true)}
          moveOnMarkerPress={false}
          pitchEnabled={false}
          rotateEnabled={false}
          toolbarEnabled={false}
        >
          {pins.map((pin) => (
            <Marker
              key={`${pin.latitude},${pin.longitude}`}
              identifier={String(pin.id)}
              coordinate={{ latitude: pin.latitude, longitude: pin.longitude }}
              pinColor={qualityColors[pin.quality]}
              title={measurementLocation(pin)}
              description={`${pin.quality} · ${pin.download_speed.toFixed(2)} Mbps · ${pin.latency.toFixed(0)} ms HTTP latency`}
              onPress={() => onSelect(pin.id)}
              zIndex={selected?.id === pin.id ? 1 : 0}
            />
          ))}
        </MapView>
      </View>
      {isOffline(connection) || (slow && !loaded) ? (
        <ThemedText accessibilityLiveRegion="polite" type="small" themeColor="textSecondary">
          {isOffline(connection) ? 'You’re offline. Map tiles may be unavailable.' : 'Map tiles are taking longer than expected.'}
          {' Saved measurements are still available in History.'}
        </ThemedText>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  frame: { height: 320, borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
});
