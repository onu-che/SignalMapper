// Public test files/regions published by OVHcloud, not arbitrary websites:
// https://proof.ovh.net/ and https://docs.ovhcloud.com/en/guides/network/network-tools
export const SCAN = {
  provider: 'OVHcloud regional test servers',
  method: 'adaptive-body-v2',
  payloadBudget: 20_000_000, // Decimal MB, NOT 20 MiB.
  smallBytes: 1_048_576,
  largeBytes: 10_485_760,
  minimumSampleMs: 100,
  measurementTimeoutMs: 40_000,
  probeTimeoutMs: 4_000,
  requestTimeoutMs: 15_000,
  locationTimeoutMs: 20_000,
  servers: [
    { name: 'OVHcloud London', origin: 'https://lon1-eri.speedtest.network.ovh.net' },
    { name: 'OVHcloud Roubaix', origin: 'https://lil1-rbx.speedtest.network.ovh.net' },
    { name: 'OVHcloud Beauharnois', origin: 'https://ymq1-bhs.speedtest.network.ovh.net' },
    { name: 'OVHcloud Singapore', origin: 'https://sin1-sgp.speedtest.network.ovh.net' },
    { name: 'OVHcloud Sydney', origin: 'https://syd1-sy2.speedtest.network.ovh.net' },
  ],
} as const;
