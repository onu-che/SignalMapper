import * as Haptics from 'expo-haptics';
import Storage from 'expo-sqlite/kv-store';
import { AppState, Platform } from 'react-native';

const KEY = 'scan-completion-haptics';

export async function getScanHaptics() {
  return (await Storage.getItem(KEY)) === 'on';
}

export async function setScanHaptics(enabled: boolean) {
  await Storage.setItem(KEY, enabled ? 'on' : 'off');
}

export async function playScanCompletion() {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return;
  if (!await getScanHaptics() || AppState.currentState !== 'active') return;
  if (Platform.OS === 'android') {
    await Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm);
  } else {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }
}
