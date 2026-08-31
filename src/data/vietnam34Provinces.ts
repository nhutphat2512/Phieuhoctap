/**
 * Danh mục chuẩn 34 Tỉnh / Thành phố Việt Nam (sau quy hoạch & sáp nhập toàn quốc)
 * Kèm tọa độ địa lý chuẩn (Vĩ độ Lat, Kinh độ Lng) để tính khoảng cách và định vị.
 */

export interface VietnamProvince {
  name: string;
  region: 'Miền Bắc' | 'Miền Trung' | 'Miền Nam' | 'Tây Nguyên';
  lat: number;
  lng: number;
}

export const VIETNAM_34_PROVINCES: VietnamProvince[] = [
  // --- THÀNH PHỐ TRỰC THUỘC TRUNG ƯƠNG & MIỀN BẮC ---
  { name: 'Hà Nội', region: 'Miền Bắc', lat: 21.0285, lng: 105.8542 },
  { name: 'Hải Phòng', region: 'Miền Bắc', lat: 20.8651, lng: 106.6838 },
  { name: 'Quảng Ninh', region: 'Miền Bắc', lat: 21.2381, lng: 107.2882 },
  { name: 'Bắc Giang', region: 'Miền Bắc', lat: 21.2731, lng: 106.1946 },
  { name: 'Bắc Kạn - Thái Nguyên', region: 'Miền Bắc', lat: 21.5928, lng: 105.8442 },
  { name: 'Cao Bằng - Lạng Sơn', region: 'Miền Bắc', lat: 21.8537, lng: 106.7621 },
  { name: 'Hà Giang - Tuyên Quang', region: 'Miền Bắc', lat: 21.8233, lng: 105.2155 },
  { name: 'Lào Cai - Yên Bái', region: 'Miền Bắc', lat: 22.4856, lng: 103.9707 },
  { name: 'Lai Châu - Điện Biên', region: 'Miền Bắc', lat: 21.3854, lng: 103.0189 },
  { name: 'Sơn La - Hòa Bình', region: 'Miền Bắc', lat: 21.3283, lng: 103.9148 },
  { name: 'Phú Thọ - Vĩnh Phúc', region: 'Miền Bắc', lat: 21.3227, lng: 105.4018 },
  { name: 'Bắc Ninh - Hưng Yên', region: 'Miền Bắc', lat: 21.1861, lng: 106.0763 },
  { name: 'Hà Nam - Nam Định - Ninh Bình', region: 'Miền Bắc', lat: 20.4388, lng: 106.1683 },
  { name: 'Thái Bình - Hải Dương', region: 'Miền Bắc', lat: 20.9392, lng: 106.3312 },

  // --- MIỀN TRUNG & TÂY NGUYÊN ---
  { name: 'Đà Nẵng', region: 'Miền Trung', lat: 16.0544, lng: 108.2208 },
  { name: 'Thanh Hóa', region: 'Miền Trung', lat: 19.8067, lng: 105.7852 },
  { name: 'Nghệ An - Hà Tĩnh', region: 'Miền Trung', lat: 18.6734, lng: 105.6813 },
  { name: 'Quảng Bình - Quảng Trị', region: 'Miền Trung', lat: 17.4691, lng: 106.6225 },
  { name: 'Thừa Thiên Huế', region: 'Miền Trung', lat: 16.4637, lng: 107.5909 },
  { name: 'Quảng Nam - Quảng Ngãi', region: 'Miền Trung', lat: 15.5647, lng: 108.4812 },
  { name: 'Bình Định - Phú Yên', region: 'Miền Trung', lat: 13.7830, lng: 109.2197 },
  { name: 'Khánh Hòa - Ninh Thuận', region: 'Miền Trung', lat: 12.2388, lng: 109.1967 },
  { name: 'Bình Thuận - Lâm Đồng', region: 'Miền Trung', lat: 11.9404, lng: 108.4583 },
  { name: 'Gia Lai - Kon Tum', region: 'Tây Nguyên', lat: 13.9833, lng: 108.0000 },
  { name: 'Đắk Lắk - Đắk Nông', region: 'Tây Nguyên', lat: 12.6667, lng: 108.0500 },

  // --- THÀNH PHỐ HỒ CHÍ MINH & MIỀN NAM ---
  { name: 'TP. Hồ Chí Minh', region: 'Miền Nam', lat: 10.8231, lng: 106.6297 },
  { name: 'Cần Thơ', region: 'Miền Nam', lat: 10.0452, lng: 105.7469 },
  { name: 'Bình Dương - Bình Phước', region: 'Miền Nam', lat: 11.3254, lng: 106.4770 },
  { name: 'Đồng Nai - Bà Rịa Vũng Tàu', region: 'Miền Nam', lat: 10.9574, lng: 106.8426 },
  { name: 'Tây Ninh - Long An', region: 'Miền Nam', lat: 10.5333, lng: 106.4167 },
  { name: 'Tiền Giang - Bến Tre', region: 'Miền Nam', lat: 10.3600, lng: 106.3600 },
  { name: 'Đồng Tháp - Vĩnh Long - Trà Vinh', region: 'Miền Nam', lat: 10.2537, lng: 105.9722 },
  { name: 'An Giang - Kiên Giang', region: 'Miền Nam', lat: 10.0125, lng: 105.0809 },
  { name: 'Hậu Giang - Sóc Trăng - Bạc Liêu - Cà Mau', region: 'Miền Nam', lat: 9.1769, lng: 105.1524 }
];
