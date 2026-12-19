# SignalMapper

Know where to connect. An Android-first IFT403 Mobile and Pervasive Computing assignment.

## Current milestone

Milestone 2, awaiting physical Android validation: the four-tab foundation now supports on-demand network/location checks and real HTTP measurements. Results are held in memory only and explicitly marked **not saved yet**. No quality classification, map tiles, database records or sample results are produced yet.

The [project specification](../SIGNALMAPPER_PROJECT_SPECIFICATION.md) defines the scope.

## Run on Android

From this directory in PowerShell, with Node.js LTS installed:

```powershell
npm.cmd ci
npx.cmd expo start --go
```

Install Expo Go on a physical Android phone, connect it to the same Wi-Fi as the computer, and scan the terminal QR code. Keep the development server running. If it is already running, reload the app from its developer menu.

## Checks

```powershell
npx.cmd tsc --noEmit
npx.cmd expo lint
npm.cmd test
npx.cmd expo-doctor
npx.cmd expo export --platform android --output-dir .expo/foundation-check
```

The export checks Android bundling; it is not an APK or a substitute for device testing.

### Device check for the foundation

- Open each of the four tabs; confirm Explore is gone.
- Confirm Home opens first and the connection status is displayed.
- Check scrolling, larger system text, light/dark appearance and Android back navigation.
- Confirm no location permission or download is triggered just by opening a tab.

### Device checks for real scanning (pending)

- Tap Scan network, grant foreground location permission and wait for the result. Allow approximately 1 MiB of mobile data plus overhead if not on Wi-Fi.
- Confirm the result shows real Mbps, HTTP latency, coordinates, accuracy, timestamp, exactly 1,048,576 bytes and server cache policy `no-store`.
- Repeat once on cellular, with Wi-Fi disabled. Confirm the recorded connection type is appropriate.
- Cancel during location or download, then retry. Confirm a cancelled operation cannot later show a result, duplicate taps cannot start parallel scans and the UI returns to idle.
- Deny permission; retry. If permanently denied, test Open app settings. Turn off Location and check the explanation. Permission dialogs may remain visible after cancellation; their late result must not start a download.
- Test airplane mode, lost connectivity, a connection-type switch during the scan and a backgrounded app. No failed/cancelled result should appear. A previous successful result may remain, clearly timestamped.
- Restart the app: results should disappear at this milestone; persistence is not implemented.

### Endpoint and timing decisions

The [OVHcloud speed-test service](https://proof.ovh.net/) and [official guide](https://docs.ovhcloud.com/en/guides/network/network-tools) publish download files for network testing. The single configured URL is `https://proof.ovh.net/files/1Mb.dat`. Its exact size is 1,048,576 bytes (1 MiB), smaller than the specification's proposed 2 MB to limit data use. Tests use a header-only HEAD request for HTTP latency and one GET for throughput, not repeated automatic downloads.

On 2026-12-19, desktop HTTPS probes confirmed HEAD and GET returned HTTP 200, `Content-Length: 1048576`, `Cache-Control: no-store`, no content encoding and no Age header. GET returned exactly 1,048,576 bytes; HEAD returned no body. These are endpoint checks, **not Android validation**. Each app request independently validates those properties, rejects redirects and adds a unique query plus no-cache request headers.

The SDK 58 [Expo Fetch API](https://docs.expo.dev/versions/v58.0.0/sdk/expo/#expofetch-api) supports streaming on Android. The app explicitly imports `expo/fetch`, measures header latency with `performance.now()` and counts streamed bytes through end-of-body. Throughput includes request/connection overhead, so this is an approximate small-file test of the route to OVHcloud in France, not maximum access-link bandwidth. No coordinates are sent to OVHcloud. The provider receives normal request metadata, including the source IP.

HTTP requests time out after 15 seconds each, network-state queries after 5 seconds and location acquisition after 20 seconds. Permission interaction is bounded separately at 60 seconds. Cancel aborts HTTP requests; native location/permission operations that cannot be cancelled have their late results ignored. Backgrounding stops the scan. Network snapshots and a change listener reject observed changes, but cannot detect every handover.

## Implementation structure

- [Screens](src/app/): Expo Router routes and root layout.
- [Tab navigation](src/components/app-tabs.tsx): platform-native tabs.
- [Shared screen layout](src/components/screen.tsx): safe-area, scrolling and sections.
- [Theme](src/constants/theme.ts): light/dark colours and existing template tokens.
- [Scan configuration](src/constants/scan.ts): endpoint, expected payload and time limits.
- [Network test](src/services/network-test.ts) and [location](src/services/location.ts): real device services.
- [Scan state](src/hooks/use-scan.ts): duplicate prevention, cancellation and result lifetime.
- [Safeguard tests](tests/scan.test.mjs): byte/unit validation, response checks, unknown connectivity, deadlines and late results.

React Native's system typography and existing Expo libraries keep the shell small. No state framework, backend or additional runtime dependency was added for this milestone.

## Not implemented yet

Android endpoint behavior, real-device timing, permission flows and Wi-Fi/cellular transitions still need the device checks above. SQLite persistence, quality rules, map markers, recommendations and haptic settings follow in later milestones. Standalone APK builds and Google Maps credentials have not been configured.
