import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';

import { clearMeasurements, deleteMeasurement, loadMeasurements, saveMeasurement } from '@/services/database';
import type { ScanResult } from '@/services/network-test';
import type { Measurement } from '@/types/measurement';

type MeasurementsState = {
  records: Measurement[];
  loading: boolean;
  error: string;
  reload: () => Promise<void>;
  save: (result: ScanResult, name: string) => Promise<Measurement>;
  remove: (id: number) => Promise<void>;
  clear: () => Promise<void>;
};

const Context = createContext<MeasurementsState | null>(null);

export function MeasurementsProvider({ children }: PropsWithChildren) {
  const [records, setRecords] = useState<Measurement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const revision = useRef(0);
  const pendingWrite = useRef<Promise<void>>(Promise.resolve());

  const reload = useCallback(async () => {
    const version = ++revision.current;
    setLoading(true);
    setError('');
    try {
      const saved = await loadMeasurements();
      if (version === revision.current) setRecords(saved);
    } catch {
      if (version === revision.current) setError('Could not load saved measurements. Your history has not been cleared. Tap Retry.');
    } finally {
      if (version === revision.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadMeasurements().then((saved) => {
      if (active) setRecords(saved);
    }).catch(() => {
      if (active) setError('Could not load saved measurements. Your history has not been cleared. Tap Retry.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  function write<T>(operation: () => Promise<T>) {
    // Keep SQLite commits and their corresponding UI updates in the same order.
    const next = pendingWrite.current.then(operation);
    pendingWrite.current = next.then(() => {}, () => {});
    return next;
  }

  function save(result: ScanResult, name: string) {
    return write(async () => {
      const record = await saveMeasurement(result, name);
      revision.current++;
      setRecords((previous) => [record, ...previous].sort((a, b) => b.timestamp.localeCompare(a.timestamp) || b.id - a.id));
      setLoading(false);
      return record;
    });
  }

  function remove(id: number) {
    return write(async () => {
      await deleteMeasurement(id);
      revision.current++;
      setRecords((previous) => previous.filter((record) => record.id !== id));
      setLoading(false);
    });
  }

  function clear() {
    return write(async () => {
      await clearMeasurements();
      revision.current++;
      setRecords([]);
      setError('');
      setLoading(false);
    });
  }

  return <Context.Provider value={{ records, loading, error, reload, save, remove, clear }}>{children}</Context.Provider>;
}

export function useMeasurements() {
  const value = useContext(Context);
  if (!value) throw new Error('MeasurementsProvider is required.');
  return value;
}
