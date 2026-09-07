import { GeoLocation, LocationPreset } from '../types/tutorMatch';
import { VIETNAM_34_PROVINCES, getAllMergedLocationPresets } from '../data/vietnam34Provinces';

/**
 * Calculates the great-circle distance between two coordinates in kilometers
 * using the Haversine formula.
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  if (!lat1 || !lon1 || !lat2 || !lon2) return 0;
  if (lat1 === lat2 && lon1 === lon2) return 0;

  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return Number(distance.toFixed(1));
}

/**
 * Formats distance into human-readable Vietnamese text
 * e.g., "Cách 850 m", "Cách 2.4 km", "Cách 15 km"
 */
export function formatDistance(distanceKm: number): string {
  if (distanceKm <= 0) return 'Gần bạn';
  if (distanceKm < 1) {
    return `Cách ${(distanceKm * 1000).toFixed(0)} m`;
  }
  return `Cách ${distanceKm.toFixed(1)} km`;
}

/**
 * Preset common locations in Vietnam (Districts & 34 Merged Provinces / Cities)
 */
export const VIETNAM_LOCATION_PRESETS: LocationPreset[] = getAllMergedLocationPresets();

export const DEFAULT_USER_LOCATION: GeoLocation = {
  address: 'Quận 1, TP. Hồ Chí Minh',
  district: 'Quận 1',
  city: 'TP. Hồ Chí Minh',
  lat: 10.7769,
  lng: 106.7009
};

