import type { Quality } from '@/utils/quality';

export type Measurement = {
  id: number;
  location_name: string | null;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  network_type: string;
  download_speed: number;
  latency: number;
  quality: Quality;
  timestamp: string;
  method: string;
  test_server: string;
  payload_bytes: number | null;
  sample_bytes: number | null;
  sample_duration_ms: number | null;
};
