import type { Measurement } from '../types/measurement.ts';

export function measurementLocation(record: Measurement) {
  return record.location_name?.trim() || 'Unnamed spot';
}

export function measurementConnection(type: string) {
  if (type === 'WIFI') return 'Wi-Fi';
  if (type === 'CELLULAR') return 'Mobile data';
  return type === 'UNKNOWN' ? 'Unknown connection' : type;
}

export function measurementTime(timestamp: string) {
  return new Date(timestamp).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function measurementDay(timestamp: string, today = new Date()) {
  const date = new Date(timestamp);
  if (date.toDateString() === today.toDateString()) return 'Today';
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString(undefined, {
    day: 'numeric', month: 'long', ...(date.getFullYear() !== today.getFullYear() && { year: 'numeric' }),
  });
}

export function historyByDate(records: Measurement[], today = new Date()) {
  const groups: { key: string; title: string; records: Measurement[] }[] = [];
  for (const record of records) {
    const key = new Date(record.timestamp).toDateString();
    const last = groups.at(-1);
    if (last?.key === key) last.records.push(record);
    else groups.push({ key, title: measurementDay(record.timestamp, today), records: [record] });
  }
  return groups;
}
