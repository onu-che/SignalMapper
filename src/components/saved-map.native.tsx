import * as Network from 'expo-network';
import { Link } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';

import { useQualityColors } from '@/components/quality-label';
import type { SavedMapProps } from '@/components/saved-map';
import { ScreenAction } from '@/components/screen-action';
import { StatusMessage } from '@/components/status-message';
import { ThemedText } from '@/components/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { minimumOverviewSpan, overviewCoordinates, visibleSpeedLabels } from '@/utils/map-viewport';
import { isOffline } from '@/utils/measurement';
import { measurementLocation } from '@/utils/measurement-display';

const edgePadding = { top: 40, bottom: 44, left: 36, right: 36 };

export default function SavedMap({ pins, selected, onSelect, onFitAll, compact }: SavedMapProps) {
  const colors = useTheme();
  const scheme = useColorScheme();
  const qualityColors = useQualityColors();
  const { fontScale } = useWindowDimensions();
  const connection = Network.useNetworkState();
  const map = useRef<MapView>(null);
  const framed = useRef(false);
  const [ready, setReady] = useState(false);
  const [tilesLoaded, setTilesLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [region, setRegion] = useState<Region>();
  const first = selected ?? pins[0];
  const loaded = Platform.OS === 'android' ? tilesLoaded : ready;

  useEffect(() => {
    if (!size.width || !size.height || !ready || framed.current) return;
    framed.current = true;
    if (!selected) map.current?.fitToCoordinates(overviewCoordinates(pins), { edgePadding, animated: false });
  }, [size, ready, pins, selected]);

  useEffect(() => {
    if (!selected || !ready || !size.width || !size.height) return;
    const current = map.current;
    let active = true;
    const coordinate = { latitude: selected.latitude, longitude: selected.longitude };
    void current?.pointForCoordinate(coordinate).then(({ x, y }) => {
      if (active && (x < 0 || x > size.width || y < 0 || y > size.height)) {
        current.setCamera({ center: coordinate });
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [ready, selected, size]);

  useEffect(() => {
    if (loaded) return;
    const timer = setTimeout(() => setSlow(true), 8_000);
    return () => clearTimeout(timer);
  }, [loaded]);

  const offline = isOffline(connection);
  const status = offline ? 'Offline. Map tiles may not load.'
    : !loaded ? slow ? 'Map is taking a while.' : 'Loading map…' : '';
  const labels = region && fontScale <= 1.2
    ? visibleSpeedLabels(pins, region, size.width, size.height, selected?.id) : new Set<number>();

  function fitAll() {
    onFitAll();
    map.current?.fitToCoordinates(overviewCoordinates(pins), { edgePadding, animated: false });
  }

  return (
    <View style={[styles.frame, compact && styles.compact, { backgroundColor: colors.backgroundElement }]}
      onLayout={({ nativeEvent: { layout: { width, height } } }) => {
        setSize((previous) => previous.width === width && previous.height === height ? previous : { width, height });
      }}>
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        initialRegion={{ latitude: first.latitude, longitude: first.longitude,
          latitudeDelta: minimumOverviewSpan, longitudeDelta: minimumOverviewSpan }}
        userInterfaceStyle={scheme === 'dark' ? 'dark' : 'light'}
        onMapReady={() => setReady(true)}
        onMapLoaded={() => setTilesLoaded(true)}
        onRegionChangeComplete={setRegion}
        moveOnMarkerPress={false}
        pitchEnabled={false}
        rotateEnabled={false}
        toolbarEnabled={false}
      >
        {pins.map((pin) => {
          const active = selected?.id === pin.id;
          const coordinate = { latitude: pin.latitude, longitude: pin.longitude };
          const description = `${pin.download_speed.toFixed(1)} Mbps, quality ${pin.quality}`;
          const label = labels.has(pin.id);
          // Android snapshots custom markers, so update the snapshot when its record or colours change.
          const variant = label ? `label:${pin.id}:${active}:${scheme}` : 'pin';
          return (
            <Marker
              key={`${pin.latitude},${pin.longitude}:${variant}`}
              identifier={String(pin.id)}
              coordinate={coordinate}
              anchor={label ? { x: 0.5, y: 0.5 } : undefined}
              pinColor={qualityColors[pin.quality]}
              title={measurementLocation(pin)}
              description={description}
              accessibilityLabel={`${measurementLocation(pin)}, ${description}`}
              onPress={() => onSelect(pin.id)}
              zIndex={active ? 2 : label ? 1 : 0}
              tracksViewChanges={false}
            >
              {label && (
                <View style={styles.markerTarget}>
                  <View style={[styles.mark, { backgroundColor: active ? colors.primary : colors.backgroundElement }]}>
                    <View style={[styles.dot, { backgroundColor: active ? colors.onPrimary : qualityColors[pin.quality] }]} />
                    <ThemedText type="smallBold" themeColor={active ? 'onPrimary' : 'text'} allowFontScaling={false}>
                      {pin.download_speed.toFixed(1)}
                    </ThemedText>
                  </View>
                </View>
              )}
            </Marker>
          );
        })}
      </MapView>
      {ready && <View style={[styles.fit, { backgroundColor: colors.backgroundElement }]}>
        <ScreenAction onPress={fitAll} accessibilityLabel="Fit all saved spots">Fit all</ScreenAction>
      </View>}
      {status !== '' && (
        <View style={[styles.fallback, { backgroundColor: colors.backgroundElement }]}>
          <StatusMessage>{status}</StatusMessage>
          <Link href="/history" asChild><ScreenAction centered>View history</ScreenAction></Link>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, minHeight: 240, overflow: 'hidden' },
  compact: { flex: 0, height: 360 },
  fit: { position: 'absolute', top: 12, end: 12, paddingHorizontal: 6, borderRadius: 24, elevation: 2 },
  fallback: { position: 'absolute', top: '34%', left: '8%', right: '8%', alignItems: 'center',
    gap: 4, borderRadius: 16, padding: 16 },
  markerTarget: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  mark: { flexDirection: 'row', minWidth: 48, minHeight: 32, paddingHorizontal: 8,
    borderRadius: 16, gap: 4, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
