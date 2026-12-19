import { useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';

import { LocationPermissionError } from '@/services/location';
import { scanNetwork, type ScanResult, type ScanStage } from '@/services/network-test';

export function useScan() {
  const active = useRef<AbortController | null>(null);
  const [stage, setStage] = useState<ScanStage | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [message, setMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  const cancel = (reason = 'Scan cancelled. No result was saved. Data already transferred may still count.') => {
    const previous = active.current;
    if (!previous) return;
    active.current = null;
    previous.abort(new Error(reason));
    setStage(null);
    setMessage(reason);
  };

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') cancel('Scan stopped because the app moved to the background. No result was saved.');
    });
    return () => {
      subscription.remove();
      active.current?.abort();
      active.current = null;
    };
  }, []);

  async function start() {
    // Lock immediately; React state alone would still allow rapid duplicate taps.
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setMessage('');
    setShowSettings(false);
    setStage('Checking connection');
    try {
      const next = await scanNetwork(controller.signal, (nextStage) => {
        if (active.current === controller) setStage(nextStage);
      });
      if (active.current === controller) {
        setResult(next);
        setMessage('Scan complete. This result is not saved yet and will be lost when the app restarts.');
      }
    } catch (error) {
      if (active.current === controller) {
        setMessage(error instanceof Error ? error.message : 'The scan failed. Check your connection and try again.');
        setShowSettings(error instanceof LocationPermissionError);
      }
    } finally {
      if (active.current === controller) {
        active.current = null;
        setStage(null);
      }
    }
  }

  async function openSettings() {
    try {
      await Linking.openSettings();
    } catch {
      setMessage('Could not open settings. Open your phone’s Settings, find this app (Expo Go during development), then enable its location permission.');
    }
  }

  return { start, cancel, stage, result, message, showSettings, openSettings };
}
