// OVHcloud explicitly provides this file for download speed tests:
// https://proof.ovh.net/ and https://docs.ovhcloud.com/en/guides/network/network-tools
export const SCAN = {
  endpoint: 'https://proof.ovh.net/files/1Mb.dat',
  provider: 'OVHcloud (France)',
  bytes: 1_048_576,
  requestTimeoutMs: 15_000,
  locationTimeoutMs: 20_000,
} as const;
