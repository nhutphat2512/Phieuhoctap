/**
 * Danh mục 34 Tỉnh / Thành phố Việt Nam kèm danh sách các Quận / Huyện / Thị xã / Thành phố trực thuộc.
 */

export interface VietnamDistrict {
  name: string;
  lat: number;
  lng: number;
}

export interface VietnamProvinceMerged {
  code: string;
  name: string;
  region: 'Miền Bắc' | 'Miền Trung' | 'Miền Nam' | 'Tây Nguyên';
  lat: number;
  lng: number;
  districts: string[];
}

export const VIETNAM_34_PROVINCES: VietnamProvinceMerged[] = [
  // 1. Thành phố Hà Nội
  {
    code: 'HN',
    name: 'TP. Hà Nội',
    region: 'Miền Bắc',
    lat: 21.0285,
    lng: 105.8542,
    districts: [
      'Quận Ba Đình', 'Quận Hoàn Kiếm', 'Quận Tây Hồ', 'Quận Long Biên', 'Quận Cầu Giấy', 
      'Quận Đống Đa', 'Quận Hai Bà Trưng', 'Quận Hoàng Mai', 'Quận Thanh Xuân', 'Quận Nam Từ Liêm', 
      'Quận Bắc Từ Liêm', 'Quận Hà Đông', 'Thị xã Sơn Tây', 'Huyện Ba Vì', 'Huyện Chương Mỹ', 
      'Huyện Đan Phượng', 'Huyện Đông Anh', 'Huyện Gia Lâm', 'Huyện Hoài Đức', 'Huyện Mê Linh', 
      'Huyện Mỹ Đức', 'Huyện Phú Xuyên', 'Huyện Phúc Thọ', 'Huyện Quốc Oai', 'Huyện Sóc Sơn', 
      'Huyện Thạch Thất', 'Huyện Thanh Oai', 'Huyện Thanh Trì', 'Huyện Thường Tín', 'Huyện Ứng Hòa'
    ]
  },

  // 2. Thành phố Hồ Chí Minh (Bình Dương + TPHCM + Bà Rịa - Vũng Tàu)
  {
    code: 'HCM',
    name: 'TP. Hồ Chí Minh',
    region: 'Miền Nam',
    lat: 10.8231,
    lng: 106.6297,
    districts: [
      'Quận 1', 'Quận 3', 'Quận 4', 'Quận 5', 'Quận 6', 'Quận 7', 'Quận 8', 'Quận 10', 'Quận 11', 'Quận 12', 
      'TP. Thủ Đức', 'Quận Bình Thạnh', 'Quận Gò Vấp', 'Quận Phú Nhuận', 'Quận Tân Bình', 'Quận Tân Phú', 'Quận Bình Tân', 
      'Huyện Bình Chánh', 'Huyện Hóc Môn', 'Huyện Củ Chi', 'Huyện Nhà Bè', 'Huyện Cần Giờ',
      'TP. Thủ Dầu Một', 'TP. Thuận An', 'TP. Dĩ An', 'TP. Tân Uyên', 'TP. Bến Cát', 'Huyện Bàu Bàng', 'Huyện Bắc Tân Uyên', 'Huyện Dầu Tiếng', 'Huyện Phú Giáo',
      'TP. Vũng Tàu', 'TP. Bà Rịa', 'Thị xã Phú Mỹ', 'Huyện Châu Đức', 'Huyện Đất Đỏ', 'Huyện Long Điền', 'Huyện Xuyên Mộc', 'Huyện Côn Đảo'
    ]
  },

  // 3. Thành phố Hải Phòng (Hải Dương + TP. Hải Phòng)
  {
    code: 'HP',
    name: 'TP. Hải Phòng',
    region: 'Miền Bắc',
    lat: 20.8651,
    lng: 106.6838,
    districts: [
      'Quận Hồng Bàng', 'Quận Ngô Quyền', 'Quận Lê Chân', 'Quận Hải An', 'Quận Kiến An', 
      'Quận Đồ Sơn', 'Quận Dương Kinh', 'TP. Thủy Nguyên', 'Huyện An Dương', 
      'Huyện An Lão', 'Huyện Kiến Thụy', 'Huyện Tiên Lãng', 'Huyện Vĩnh Bảo', 'Huyện Cát Hải', 'Huyện Bạch Long Vĩ',
      'TP. Hải Dương', 'TP. Chí Linh', 'Thị xã Kinh Môn', 'Huyện Cẩm Giàng', 'Huyện Bình Giang', 'Huyện Gia Lộc', 
      'Huyện Nam Sách', 'Huyện Kim Thành', 'Huyện Thanh Hà', 'Huyện Tứ Kỳ', 'Huyện Ninh Giang', 'Huyện Thanh Miện'
    ]
  },

  // 4. Thành phố Đà Nẵng (Quảng Nam + TP. Đà Nẵng)
  {
    code: 'DN',
    name: 'TP. Đà Nẵng',
    region: 'Miền Trung',
    lat: 16.0544,
    lng: 108.2208,
    districts: [
      'Quận Hải Châu', 'Quận Thanh Khê', 'Quận Sơn Trà', 'Quận Ngũ Hành Sơn', 'Quận Liên Chiểu', 
      'Quận Cẩm Lệ', 'Huyện Hòa Vang', 'Huyện đảo Hoàng Sa',
      'TP. Tam Kỳ', 'TP. Hội An', 'Thị xã Điện Bàn', 'Huyện Đại Lộc', 'Huyện Duy Xuyên', 'Huyện Thăng Bình', 
      'Huyện Quế Sơn', 'Huyện Núi Thành', 'Huyện Phú Ninh', 'Huyện Tiên Phước', 'Huyện Bắc Trà My', 
      'Huyện Nam Trà My', 'Huyện Phước Sơn', 'Huyện Hiệp Đức', 'Huyện Nông Sơn', 'Huyện Đông Giang', 'Huyện Nam Giang', 'Huyện Tây Giang'
    ]
  },

  // 5. Thành phố Huế
  {
    code: 'HUE',
    name: 'TP. Huế',
    region: 'Miền Trung',
    lat: 16.4637,
    lng: 107.5909,
    districts: [
      'Quận Thuận Hóa (TP. Huế)', 'Quận Phú Xuân', 'Thị xã Hương Thủy', 'Thị xã Hương Trà', 
      'Huyện Phong Điền', 'Huyện Quảng Điền', 'Huyện Phú Vang', 'Huyện Phú Lộc', 'Huyện A Lưới', 'Huyện Nam Đông'
    ]
  },

  // 6. Thành phố Cần Thơ (Sóc Trăng + Hậu Giang + TP. Cần Thơ)
  {
    code: 'CT',
    name: 'TP. Cần Thơ',
    region: 'Miền Nam',
    lat: 10.0452,
    lng: 105.7469,
    districts: [
      'Quận Ninh Kiều', 'Quận Bình Thủy', 'Quận Cái Răng', 'Quận Ô Môn', 'Quận Thốt Nốt', 
      'Huyện Phong Điền', 'Huyện Thới Lai', 'Huyện Cờ Đỏ', 'Huyện Vĩnh Thạnh',
      'TP. Vị Thanh', 'TP. Ngã Bảy', 'Thị xã Long Mỹ', 'Huyện Phụng Hiệp', 'Huyện Châu Thành', 'Huyện Châu Thành A', 'Huyện Vị Thủy',
      'TP. Sóc Trăng', 'Thị xã Vĩnh Châu', 'Thị xã Ngã Năm', 'Huyện Mỹ Xuyên', 'Huyện Trần Đề', 'Huyện Long Phú', 'Huyện Kế Sách', 'Huyện Cù Lao Dung', 'Huyện Mỹ Tú', 'Huyện Thạnh Trị', 'Huyện Châu Thành'
    ]
  },

  // 7. Tuyên Quang (Hà Giang + Tuyên Quang)
  {
    code: 'TQ',
    name: 'Tuyên Quang',
    region: 'Miền Bắc',
    lat: 21.8233,
    lng: 105.2155,
    districts: [
      'TP. Tuyên Quang', 'Huyện Sơn Dương', 'Huyện Yên Sơn', 'Huyện Hàm Yên', 'Huyện Chiêm Hóa', 'Huyện Na Hang', 'Huyện Lâm Bình',
      'TP. Hà Giang', 'Huyện Vị Xuyên', 'Huyện Bắc Quang', 'Huyện Quang Bình', 'Huyện Hoàng Su Phì', 'Huyện Xín Mần', 'Huyện Quản Bạ', 'Huyện Yên Minh', 'Huyện Đồng Văn', 'Huyện Mèo Vạc'
    ]
  },

  // 8. Cao Bằng
  {
    code: 'CB',
    name: 'Cao Bằng',
    region: 'Miền Bắc',
    lat: 22.6669,
    lng: 106.2641,
    districts: [
      'TP. Cao Bằng', 'Huyện Trùng Khánh', 'Huyện Quảng Hòa', 'Huyện Bảo Lạc', 'Huyện Hà Quảng', 
      'Huyện Nguyên Bình', 'Huyện Thạch An', 'Huyện Bảo Lâm', 'Huyện Hòa An', 'Huyện Hạ Lang'
    ]
  },

  // 9. Lai Châu
  {
    code: 'LC',
    name: 'Lai Châu',
    region: 'Miền Bắc',
    lat: 22.3962,
    lng: 103.4684,
    districts: [
      'TP. Lai Châu', 'Huyện Phong Thổ', 'Huyện Tam Đường', 'Huyện Tân Uyên', 'Huyện Than Uyên', 
      'Huyện Sìn Hồ', 'Huyện Nậm Nhùn', 'Huyện Mường Tè'
    ]
  },

  // 10. Lào Cai (Lào Cai + Yên Bái)
  {
    code: 'LCAI',
    name: 'Lào Cai',
    region: 'Miền Bắc',
    lat: 22.4856,
    lng: 103.9707,
    districts: [
      'TP. Lào Cai', 'Thị xã Sa Pa', 'Huyện Bảo Thắng', 'Huyện Bát Xát', 'Huyện Bắc Hà', 'Huyện Bảo Yên', 'Huyện Mường Khương', 'Huyện Si Ma Cai', 'Huyện Văn Bàn',
      'TP. Yên Bái', 'Thị xã Nghĩa Lộ', 'Huyện Văn Yên', 'Huyện Trấn Yên', 'Huyện Lục Yên', 'Huyện Yên Bình', 'Huyện Văn Chấn', 'Huyện Mù Cang Chải', 'Huyện Trạm Tấu'
    ]
  },

  // 11. Thái Nguyên (Bắc Kạn + Thái Nguyên)
  {
    code: 'TN',
    name: 'Thái Nguyên',
    region: 'Miền Bắc',
    lat: 21.5928,
    lng: 105.8442,
    districts: [
      'TP. Thái Nguyên', 'TP. Sông Công', 'TP. Phổ Yên', 'Huyện Phú Bình', 'Huyện Đồng Hỷ', 'Huyện Võ Nhai', 'Huyện Định Hóa', 'Huyện Đại Từ', 'Huyện Phú Lương',
      'TP. Bắc Kạn', 'Huyện Chợ Đồn', 'Huyện Ba Bể', 'Huyện Bạch Thông', 'Huyện Chợ Mới', 'Huyện Na Rì', 'Huyện Ngân Sơn', 'Huyện Pác Nặm'
    ]
  },

  // 12. Điện Biên
  {
    code: 'DB',
    name: 'Điện Biên',
    region: 'Miền Bắc',
    lat: 21.3854,
    lng: 103.0189,
    districts: [
      'TP. Điện Biên Phủ', 'Thị xã Mường Lay', 'Huyện Điện Biên', 'Huyện Điện Biên Đông', 
      'Huyện Mường Ảng', 'Huyện Tuần Giáo', 'Huyện Tủa Chùa', 'Huyện Mường Nhé', 'Huyện Nậm Pồ', 'Huyện Mường Chà'
    ]
  },

  // 13. Lạng Sơn
  {
    code: 'LS',
    name: 'Lạng Sơn',
    region: 'Miền Bắc',
    lat: 21.8537,
    lng: 106.7621,
    districts: [
      'TP. Lạng Sơn', 'Huyện Hữu Lũng', 'Huyện Chi Lăng', 'Huyện Cao Lộc', 'Huyện Lộc Bình', 
      'Huyện Văn Lãng', 'Huyện Tràng Định', 'Huyện Bắc Sơn', 'Huyện Bình Gia', 'Huyện Văn Quan', 'Huyện Đình Lập'
    ]
  },

  // 14. Sơn La
  {
    code: 'SL',
    name: 'Sơn La',
    region: 'Miền Bắc',
    lat: 21.3283,
    lng: 103.9148,
    districts: [
      'TP. Sơn La', 'Thị xã Mộc Châu', 'Huyện Mai Sơn', 'Huyện Thuận Châu', 'Huyện Mường La', 
      'Huyện Sông Mã', 'Huyện Phù Yên', 'Huyện Bắc Yên', 'Huyện Sốp Cộp', 'Huyện Vân Hồ', 'Huyện Quỳnh Nhai', 'Huyện Yên Châu'
    ]
  },

  // 15. Phú Thọ (Hòa Bình + Vĩnh Phúc + Phú Thọ)
  {
    code: 'PT',
    name: 'Phú Thọ',
    region: 'Miền Bắc',
    lat: 21.3227,
    lng: 105.4018,
    districts: [
      'TP. Việt Trì', 'Thị xã Phú Thọ', 'Huyện Lâm Thao', 'Huyện Phù Ninh', 'Huyện Cẩm Khê', 'Huyện Thanh Ba', 'Huyện Hạ Hòa', 'Huyện Tam Nông', 'Huyện Thanh Thủy', 'Huyện Thanh Sơn', 'Huyện Tân Sơn', 'Huyện Yên Lập', 'Huyện Đoan Hùng',
      'TP. Vĩnh Yên', 'TP. Phúc Yên', 'Huyện Bình Xuyên', 'Huyện Vĩnh Tường', 'Huyện Yên Lạc', 'Huyện Tam Dương', 'Huyện Tam Đảo', 'Huyện Lập Thạch', 'Huyện Sông Lô',
      'TP. Hòa Bình', 'Huyện Lương Sơn', 'Huyện Cao Phong', 'Huyện Tân Lạc', 'Huyện Mai Châu', 'Huyện Lạc Sơn', 'Huyện Yên Thủy', 'Huyện Lạc Thủy', 'Huyện Kim Bôi', 'Huyện Đà Bắc'
    ]
  },

  // 16. Bắc Ninh (Bắc Giang + Bắc Ninh)
  {
    code: 'BN',
    name: 'Bắc Ninh',
    region: 'Miền Bắc',
    lat: 21.1861,
    lng: 106.0763,
    districts: [
      'TP. Bắc Ninh', 'TP. Từ Sơn', 'Thị xã Thuận Thành', 'Thị xã Quế Võ', 'Huyện Yên Phong', 'Huyện Tiên Du', 'Huyện Gia Bình', 'Huyện Lương Tài',
      'TP. Bắc Giang', 'Thị xã Việt Yên', 'Thị xã Chũ', 'Huyện Hiệp Hòa', 'Huyện Lạng Giang', 'Huyện Lục Nam', 'Huyện Lục Ngạn', 'Huyện Sơn Động', 'Huyện Tân Yên', 'Huyện Yên Dũng'
    ]
  },

  // 17. Quảng Ninh
  {
    code: 'QN',
    name: 'Quảng Ninh',
    region: 'Miền Bắc',
    lat: 21.2381,
    lng: 107.2882,
    districts: [
      'TP. Hạ Long', 'TP. Cẩm Phả', 'TP. Móng Cái', 'TP. Uông Bí', 'TP. Đông Triều', 
      'Thị xã Quảng Yên', 'Huyện Vân Đồn', 'Huyện Tiên Yên', 'Huyện Ba Chẽ', 'Huyện Bình Liêu', 
      'Huyện Đầm Hà', 'Huyện Hải Hà', 'Huyện Cô Tô'
    ]
  },

  // 18. Hưng Yên (Thái Bình + Hưng Yên)
  {
    code: 'HY',
    name: 'Hưng Yên',
    region: 'Miền Bắc',
    lat: 20.6558,
    lng: 106.0511,
    districts: [
      'TP. Hưng Yên', 'Thị xã Mỹ Hào', 'Huyện Văn Giang', 'Huyện Văn Lâm', 'Huyện Khoái Châu', 'Huyện Kim Động', 'Huyện Ân Thi', 'Huyện Phù Cừ', 'Huyện Tiên Lữ', 'Huyện Yên Mỹ',
      'TP. Thái Bình', 'Huyện Vũ Thư', 'Huyện Kiến Xương', 'Huyện Đông Hưng', 'Huyện Quỳnh Phụ', 'Huyện Thái Thụy', 'Huyện Tiền Hải', 'Huyện Hưng Hà'
    ]
  },

  // 19. Ninh Bình (Hà Nam + Ninh Bình + Nam Định)
  {
    code: 'NB',
    name: 'Ninh Bình',
    region: 'Miền Bắc',
    lat: 20.2506,
    lng: 105.9744,
    districts: [
      'TP. Ninh Bình', 'TP. Tam Điệp', 'Huyện Hoa Lư', 'Huyện Gia Viễn', 'Huyện Yên Khánh', 'Huyện Yên Mô', 'Huyện Kim Sơn', 'Huyện Nho Quan',
      'TP. Nam Định', 'Huyện Hải Hậu', 'Huyện Giao Thủy', 'Huyện Nghĩa Hưng', 'Huyện Trực Ninh', 'Huyện Xuân Trường', 'Huyện Ý Yên', 'Huyện Vụ Bản', 'Huyện Nam Trực',
      'TP. Phủ Lý', 'Thị xã Duy Tiên', 'Thị xã Kim Bảng', 'Huyện Thanh Liêm', 'Huyện Lý Nhân', 'Huyện Bình Lục'
    ]
  },

  // 20. Thanh Hóa
  {
    code: 'TH',
    name: 'Thanh Hóa',
    region: 'Miền Trung',
    lat: 19.8067,
    lng: 105.7852,
    districts: [
      'TP. Thanh Hóa', 'TP. Sầm Sơn', 'Thị xã Bỉm Sơn', 'Thị xã Nghi Sơn', 'Huyện Quảng Xương', 
      'Huyện Hoằng Hóa', 'Huyện Hậu Lộc', 'Huyện Nga Sơn', 'Huyện Hà Trung', 'Huyện Thạch Thành', 
      'Huyện Thọ Xuân', 'Huyện Triệu Sơn', 'Huyện Yên Định', 'Huyện Nông Cống', 'Huyện Vĩnh Lộc', 
      'Huyện Ngọc Lặc', 'Huyện Cẩm Thủy', 'Huyện Như Thanh', 'Huyện Như Xuân', 'Huyện Thường Xuân', 'Huyện Bá Thước', 'Huyện Lang Chánh', 'Huyện Quan Hóa', 'Huyện Quan Sơn', 'Huyện Mường Lát'
    ]
  },

  // 21. Nghệ An
  {
    code: 'NA',
    name: 'Nghệ An',
    region: 'Miền Trung',
    lat: 19.2343,
    lng: 104.8361,
    districts: [
      'TP. Vinh', 'Thị xã Cửa Lò', 'Thị xã Thái Hòa', 'Thị xã Hoàng Mai', 'Huyện Nghi Lộc', 'Huyện Diễn Châu', 
      'Huyện Quỳnh Lưu', 'Huyện Yên Thành', 'Huyện Đô Lương', 'Huyện Nam Đàn', 'Huyện Thanh Chương', 
      'Huyện Hưng Nguyên', 'Huyện Tân Kỳ', 'Huyện Nghĩa Đàn', 'Huyện Quỳ Hợp', 'Huyện Quỳ Châu', 'Huyện Quế Phong', 
      'Huyện Con Cuông', 'Huyện Tương Dương', 'Huyện Kỳ Sơn', 'Huyện Anh Sơn'
    ]
  },

  // 22. Hà Tĩnh
  {
    code: 'HT',
    name: 'Hà Tĩnh',
    region: 'Miền Trung',
    lat: 18.3559,
    lng: 105.9059,
    districts: [
      'TP. Hà Tĩnh', 'Thị xã Hồng Lĩnh', 'Thị xã Kỳ Anh', 'Huyện Nghi Xuân', 'Huyện Can Lộc', 
      'Huyện Đức Thọ', 'Huyện Hương Sơn', 'Huyện Hương Khê', 'Huyện Thạch Hà', 'Huyện Cẩm Xuyên', 
      'Huyện Kỳ Anh', 'Huyện Lộc Hà', 'Huyện Vũ Quang'
    ]
  },

  // 23. Quảng Trị (Quảng Bình + Quảng Trị)
  {
    code: 'QT',
    name: 'Quảng Trị',
    region: 'Miền Trung',
    lat: 16.75,
    lng: 107.1856,
    districts: [
      'TP. Đông Hà', 'Thị xã Quảng Trị', 'Huyện Gio Linh', 'Huyện Vĩnh Linh', 'Huyện Triệu Phong', 'Huyện Hải Lăng', 'Huyện Cam Lộ', 'Huyện Hướng Hóa', 'Huyện Đakrông', 'Huyện đảo Cồn Cỏ',
      'TP. Đồng Hới', 'Thị xã Ba Đồn', 'Huyện Bố Trạch', 'Huyện Quảng Ninh', 'Huyện Lệ Thủy', 'Huyện Quảng Trạch', 'Huyện Tuyên Hóa', 'Huyện Minh Hóa'
    ]
  },

  // 24. Quảng Ngãi (Quảng Ngãi + Kon Tum)
  {
    code: 'QNG',
    name: 'Quảng Ngãi',
    region: 'Miền Trung',
    lat: 15.1205,
    lng: 108.7923,
    districts: [
      'TP. Quảng Ngãi', 'Thị xã Đức Phổ', 'Huyện Bình Sơn', 'Huyện Sơn Tịnh', 'Huyện Tư Nghĩa', 'Huyện Nghĩa Hành', 'Huyện Mộ Đức', 'Huyện Trà Bồng', 'Huyện Sơn Hà', 'Huyện Ba Tơ', 'Huyện Minh Long', 'Huyện Sơn Tây', 'Huyện đảo Lý Sơn',
      'TP. Kon Tum', 'Huyện Đăk Hà', 'Huyện Đăk Tô', 'Huyện Ngọc Hồi', 'Huyện Sa Thầy', 'Huyện Kon Rẫy', 'Huyện Kon Plông', 'Huyện Đăk Glei', 'Huyện Tu Mơ Rông', 'Huyện Ia H\'Drai'
    ]
  },

  // 25. Gia Lai (Gia Lai + Bình Định)
  {
    code: 'GL',
    name: 'Gia Lai',
    region: 'Tây Nguyên',
    lat: 13.9833,
    lng: 108.0,
    districts: [
      'TP. Pleiku', 'Thị xã An Khê', 'Thị xã Ayun Pa', 'Huyện Chư Sê', 'Huyện Chư Prông', 'Huyện Đak Đoa', 'Huyện Ia Grai', 'Huyện Chư Păh', 'Huyện Mang Yang', 'Huyện Kông Chro', 'Huyện Krông Pa', 'Huyện Phú Thiện', 'Huyện Đức Cơ', 'Huyện Kbang', 'Huyện Chư Pưh', 'Huyện Ia Pa', 'Huyện Đak Pơ',
      'TP. Quy Nhơn', 'Thị xã An Nhơn', 'Thị xã Hoài Nhơn', 'Huyện Tuy Phước', 'Huyện Phù Cát', 'Huyện Phù Mỹ', 'Huyện Hoài Ân', 'Huyện Tây Sơn', 'Huyện Vân Canh', 'Huyện Vĩnh Thạnh', 'Huyện An Lão'
    ]
  },

  // 26. Đắk Lắk (Phú Yên + Đắk Lắk)
  {
    code: 'DL',
    name: 'Đắk Lắk',
    region: 'Tây Nguyên',
    lat: 12.6667,
    lng: 108.05,
    districts: [
      'TP. Buôn Ma Thuột', 'Thị xã Buôn Hồ', 'Huyện Cư M\'gar', 'Huyện Krông Pắc', 'Huyện Ea Kar', 'Huyện Krông Ana', 'Huyện Krông Bông', 'Huyện Krông Năng', 'Huyện Krông Búk', 'Huyện M\'Drắk', 'Huyện Ea H\'leo', 'Huyện Ea Súp', 'Huyện Buôn Đôn', 'Huyện Cư Kuin', 'Huyện Lắk',
      'TP. Tuy Hòa', 'Thị xã Sông Cầu', 'Thị xã Đông Hòa', 'Huyện Tây Hòa', 'Huyện Phú Hòa', 'Huyện Tuy An', 'Huyện Đồng Xuân', 'Huyện Sơn Hòa', 'Huyện Sông Hinh'
    ]
  },

  // 27. Khánh Hòa (Khánh Hòa + Ninh Thuận)
  {
    code: 'KH',
    name: 'Khánh Hòa',
    region: 'Miền Trung',
    lat: 12.2388,
    lng: 109.1967,
    districts: [
      'TP. Nha Trang', 'TP. Cam Ranh', 'Thị xã Ninh Hòa', 'Huyện Vạn Ninh', 'Huyện Diên Khánh', 'Huyện Cam Lâm', 'Huyện Khánh Vĩnh', 'Huyện Khánh Sơn', 'Huyện đảo Trường Sa',
      'TP. Phan Rang - Tháp Chàm', 'Huyện Ninh Hải', 'Huyện Ninh Phước', 'Huyện Ninh Sơn', 'Huyện Thuận Bắc', 'Huyện Thuận Nam', 'Huyện Bác Ái'
    ]
  },

  // 28. Lâm Đồng (Đắk Nông + Lâm Đồng + Bình Thuận)
  {
    code: 'LD',
    name: 'Lâm Đồng',
    region: 'Tây Nguyên',
    lat: 11.9404,
    lng: 108.4583,
    districts: [
      'TP. Đà Lạt', 'TP. Bảo Lộc', 'Huyện Đức Trọng', 'Huyện Di Linh', 'Huyện Lâm Hà', 'Huyện Đơn Dương', 'Huyện Lạc Dương', 'Huyện Bảo Lâm', 'Huyện Đạ Huoai', 'Huyện Đạ Tẻh', 'Huyện Cát Tiên', 'Huyện Đam Rông',
      'TP. Gia Nghĩa', 'Huyện Đắk R\'lấp', 'Huyện Đắk Mil', 'Huyện Cư Jút', 'Huyện Đắk Song', 'Huyện Krông Nô', 'Huyện Đắk Glong', 'Huyện Tuy Đức',
      'TP. Phan Thiết', 'Thị xã La Gi', 'Huyện Hàm Thuận Bắc', 'Huyện Hàm Thuận Nam', 'Huyện Bắc Bình', 'Huyện Tuy Phong', 'Huyện Tánh Linh', 'Huyện Đức Linh', 'Huyện Hàm Tân', 'Huyện đảo Phú Quý'
    ]
  },

  // 29. Đồng Nai (Bình Phước + Đồng Nai)
  {
    code: 'DNAI',
    name: 'Đồng Nai',
    region: 'Miền Nam',
    lat: 10.9574,
    lng: 106.8427,
    districts: [
      'TP. Biên Hòa', 'TP. Long Khánh', 'Huyện Long Thành', 'Huyện Nhơn Trạch', 'Huyện Trảng Bom', 'Huyện Thống Nhất', 'Huyện Vĩnh Cửu', 'Huyện Cẩm Mỹ', 'Huyện Xuân Lộc', 'Huyện Định Quán', 'Huyện Tân Phú',
      'TP. Đồng Xoài', 'Thị xã Phước Long', 'Thị xã Bình Long', 'Thị xã Chơn Thành', 'Huyện Đồng Phú', 'Huyện Hớn Quản', 'Huyện Lộc Ninh', 'Huyện Bù Đốp', 'Huyện Bù Gia Mập', 'Huyện Bù Đăng', 'Huyện Phú Riềng'
    ]
  },

  // 30. Tây Ninh (Long An + Tây Ninh)
  {
    code: 'TNINH',
    name: 'Tây Ninh',
    region: 'Miền Nam',
    lat: 11.3103,
    lng: 106.0983,
    districts: [
      'TP. Tây Ninh', 'Thị xã Trảng Bàng', 'Thị xã Hòa Thành', 'Huyện Gò Dầu', 'Huyện Bến Cầu', 'Huyện Châu Thành', 'Huyện Dương Minh Châu', 'Huyện Tân Châu', 'Huyện Tân Biên',
      'TP. Tân An', 'Thị xã Kiến Tường', 'Huyện Bến Lức', 'Huyện Cần Giuộc', 'Huyện Cần Đước', 'Huyện Đức Hòa', 'Huyện Đức Huệ', 'Huyện Châu Thành', 'Huyện Tân Trụ', 'Huyện Thủ Thừa', 'Huyện Thạnh Hóa', 'Huyện Tân Thạnh', 'Huyện Mộc Hóa', 'Huyện Vĩnh Hưng', 'Huyện Tân Hưng'
    ]
  },

  // 31. Đồng Tháp (Tiền Giang + Đồng Tháp)
  {
    code: 'DT',
    name: 'Đồng Tháp',
    region: 'Miền Nam',
    lat: 10.4578,
    lng: 105.6322,
    districts: [
      'TP. Cao Lãnh', 'TP. Sa Đéc', 'TP. Hồng Ngự', 'Huyện Cao Lãnh', 'Huyện Lấp Vò', 'Huyện Lai Vung', 'Huyện Châu Thành', 'Huyện Thanh Bình', 'Huyện Tháp Mười', 'Huyện Tam Nông', 'Huyện Tân Hồng', 'Huyện Hồng Ngự',
      'TP. Mỹ Tho', 'TP. Gò Công', 'Thị xã Cai Lậy', 'Huyện Châu Thành', 'Huyện Chợ Gạo', 'Huyện Gò Công Tây', 'Huyện Gò Công Đông', 'Huyện Cai Lậy', 'Huyện Cái Bè', 'Huyện Tân Phước', 'Huyện Tân Phú Đông'
    ]
  },

  // 32. An Giang (Kiên Giang + An Giang)
  {
    code: 'AG',
    name: 'An Giang',
    region: 'Miền Nam',
    lat: 10.3759,
    lng: 105.4185,
    districts: [
      'TP. Long Xuyên', 'TP. Châu Đốc', 'Thị xã Tân Châu', 'Thị xã Tịnh Biên', 'Huyện Chợ Mới', 'Huyện Phú Tân', 'Huyện Châu Thành', 'Huyện Châu Phú', 'Huyện Thoại Sơn', 'Huyện Tri Tôn', 'Huyện An Phú',
      'TP. Rạch Giá', 'TP. Hà Tiên', 'TP. Phú Quốc', 'Huyện Kiên Lương', 'Huyện Hòn Đất', 'Huyện Tân Hiệp', 'Huyện Châu Thành', 'Huyện Giồng Riềng', 'Huyện Gò Quao', 'Huyện An Biên', 'Huyện An Minh', 'Huyện Vĩnh Thuận', 'Huyện U Minh Thượng', 'Huyện Kiên Hải', 'Huyện Giang Thành'
    ]
  },

  // 33. Vĩnh Long (Bến Tre + Vĩnh Long + Trà Vinh)
  {
    code: 'VL',
    name: 'Vĩnh Long',
    region: 'Miền Nam',
    lat: 10.2537,
    lng: 105.9722,
    districts: [
      'TP. Vĩnh Long', 'Thị xã Bình Minh', 'Huyện Long Hồ', 'Huyện Mang Thít', 'Huyện Vũng Liêm', 'Huyện Tam Bình', 'Huyện Trà Ôn', 'Huyện Bình Tân',
      'TP. Bến Tre', 'Huyện Châu Thành', 'Huyện Chợ Lách', 'Huyện Mỏ Cày Bắc', 'Huyện Mỏ Cày Nam', 'Huyện Giồng Trôm', 'Huyện Ba Tri', 'Huyện Bình Đại', 'Huyện Thạnh Phú',
      'TP. Trà Vinh', 'Thị xã Duyên Hải', 'Huyện Châu Thành', 'Huyện Cầu Kè', 'Huyện Tiểu Cần', 'Huyện Càng Long', 'Huyện Trà Cú', 'Huyện Cầu Ngang', 'Huyện Duyên Hải'
    ]
  },

  // 34. Cà Mau (Bạc Liêu + Cà Mau)
  {
    code: 'CM',
    name: 'Cà Mau',
    region: 'Miền Nam',
    lat: 9.1769,
    lng: 105.1524,
    districts: [
      'TP. Cà Mau', 'Huyện U Minh', 'Huyện Thới Bình', 'Huyện Trần Văn Thời', 'Huyện Cái Nước', 'Huyện Đầm Dơi', 'Huyện Năm Căn', 'Huyện Phú Tân', 'Huyện Ngọc Hiển',
      'TP. Bạc Liêu', 'Thị xã Giá Rai', 'Huyện Vĩnh Lợi', 'Huyện Hồng Dân', 'Huyện Phước Long', 'Huyện Đông Hải', 'Huyện Hòa Bình'
    ]
  }
];

export function getAllMergedLocationPresets() {
  const presets: { name: string; city: string; lat: number; lng: number }[] = [];
  VIETNAM_34_PROVINCES.forEach(p => {
    presets.push({
      name: p.name,
      city: p.name,
      lat: p.lat,
      lng: p.lng
    });
    p.districts.forEach(d => {
      presets.push({
        name: `${d}, ${p.name}`,
        city: p.name,
        lat: p.lat,
        lng: p.lng
      });
    });
  });
  return presets;
}

