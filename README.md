# SignalMapper

Know where to connect. An Android-first IFT403 Mobile and Pervasive Computing assignment.

## Current milestone

Milestone 4: successful scans save locally and appear in Home, History and Map. Home recommends the best previously tested location; Settings offers optional completion haptics and confirmed history clearing. Legacy results keep their original values. No sample records are seeded.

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
npx.cmd expo export --platform android --output-dir .expo/milestone-4-check
```

The export checks Android bundling; it is not an APK or a substitute for device testing.

### Device check for the foundation

- Open each of the four tabs; confirm Explore is gone.
- Confirm Home opens first and the connection status is displayed.
- Check scrolling, larger system text, light/dark appearance and Android back navigation.
- Confirm no location permission or download is triggered just by opening a tab.

### Device checks for real scanning

- Tap Scan network, grant foreground location permission and wait for the result. Allow up to 20 MB of test payload plus network overhead if not on Wi-Fi. A normal completed test uses about 2.10 or 11.53 MB.
- Confirm the result shows Mbps, HTTP latency (not ping), selected regional server, method, total payload, location, accuracy, timestamp and quality. View details to inspect measured body bytes and duration. Validate on Android that successful files have exactly 1,048,576 or 10,485,760 bytes and `no-store` cache policy.
- Check that previous records still display their original values with a legacy-test label. New records must show adaptive transfer, their actual server and payload use. Do not treat old/new measurements as equivalent.
- Compare with FAST/Speedtest on the same phone and connection, without concurrent tests. Record differences honestly; matching those services or a 100 Mbps subscription is not an acceptance criterion.
- Repeat once on cellular, with Wi-Fi disabled. Confirm the recorded connection type is appropriate.
- Cancel during location or download, then retry. Confirm a cancelled operation cannot later show a result, duplicate taps cannot start parallel scans and the UI returns to idle.
- Deny permission; retry. If permanently denied, test Open app settings. Turn off Location and check the explanation. Permission dialogs may remain visible after cancellation; their late result must not start a download.
- Test airplane mode, lost connectivity, a connection-type switch during the scan and a backgrounded app. No failed/cancelled result should appear. A previous successful result may remain, clearly timestamped.
- Restart the app: new successful scans should remain in Home and History. The old milestone 2 in-memory preview cannot be recovered after restart.

### Device checks for Map and Settings (pending)

- Open Map with saved scans. Confirm it fits the pins without requesting location permission. Tap a pin and verify its metrics and quality against History. Tests at identical coordinates share a pin; use Newer test and Older test to inspect each one.
- From Home, tap **View on map** for the recommendation. The selected pin and details should match the record. Try with tests at different locations, then use **Fit all pins**. Home ranks revised records by quality, throughput, latency, then recency; it only uses the legacy group when no revised records exist.
- Check Map without working tiles and open History. Saved data should remain accessible. The native map is not rendered on web.
- Enable **Completion haptics**, restart Expo Go, and confirm the setting stays on. Take a successful scan and check the feedback where the device supports it. Disable the setting and verify the next successful scan has no completion haptic.
- Use disposable scans for **Clear history**. First choose **Keep history** and verify nothing changes. Then confirm deletion and verify Home, Map and History update. Restart to confirm the records stay gone and the haptic setting is unchanged.

### Device checks for local history (pending)

- Enter an optional name such as Library, scan successfully and confirm the same metrics/quality/time appear in Home and History without a manual refresh.
- Fully close Expo Go and reopen this project. Confirm the record and latest Home result remain. Repeat without a name and confirm coordinates are used instead.
- In History, open details, cancel a deletion, then confirm a deletion. Confirm only the selected record disappears and Home updates if its latest record was deleted.
- Delete the last record and check the empty states. Cancellation, errors and incomplete tests must never add history entries.
- If saving fails (for example, unavailable device storage), verify the result says not saved and offers Retry saving without another network download. Discarding that unsaved result must not change history.
- Check the optional name field with the keyboard, large text, reduced motion and dark/light appearance.

Classification uses unrounded values: Good requires at least 20 Mbps and at most 100 ms; Moderate requires at least 5 Mbps and at most 250 ms; otherwise Poor. Invalid/failed metrics are rejected, not classified. Quality colours always have a text label.

The database is opened and initialized once per runtime, uses the specified measurements table, and binds SQL values separately. The final save is one atomic INSERT. Cancellation remains available through testing; it is unavailable once the completed result enters its short database write. Save failure retains an unsaved result in memory for explicit retry/discard. It does not claim success or silently download again.

### Endpoint and timing decisions

The [OVHcloud speed-test service](https://proof.ovh.net/), [official guide](https://docs.ovhcloud.com/en/guides/network/network-tools) and [published file sizes](https://proof.ovh.net/files/) provide the authorized purpose-specific test downloads. The [configuration](src/constants/scan.ts) contains canonical servers in London, Roubaix, Beauharnois, Singapore and Sydney. These cover Europe, North America and Asia-Pacific; none is in Africa. There is no paid service, API key, backend or added runtime dependency. An open-source client licence alone was not treated as authorization to use another provider's authenticated measurement API.

Method `adaptive-body-v2`:

1. Send two header-only HEAD probes to each candidate, concurrently across candidates. Select the valid server with the lowest second-probe HTTP latency; the first probe establishes its connection. This is lowest observed latency among five choices, not proof of the geographically nearest/fastest download server.
2. Download one 1 MiB warm-up file. Count its payload, but exclude it from reported throughput.
3. Take the median of three separate HEAD timings on the selected, warmed connection. Report HTTP response latency, including server/protocol overhead, **not ICMP ping**.
4. If the warm-up's body took at most 1 second, measure a 10 MiB file; otherwise measure 1 MiB. Use only the final file's actual body bytes divided by its header-arrival-to-end-of-body duration. Do not subtract an unrelated HEAD timing, include warm-up bytes in this numerator, select a peak rate or multiply results to resemble another service.
5. Reject final body timings below 100 ms rather than publishing a potentially buffered/inflated result. Invalid/partial/cached/compressed/redirected responses fail; they are never classified as Poor or saved.

Every request uses a unique query plus `Cache-Control: no-cache, no-store` and `Pragma: no-cache`. Every response requires HTTP 200, exact known Content-Length, explicit no-store, no positive/invalid Age and no content encoding except identity. There is no fallback to an arbitrary website. Header-only requests have no response body.

The SDK 58 [Expo Fetch API](https://docs.expo.dev/versions/v58.0.0/sdk/expo/#expofetch-api) streams bodies on Android. The app uses `expo/fetch`, monotonic `performance.now()` timing and streamed byte counts. No saved coordinates are sent to OVHcloud. The regional probes and selected-server requests expose normal request metadata, including source IP, to that provider.

**Data budget:** 20,000,000 decimal bytes per scan. The [ledger](src/utils/payload-budget.ts) reserves each full GET size before sending it; failed/partial attempts never refund it. Normal successful payload is 2,097,152 or 11,534,336 bytes, including warm-up. The current engine has no automatic download retries; failure stops the scan. Any future retry must reserve against the same ledger. Retrying a database save uses no test data. A new user-started scan has a new budget. Headers, protocol overhead and transport retransmissions may add to carrier-billed data; this is a payload cap, not a phone-wide data cap. Oversized responses are aborted, but already-buffered/in-flight bytes from a faulty server cannot be recalled.

**Time bounds:** 4 seconds per HEAD; 15 seconds per GET; 40 seconds for the complete performance phase. Network-state checks remain 5 seconds, location acquisition 20 seconds and permission interaction 60 seconds. Cancel aborts HTTP requests; native location/permission operations have late results ignored. Backgrounding stops testing, but an already-started database save finishes. Observed network changes discard the scan; not every handover is detectable.

### Validation evidence and limitations

On 2026-12-19, all five canonical endpoints returned HTTP 200 to desktop HEAD probes for both file sizes, with the expected 1,048,576/10,485,760-byte declared lengths, no-store policy and no compression. Legacy alias hostnames that did not validate were not configured.

One live desktop run executed the same production [performance engine](src/services/performance-test.ts), using Node Fetch rather than Expo's native transport. It selected **OVHcloud London**, received **11,534,336 bytes total**, measured a **10,485,760-byte** final body over **6,320.6801 ms**, and reported **13.2717 Mbps** with **123.894 ms median HTTP latency**. Requested/reserved bytes also totalled 11,534,336, below the 20 MB cap. This is a desktop route measurement, not a result for the user's phone and not evidence of 100 Mbps accuracy. No application history record was created by that desktop check.

The revised method is still a single-stream estimate to one provider. TCP ramp-up, server load, peering, distant routes, native buffering/JS scheduling and the finite data budget affect it. Lowest header latency need not mean highest throughput. FAST/Speedtest can use different, longer or parallel transfers and different servers; matching them is not guaranteed. Classification thresholds are unchanged and describe the app's test, not raw Wi-Fi signal or contractual line capacity. Very fast samples may fail the minimum-duration guard rather than produce a misleading peak.

The user's Android History screenshot showed successful revised runs: **59.98 Mbps / 134 ms HTTP** over Wi-Fi, and **44.46 Mbps / 315 ms** and **70.18 Mbps / 300 ms** over cellular. Each displayed **11.53 MB** payload and a selected server. These runs confirm the revised happy path and displayed accounting; they do not establish benchmark parity or exercise failure paths.

Targeted tests cover the 20 MB ledger (including failed-attempt reservations), adaptation, separate timing windows, median latency, cache rejection, cancellation, malformed/short bodies, unchanged quality boundaries, recommendation ranking and actual desktop SQLite migration/reopen/delete/clear. Android map tiles, haptics, clear-history UI and failure paths still need device checks.

## Implementation structure

- [Screens](src/app/): Expo Router routes and root layout.
- [Tab navigation](src/components/app-tabs.tsx): platform-native tabs.
- [Shared screen layout](src/components/screen.tsx): safe-area, scrolling and sections.
- [Theme](src/constants/theme.ts): light/dark colours and existing template tokens.
- [Scan configuration](src/constants/scan.ts): endpoint, expected payload and time limits.
- [Network test](src/services/network-test.ts) and [location](src/services/location.ts): real device services.
- [Performance engine](src/services/performance-test.ts) and [engine tests](tests/performance.test.mjs): regional selection, warm-up, separate HTTP timing and bounded adaptive downloads. Explicit `.ts` relative imports allow the same engine to run in Node validation; TypeScript remains no-emit.
- [Scan state](src/hooks/use-scan.ts): duplicate prevention, cancellation and result lifetime.
- [Safeguard tests](tests/scan.test.mjs): byte/unit validation, response checks, unknown connectivity, deadlines and late results.
- [Database](src/services/database.ts) and [SQL statements](src/services/measurement-sql.ts): singleton initialization and parameterized save/load/delete.
- [Shared measurements](src/hooks/use-measurements.tsx): one small React context keeps Home, Map and History synchronized after local writes.
- [Recommendation](src/utils/recommendation.ts): compares measurements of a compatible method without changing quality thresholds.
- [Map](src/app/map.tsx) and [native map view](src/components/saved-map.native.tsx): saved pins, quality legend and linked measurement details.
- [Settings](src/app/settings.tsx) and [scan haptics](src/services/scan-haptics.ts): confirmed clearing and an opt-in preference stored separately with Expo SQLite key-value storage.
- [Quality rules](src/utils/quality.ts) and [persistence tests](tests/persistence.test.mjs): unchanged boundary cases plus actual desktop SQLite close/reopen, binding, deletion and additive legacy-migration checks.

React Native's system typography and existing Expo libraries keep the shell small. No state framework, backend or additional runtime dependency was added for this milestone.

## Remaining acceptance work

Verify the new controls and failure paths on a physical Android device, demonstrate scans at three distinct locations, and build an installable APK if prerequisites are available. Expo Go includes the map library; a standalone Android build needs a restricted Maps SDK key for its package and signing certificate. See [Expo's Maps setup](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/#deploy-app-with-google-maps). Standalone credentials are not configured.
