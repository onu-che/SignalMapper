import * as Location from 'expo-location';

import { SCAN } from '@/constants/scan';
import { withDeadline } from '@/utils/scan-control';

export class LocationPermissionError extends Error {}

export async function locate(signal: AbortSignal) {
  const permission = await withDeadline(async (permissionSignal) => {
    const current = await Location.getForegroundPermissionsAsync();
    if (permissionSignal.aborted) throw permissionSignal.reason;
    return current.granted || !current.canAskAgain ? current : Location.requestForegroundPermissionsAsync();
  }, signal, 60_000, 'Location permission was not answered. Try again when ready.');
  if (!permission.granted) {
    throw new LocationPermissionError(permission.canAskAgain
      ? 'Location permission is needed to associate this test with a place. Tap Scan network to try again.'
      : 'Location permission is disabled. Enable it in app settings, then retry.');
  }
  return withDeadline(async (locationSignal) => {
    if (!await Location.hasServicesEnabledAsync()) {
      throw new Error('Location services are off. Turn on Location on your phone, then retry.');
    }
    if (locationSignal.aborted) throw locationSignal.reason;
    const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    if (!Number.isFinite(coords.latitude) || !Number.isFinite(coords.longitude)
      || Math.abs(coords.latitude) > 90 || Math.abs(coords.longitude) > 180) {
      throw new Error('A valid location was not available. Move to an open area and retry.');
    }
    return {
      latitude: coords.latitude,
      longitude: coords.longitude,
      accuracy: coords.accuracy !== null && Number.isFinite(coords.accuracy) && coords.accuracy >= 0 ? coords.accuracy : null,
    };
  }, signal, SCAN.locationTimeoutMs, 'Location took longer than 20 seconds. Move to an open area and retry.');
}
