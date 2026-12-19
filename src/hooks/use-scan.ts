import { useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';

import { LocationPermissionError } from '@/services/location';
import { scanNetwork, type ScanResult, type ScanStage } from '@/services/network-test';
import { playScanCompletion } from '@/services/scan-haptics';
import { useMeasurements } from '@/hooks/use-measurements';

export function useScan() {
  const active = useRef<AbortController | null>(null);
  const saving = useRef(false);
  const { save } = useMeasurements();
  const [stage, setStage] = useState<ScanStage | 'Saving result' | null>(null);
  const [unsaved, setUnsaved] = useState<{ result: ScanResult; name: string } | null>(null);
  const [message, setMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  const cancel = (reason = 'Scan cancelled. No result was saved. Data already transferred may still count.') => {
    const previous = active.current;
    // A completed scan's atomic database write is not cancellable.
    if (!previous || saving.current) return;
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

  async function persist(result: ScanResult, name: string) {
    saving.current = true;
    setStage('Saving result');
    try {
      await save(result, name);
      setUnsaved(null);
      setMessage('Scan complete.');
      void playScanCompletion().catch(() => {});
    } catch {
      setUnsaved({ result, name });
      setMessage('Scan completed, but could not be saved. Retry saving without another download, or discard this result.');
    } finally {
      saving.current = false;
    }
  }

  async function start(locationName = '') {
    // Lock immediately; React state alone would still allow rapid duplicate taps.
    if (active.current || unsaved) return;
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
        await persist(next, locationName);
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

  async function retrySave() {
    if (active.current || !unsaved) return;
    const controller = new AbortController();
    active.current = controller;
    try {
      await persist(unsaved.result, unsaved.name);
    } finally {
      active.current = null;
      setStage(null);
    }
  }

  function discardUnsaved() {
    if (active.current) return;
    setUnsaved(null);
    setMessage('Unsaved result discarded. Saved history is unchanged.');
  }

  async function openSettings() {
    try {
      await Linking.openSettings();
    } catch {
      setMessage('Could not open settings. Open your phone’s Settings, find this app (Expo Go during development), then enable its location permission.');
    }
  }

  return { start, cancel, stage, unsaved, retrySave, discardUnsaved, message, showSettings, openSettings };
}
