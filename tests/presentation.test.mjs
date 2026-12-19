import assert from 'node:assert/strict';
import test from 'node:test';

import { minimumOverviewSpan, overviewCoordinates, visibleSpeedLabels } from '../src/utils/map-viewport.ts';
import { historyByDate, measurementLocation } from '../src/utils/measurement-display.ts';

const pin = (id, latitude, longitude) => ({ id, latitude, longitude });

test('overview keeps a neighborhood-sized span for one pin or nearly coincident pins', () => {
  const close = [pin(1, 9.5, 6.4), pin(2, 9.50003, 6.40002)];
  for (const pins of [close, close.slice(0, 1)]) {
    const [southwest, northeast] = overviewCoordinates(pins);
    assert.ok(Math.abs(northeast.latitude - southwest.latitude - minimumOverviewSpan) < 1e-8);
    assert.ok(Math.abs(northeast.longitude - southwest.longitude - minimumOverviewSpan) < 1e-8);
    assert.ok(southwest.latitude < pins[0].latitude && northeast.latitude > pins[0].latitude);
  }
  const wide = [pin(1, 9.5, 6.4), pin(2, 10, 6.4)];
  assert.deepEqual(overviewCoordinates(wide), [{ latitude: 9.5, longitude: 6.4 }, { latitude: 10, longitude: 6.4 }]);
  assert.deepEqual(overviewCoordinates([]), []);
});

test('close pins at the antimeridian fit around the antimeridian, not Greenwich', () => {
  const result = overviewCoordinates([pin(1, 0, 179.999), pin(2, 0, -179.999)]);
  assert.ok(result[0].longitude > 179.98);
  assert.ok(result[1].longitude < -179.98);
});

test('crowded pins keep the native pin fallback without suppressing the selected speed', () => {
  const region = { latitude: 0, longitude: 0, latitudeDelta: 0.1, longitudeDelta: 0.1 };
  const pins = [pin(1, 0, 0), pin(2, 0.001, 0.001), pin(3, 0.035, 0.036)];
  assert.deepEqual([...visibleSpeedLabels(pins, region, 360, 600)], [3]);
  assert.deepEqual([...visibleSpeedLabels(pins, region, 360, 600, 2)], [2, 3]);
  assert.deepEqual([...visibleSpeedLabels(pins, region, 0, 600, 2)], []);
});

test('history groups measurements on local calendar boundaries without rewriting records', () => {
  const today = new Date(2026, 11, 20, 0, 15);
  const rows = [
    { id: 3, timestamp: new Date(2026, 11, 20, 0, 14).toISOString(), location_name: '' },
    { id: 2, timestamp: new Date(2026, 11, 19, 23, 59).toISOString(), location_name: null },
    { id: 1, timestamp: new Date(2026, 11, 19, 22, 0).toISOString(), location_name: 'North Library' },
  ];
  const groups = historyByDate(rows, today);
  assert.deepEqual(groups.map(({ title, records }) => [title, records.map(({ id }) => id)]),
    [['Today', [3]], ['Yesterday', [2, 1]]]);
  assert.equal(groups[1].records[1], rows[2]);
  assert.equal(measurementLocation(rows[1]), 'Unnamed spot');
  assert.equal(measurementLocation(rows[2]), 'North Library');
});
