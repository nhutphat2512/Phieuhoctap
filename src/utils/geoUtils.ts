import { GeoLocation, LocationPreset } from '../types/tutorMatch';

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
 * Preset common locations in Vietnam (Districts & Cities)
 */
export const VIETNAM_LOCATION_PRESETS: LocationPreset[] = [
  // TP. Hồ Chí Minh
  { name: 'Quận 1, TP. Hồ Chí Minh', city: 'TP. Hồ Chí Minh', lat: 10.7769, lng: 106.7009 },
  { name: 'Quận 3, TP. Hồ Chí Minh', city: 'TP. Hồ Chí Minh', lat: 10.7844, lng: 106.6844 },
  { name: 'Quận 5, TP. Hồ Chí Minh', city: 'TP. Hồ Chí Minh', lat: 10.7554, lng: 106.6667 },
  { name: 'Quận 7, TP. Hồ Chí Minh (Phú Mỹ Hưng)', city: 'TP. Hồ Chí Minh', lat: 10.7340, lng: 106.7218 },
  { name: 'Quận 10, TP. Hồ Chí Minh', city: 'TP. Hồ Chí Minh', lat: 10.7716, lng: 106.6675 },
  { name: 'Quận Bình Thạnh, TP. Hồ Chí Minh', city: 'TP. Hồ Chí Minh', lat: 10.8016, lng: 106.6988 },
  { name: 'TP. Thủ Đức, TP. Hồ Chí Minh', city: 'TP. Hồ Chí Minh', lat: 10.8494, lng: 106.7719 },
  { name: 'Quận Tân Bình, TP. Hồ Chí Minh', city: 'TP. Hồ Chí Minh', lat: 10.8015, lng: 106.6558 },
  { name: 'Quận Gò Vấp, TP. Hồ Chí Minh', city: 'TP. Hồ Chí Minh', lat: 10.8387, lng: 106.6653 },
  { name: 'Quận Phú Nhuận, TP. Hồ Chí Minh', city: 'TP. Hồ Chí Minh', lat: 10.7992, lng: 106.6803 },

  // Hà Nội
  { name: 'Quận Cầu Giấy, Hà Nội', city: 'Hà Nội', lat: 21.0333, lng: 105.7892 },
  { name: 'Quận Đống Đa, Hà Nội', city: 'Hà Nội', lat: 21.0181, lng: 105.8299 },
  { name: 'Quận Ba Đình, Hà Nội', city: 'Hà Nội', lat: 21.0341, lng: 105.8244 },
  { name: 'Quận Hoàn Kiếm, Hà Nội', city: 'Hà Nội', lat: 21.0285, lng: 105.8542 },
  { name: 'Quận Thanh Xuân, Hà Nội', city: 'Hà Nội', lat: 20.9938, lng: 105.8078 },
  { name: 'Quận Hai Bà Trưng, Hà Nội', city: 'Hà Nội', lat: 21.0069, lng: 105.8550 },
  { name: 'Quận Nam Từ Liêm, Hà Nội', city: 'Hà Nội', lat: 21.0141, lng: 105.7645 },
  { name: 'Quận Hà Đông, Hà Nội', city: 'Hà Nội', lat: 20.9634, lng: 105.7725 },

  // Đà Nẵng
  { name: 'Quận Hải Châu, Đà Nẵng', city: 'Đà Nẵng', lat: 16.0544, lng: 108.2208 },
  { name: 'Quận Thanh Khê, Đà Nẵng', city: 'Đà Nẵng', lat: 16.0601, lng: 108.1923 },
  { name: 'Quận Sơn Trà, Đà Nẵng', city: 'Đà Nẵng', lat: 16.0917, lng: 108.2439 },

  // Cần Thơ & Hải Phòng
  { name: 'Quận Ninh Kiều, Cần Thơ', city: 'Cần Thơ', lat: 10.0342, lng: 105.7883 },
  { name: 'Quận Hồng Bàng, Hải Phòng', city: 'Hải Phòng', lat: 20.8651, lng: 106.6838 }
];

export const DEFAULT_USER_LOCATION: GeoLocation = {
  address: 'Quận 1, TP. Hồ Chí Minh',
  district: 'Quận 1',
  city: 'TP. Hồ Chí Minh',
  lat: 10.7769,
  lng: 106.7009
};
