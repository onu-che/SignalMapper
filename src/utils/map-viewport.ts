type Coordinate = { latitude: number; longitude: number };
type MapRegion = Coordinate & { latitudeDelta: number; longitudeDelta: number };

export const minimumOverviewSpan = 0.012;

function longitudeOffset(longitude: number, origin: number) {
  return ((longitude - origin + 540) % 360) - 180;
}

export function overviewCoordinates(pins: readonly Coordinate[]): Coordinate[] {
  if (!pins.length) return [];
  const origin = pins[0].longitude;
  let north = -90;
  let south = 90;
  let east = -180;
  let west = 180;
  const coordinates = pins.map(({ latitude, longitude }) => {
    north = Math.max(north, latitude);
    south = Math.min(south, latitude);
    const offset = longitudeOffset(longitude, origin);
    east = Math.max(east, offset);
    west = Math.min(west, offset);
    return { latitude, longitude };
  });
  if (north - south >= minimumOverviewSpan || east - west >= minimumOverviewSpan) return coordinates;
  const halfSpan = minimumOverviewSpan / 2;
  const center = Math.max(-90 + halfSpan, Math.min(90 - halfSpan, (north + south) / 2));
  const midLongitude = origin + (east + west) / 2;
  // Fit a small area, not a single point or a few centimetres of GPS jitter.
  return [
    { latitude: center - halfSpan, longitude: longitudeOffset(midLongitude - halfSpan, 0) },
    { latitude: center + halfSpan, longitude: longitudeOffset(midLongitude + halfSpan, 0) },
  ];
}

export function visibleSpeedLabels<T extends Coordinate & { id: number }>(
  pins: readonly T[], region: MapRegion, width: number, height: number, selectedId?: number,
) {
  const labels = new Set<number>();
  if (!width || !height || !region.latitudeDelta || !region.longitudeDelta || pins.length > 24) return labels;
  const visible = pins.map((pin) => ({
    id: pin.id,
    x: (0.5 + longitudeOffset(pin.longitude, region.longitude) / region.longitudeDelta) * width,
    y: (0.5 - (pin.latitude - region.latitude) / region.latitudeDelta) * height,
  })).filter(({ x, y }) => x >= 0 && x <= width && y >= 0 && y <= height);
  for (const pin of visible) {
    // Use standard native markers whenever text would crowd a nearby pin.
    if (pin.id === selectedId || !visible.some((other) => other.id !== pin.id
      && Math.abs(other.x - pin.x) < 76 && Math.abs(other.y - pin.y) < 44)) labels.add(pin.id);
  }
  return labels;
}
