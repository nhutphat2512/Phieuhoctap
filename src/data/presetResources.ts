import { ResourceFolder, ResourceItem } from '../types/resource';

export const presetFolders: ResourceFolder[] = [
  {
    id: 'folder_toan9',
    name: 'Toán 9 - Ôn Thi Vào 10',
    category: 'exam_final',
    color: 'emerald',
    icon: 'Calculator',
    description: 'Tổng hợp đề thi thử vào 10, ma trận trắc nghiệm và tự luận',
    parentId: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString()
  },
  {
    id: 'folder_giaoan5512',
    name: 'Kế Hoạch Bài Dạy Chuẩn 5512',
    category: 'lesson_plan',
    color: 'indigo',
    icon: 'BookOpen',
    description: 'Giáo án các khối lớp 6 - 12 phân bổ theo CV 5512/BGDĐT',
    parentId: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 25).toISOString()
  },
  {
    id: 'folder_tienganh_thpt',
    name: 'Tiếng Anh 12 - Luyện Thi THPT Quốc Gia',
    category: 'test_1period',
    color: 'sky',
    icon: 'Languages',
    description: 'Bộ đề thi thử ngữ pháp, từ vựng và bài đọc hiểu có đáp án chi tiết',
    parentId: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 20).toISOString()
  },
  {
    id: 'folder_slides_khtn',
    name: 'Slide Bài Giảng Khoa Học Tự Nhiên',
    category: 'slides',
    color: 'amber',
    icon: 'Presentation',
    description: 'Bài giảng trình chiếu PowerPoint & Canva tương tác',
    parentId: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 15).toISOString()
  },
  {
    id: 'folder_hsg_chuyende',
    name: 'Chuyên Đề Bồi Dưỡng Học Sinh Giỏi',
    category: 'worksheet',
    color: 'purple',
    icon: 'Award',
    description: 'Phiếu bài tập nâng cao, kỹ thuật giải nhanh và phương pháp tư duy',
    parentId: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString()
  }
];

export const presetResources: ResourceItem[] = [
  {
    id: 'res_toan9_hk2',
    title: 'Đề Thi Giữa Học Kỳ 2 Môn Toán 9 - Chuẩn Cấu Trúc GD&ĐT (Kèm Ma Trận & Đáp Án)',
    description: 'Đề kiểm tra 90 phút gồm phần trắc nghiệm 3 điểm và tự luận 7 điểm. Tích hợp bài toán thực tế hình học và hệ phương trình.',
    category: 'exam_final',
    subject: 'Toán',
    grade: 'Lớp 9',
    semester: 'HK2',
    schoolYear: '2025-2026',
    folderId: 'folder_toan9',
    tags: ['Toán 9', 'Giữa kỳ 2', 'Ma trận đề', 'Thi vào 10', 'Có đáp án'],
    fileType: 'docx',
    fileSize: 428000,
    fileName: 'De_Thi_Giua_HK2_Toan_9_Chuan_2026.docx',
    fileContentText: `ĐỀ KIỂM TRA GIỮA HỌC KỲ II - MÔN TOÁN 9
Thời gian làm bài: 90 phút (Không kể thời gian phát đề)

I. PHẦN TRẮC NGHIỆM KHÁCH QUAN (3,0 điểm)
Câu 1. Căn bậc hai số học của 81 là:
A. 9    B. -9    C. ±9    D. 81
Đáp án: A. Lời giải: Căn bậc hai số học của số dương a là số không âm x sao cho x² = a. Do đó √81 = 9.

Câu 2. Hệ phương trình { 2x + y = 5; x - y = 1 } có nghiệm duy nhất (x; y) là:
A. (2; 1)    B. (1; 2)    C. (3; -1)    D. (0; 5)
Đáp án: A. Lời giải: Cộng hai vế ta được 3x = 6 => x = 2 => y = 1.

Câu 3. Cho hàm số y = -2x². Kết luận nào sau đây là đúng?
A. Hàm số đồng biến khi x > 0 và nghịch biến khi x < 0.
B. Hàm số nghịch biến khi x > 0 và đồng biến khi x < 0.
C. Hàm số luôn đồng biến trên R.
D. Hàm số luôn nghịch biến trên R.
Đáp án: B.

II. PHẦN TỰ LUẬN (7,0 điểm)
Bài 1 (1.5 điểm): Cho biểu thức P = (√x / (√x + 2) + 1 / (√x - 2)) : ((x - 2) / (x - 4)) với x ≥ 0, x ≠ 4.
a) Rút gọn biểu thức P.
b) Tìm giá trị của x để P = 2.

Bài 2 (2.0 điểm): Một đội xe dự định điều một số xe cùng loại để chuyển 40 tấn hàng. Khi sắp khởi hành thì có 2 xe phải điều đi làm nhiệm vụ khác, nên mỗi xe còn lại phải chở thêm 1 tấn hàng nữa mới hết số hàng cần chuyển. Tính số xe dự định ban đầu của đội.`,
    isPinned: true,
    isFavorite: true,
    isPublic: true,
    shareCode: 'TOAN9-GK2-2026',
    viewCount: 42,
    downloadCount: 18,
    aiSummary: 'Đề kiểm tra chuẩn kiến thức kỹ năng Toán 9 bao gồm căn thức, hệ phương trình bậc nhất hai ẩn, hàm số bậc hai và bài toán giải bằng cách lập phương trình thực tế. Tỉ lệ 30% trắc nghiệm và 70% tự luận.',
    aiKeyTakeaways: [
      'Bao quát trọn vẹn chủ đề Đại số căn thức và Hệ phương trình',
      'Có bài toán giải toán bằng cách lập phương trình (Toán chuyển động/năng suất thực tế)',
      'Kèm lời giải và thang điểm chi tiết chuẩn bị cho kỳ thi tuyển sinh lớp 10'
    ],
    matrixStructure: {
      knowledgeLevels: [
        { name: 'Nhận biết', percentage: 30, questionCount: 4 },
        { name: 'Thông hiểu', percentage: 30, questionCount: 3 },
        { name: 'Vận dụng', percentage: 30, questionCount: 2 },
        { name: 'Vận dụng cao', percentage: 10, questionCount: 1 }
      ],
      topics: ['Căn thức bậc hai', 'Hệ phương trình bậc nhất', 'Hàm số bậc hai & Parabol', 'Góc với đường tròn']
    },
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString()
  },
  {
    id: 'res_giaoan_5512_van10',
    title: 'Kế Hoạch Bài Dạy Ngữ Văn 10 - Bài: Chiến Thắng Mtao Mxây (Trích Sử Thi Đam Săn) [Chuẩn 5512]',
    description: 'Giáo án thiết kế theo 4 hoạt động chuẩn Công văn 5512: Khởi động, Hình thành kiến thức mới, Luyện tập, Vận dụng. Đính kèm phiếu học tập và tiêu chí đánh giá Rubrics.',
    category: 'lesson_plan',
    subject: 'Ngữ Văn',
    grade: 'Lớp 10',
    semester: 'HK1',
    schoolYear: '2025-2026',
    folderId: 'folder_giaoan5512',
    tags: ['Ngữ Văn 10', 'Chuẩn 5512', 'Sử thi Đam Săn', 'Phiếu học tập', 'Rubrics đánh giá'],
    fileType: 'pdf',
    fileSize: 850000,
    fileName: 'KHBD_Ngu_Van_10_Chien_Thang_MtaoMxay_5512.pdf',
    fileContentText: `KẾ HOẠCH BÀI DẠY (THEO CÔNG VĂN 5512/BGDĐT)
MÔN: NGỮ VĂN 10 - BỘ SÁCH KẾT NỐI TRI THỨC VỚI CUỘC SỐNG
BÀI DẠY: CHIẾN THẮNG MTAO MXÂY (Trích sử thi Đam Săn)

I. MỤC TIÊU BÀI HỌC:
1. Về năng lực:
- Năng lực đặc thù: Nhận biết và phân tích được đặc điểm của thể loại sử thi anh hùng (không gian, thời gian, nhân vật người anh hùng, nghệ thuật miêu tả, ngôn ngữ so sánh phóng đại).
- Năng lực chung: Năng lực tự chủ và tự học qua việc chuẩn bị bài; năng lực giao tiếp và hợp tác qua thảo luận nhóm.

2. Về phẩm chất:
- Yêu nước và trân trọng những giá trị văn hóa truyền thống của cộng đồng các dân tộc Tây Nguyên.
- Tinh thần đoàn kết, khát vọng hòa bình và xây dựng cộng đồng vững mạnh.

II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU:
- Máy chiếu, slide bài giảng hình ảnh cồng chiêng Tây Nguyên và nhà rông Ê-đê.
- Phiếu học tập số 1: So sánh chân dung Đam Săn và Mtao Mxây qua 3 hiệp đấu.

III. TIẾN TRÌNH DẠY HỌC:
- Hoạt động 1: Khởi động (5 phút) - Nghe âm vang cồng chiêng và đoán nét văn hóa Tây Nguyên.
- Hoạt động 2: Hình thành kiến thức (30 phút) - Phân tích trận đấu và vẻ đẹp lý tưởng của Đam Săn.
- Hoạt động 3: Luyện tập (7 phút) - Rút ra đặc trưng nghệ thuật sử thi.
- Hoạt động 4: Vận dụng (3 phút) - Viết đoạn văn ngắn cảm nhận về vẻ đẹp người anh hùng.`,
    isPinned: true,
    isFavorite: true,
    isPublic: true,
    shareCode: 'VAN10-5512-DAMSAN',
    viewCount: 65,
    downloadCount: 29,
    aiSummary: 'Kế hoạch bài dạy chuẩn cấu trúc 5512 phân bổ mục tiêu rõ ràng về Năng lực - Phẩm chất, 4 bước hoạt động dạy học rõ thời lượng, tích hợp bộ câu hỏi gợi mở và tiêu chí đánh giá sản phẩm học sinh.',
    aiKeyTakeaways: [
      'Tuân thủ nghiêm ngặt tiến trình 4 hoạt động của Bộ Giáo dục',
      'Định lượng rõ hoạt động của Giáo viên và sản phẩm kỳ vọng của Học sinh',
      'Có sẵn thang đo Rubrics đánh giá phẩm chất và năng lực giao tiếp'
    ],
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString()
  },
  {
    id: 'res_tienganh12_thptqg',
    title: 'Bộ 50 Câu Trắc Nghiệm Trọng Tâm Ôn Thi THPT Quốc Gia Môn Tiếng Anh 2026',
    description: 'Chuyên đề Ngữ pháp & Từ vựng then chốt (Mệnh đề quan hệ, Câu điều kiện hỗn hợp, Đảo ngữ, Collocations, Phrasal Verbs & Đọc điền từ). Kèm giải thích chi tiết từng câu.',
    category: 'test_1period',
    subject: 'Tiếng Anh',
    grade: 'Lớp 12',
    semester: 'CaNam',
    schoolYear: '2025-2026',
    folderId: 'folder_tienganh_thpt',
    tags: ['Tiếng Anh 12', 'THPT Quốc Gia', '50 Câu trọng tâm', 'Collocations', 'Trắc nghiệm 100%'],
    fileType: 'docx',
    fileSize: 312000,
    fileName: '50_Cau_Trac_Nghiem_Tieng_Anh_THPTQG_2026.docx',
    fileContentText: `BỘ ĐỀ ÔN TẬP TRỌNG TÂM THPT QUỐC GIA 2026 - TIẾNG ANH
Chủ đề: Ngữ pháp & Cụm từ nâng cao

Question 1. Had she ______ harder during her high school years, she would be studying at a prestigious medical university now.
A. worked    B. work    C. working    D. been working
Answer: A. Explanation: Câu điều kiện hỗn hợp (Mixed conditional 3-2) diễn tả giả định trái với quá khứ và kết quả ở hiện tại. Cấu trúc đảo ngữ: Had + S + V3/ed, S + would + V-inf.

Question 2. The local government has decided to ______ down on illegal sand mining in the river.
A. break    B. crack    C. cut    D. bring
Answer: B. Explanation: Idiom/Phrasal verb: "crack down on something" mang nghĩa là trừng trị thẳng tay, áp dụng các biện pháp nghiêm khắc.

Question 3. Not until the teacher explained the formula twice ______ the logic behind it.
A. did the students understand
B. the students understood
C. did understand the students
D. had the students understood
Answer: A. Explanation: Cấu trúc đảo ngữ với "Not until + Clause/Time, Trợ động từ + S + V". Ở quá khứ dùng "did the students understand".

Question 4. Renewable energy sources such as solar and wind power are becoming ______ viable alternatives to fossil fuels.
A. economically    B. economy    C. economic    D. economize
Answer: A. Explanation: Vị trí cần một trạng từ (adverb) đứng trước tính từ "viable" để bổ nghĩa cho tính từ đó. "economically viable" = khả thi về mặt kinh tế.`,
    isPinned: false,
    isFavorite: true,
    isPublic: true,
    shareCode: 'ENG12-THPTQG-2026',
    viewCount: 88,
    downloadCount: 45,
    aiSummary: '50 câu hỏi trắc nghiệm tiếng Anh phân hóa cao bám sát định dạng đề thi Tốt nghiệp THPT mới, bao gồm các bẫy ngữ pháp thường gặp và thành ngữ phổ biến.',
    aiKeyTakeaways: [
      'Bao phủ các chuyên đề khó: Đảo ngữ, Câu điều kiện hỗn hợp, Cụm từ cố định',
      'Định dạng chuẩn đề thi Bộ GD&ĐT 2026',
      'Sẵn sàng nhập trực tiếp vào hệ thống phòng thi trực tuyến để học sinh làm bài'
    ],
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString()
  },
  {
    id: 'res_slide_ly11_quanghinh',
    title: 'Slide Bài Giảng Sinh Động: Khúc Xạ Ánh Sáng & Phản Xạ Toàn Phần (Vật Lý 11)',
    description: 'Bộ slide PowerPoint tương tác với hình ảnh mô phỏng hiện tượng ảo ảnh sa mạc, cáp quang internet và bài tập trắc nghiệm nhanh củng cố bài học.',
    category: 'slides',
    subject: 'Vật Lý',
    grade: 'Lớp 11',
    semester: 'HK2',
    schoolYear: '2025-2026',
    folderId: 'folder_slides_khtn',
    tags: ['Vật Lý 11', 'Quang hình', 'Khúc xạ ánh sáng', 'Slide bài giảng', 'Hình ảnh mô phỏng'],
    fileType: 'pptx',
    fileSize: 3450000,
    fileName: 'Slide_Vat_Ly_11_Khuc_Xa_Anh_Sang.pptx',
    fileContentText: `BÀI GIẢNG ĐIỆN TỬ VẬT LÝ 11
CHỦ ĐỀ: KHÚC XẠ ÁNH SÁNG & HIỆN TƯỢNG PHẢN XẠ TOÀN PHẦN

Slide 1: Tiêu đề và Mục tiêu bài học (Định luật Snell, góc khúc xạ, điều kiện phản xạ toàn phần).
Slide 2: Đặt vấn đề - Tại sao nhìn cây đũa cắm trong cốc nước lại có cảm giác bị gãy khúc?
Slide 3: Định luật khúc xạ ánh sáng: n1.sin(i) = n2.sin(r). Chiết suất tỉ đối và chiết suất tuyệt đối.
Slide 4: Hiện tượng phản xạ toàn phần: Điều kiện cần và đủ (Ánh sáng truyền từ môi trường chiết quang sang môi trường kém chiết quang hơn; góc tới i ≥ igh).
Slide 5: Ứng dụng thực tiễn: Cáp quang truyền dữ liệu tốc độ cao không suy hao, nội soi y học, hiện tượng ảo ảnh trên đường nhựa ngày hè.
Slide 6: Trò chơi Quiz trắc nghiệm 5 câu củng cố kiến thức tại lớp.`,
    isPinned: false,
    isFavorite: true,
    isPublic: true,
    shareCode: 'LY11-SLIDE-QUANGHOC',
    viewCount: 54,
    downloadCount: 22,
    aiSummary: 'Slide bài giảng trực quan hóa hiện tượng quang học với liên hệ thực tiễn sinh động (cáp quang internet, ảo ảnh sa mạc), thích hợp trình chiếu tương tác trên lớp học thông minh.',
    aiKeyTakeaways: [
      'Hình ảnh mô phỏng trực quan định luật khúc xạ',
      'Tích hợp câu hỏi tình huống thực tế tạo hứng thú học tập',
      'Định dạng PPTX dễ dàng tùy chỉnh theo từng tiết dạy'
    ],
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 120).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 50).toISOString()
  },
  {
    id: 'res_phieu_toan10_hsg',
    title: 'Chuyên Đề Bồi Dưỡng HSG: Bất Đẳng Thức Cauchy-Schwarz & Kỹ Thuật Đổi Biến',
    description: 'Tài liệu dành cho đội tuyển Học sinh Giỏi Toán THPT. Tổng hợp 30 bài toán bất đẳng thức đối xứng, kỹ thuật điểm rơi và phương pháp chuẩn hóa biến.',
    category: 'worksheet',
    subject: 'Toán',
    grade: 'Lớp 10',
    semester: 'CaNam',
    schoolYear: '2025-2026',
    folderId: 'folder_hsg_chuyende',
    tags: ['Toán 10', 'Bồi dưỡng HSG', 'Bất đẳng thức Cauchy', 'Kỹ thuật đổi biến', 'Bài tập nâng cao'],
    fileType: 'pdf',
    fileSize: 620000,
    fileName: 'Chuyen_De_HSG_Bat_Dang_Thuc_Toan_10.pdf',
    fileContentText: `CHUYÊN ĐỀ BỒI DƯỠNG HỌC SINH GIỎI TOÁN THPT
CHỦ ĐỀ: BẤT ĐẲNG THỨC & CỰC TRỊ ĐẠI SỐ

Phần 1: Kiến thức nền tảng và Bổ đề then chốt:
1. Bất đẳng thức AM-GM (Cauchy) dạng tổng quát.
2. Bất đẳng thức Bunhiacopxki (Cauchy-Schwarz) và dạng phân thức Engel.
3. Kỹ thuật cân bằng hệ số và tìm điểm rơi đối xứng.

Phần 2: Hệ thống bài tập có lời giải mẫu:
Bài 1: Cho các số thực dương a, b, c thỏa mãn a + b + c = 3.
Chứng minh rằng: a/(1 + b²) + b/(1 + c²) + c/(1 + a²) ≥ 3/2.
(Lời giải: Sử dụng kỹ thuật Cauchy ngược dấu).

Bài 2: Cho x, y, z > 0 thỏa mãn xyz = 1. Tìm giá trị nhỏ nhất của biểu thức:
P = 1/(x³(y + z)) + 1/(y³(z + x)) + 1/(z³(x + y)).
(Lời giải: Đổi biến u = 1/x, v = 1/y, w = 1/z kết hợp bất đẳng thức Cauchy-Schwarz dạng cộng mẫu).`,
    isPinned: false,
    isFavorite: false,
    isPublic: true,
    shareCode: 'TOAN-HSG-BATDANGTHUC',
    viewCount: 39,
    downloadCount: 15,
    aiSummary: 'Chuyên đề nâng cao chuyên sâu về Bất đẳng thức đại số và cực trị, cung cấp các kỹ thuật giải toán hiện đại cho kỳ thi Học sinh giỏi các cấp.',
    aiKeyTakeaways: [
      'Trình bày kỹ thuật Cauchy ngược dấu và dạng phân thức Engel',
      'Có hệ thống bài tập phân loại theo cấp độ từ cơ bản đến đỉnh cao',
      'Kèm lời giải phân tích tư duy tìm hướng đi bài toán'
    ],
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 160).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 80).toISOString()
  },
  {
    id: 'res_kiemtra15p_hoa12',
    title: 'Đề Kiểm Tra 15 Phút Hóa Học 12: Este & Lipit (Mã Đề 101 - 102 - 103 - 104)',
    description: 'Bộ 4 mã đề trắc nghiệm 15 phút ôn tập chương 1 Este - Lipit. Gồm 10 câu trắc nghiệm mỗi đề (4 nhận biết, 3 thông hiểu, 2 vận dụng, 1 vận dụng cao).',
    category: 'test_15m',
    subject: 'Hóa Học',
    grade: 'Lớp 12',
    semester: 'HK1',
    schoolYear: '2025-2026',
    tags: ['Hóa Học 12', '15 Phút', 'Este Lipit', 'Trộn 4 mã đề', 'Có đáp án'],
    fileType: 'docx',
    fileSize: 198000,
    fileName: 'De_Kiem_Tra_15P_Hoa_12_Este_Lipit_4MaDe.docx',
    fileContentText: `ĐỀ KIỂM TRA 15 PHÚT - HÓA HỌC 12 (MÃ ĐỀ 101)
Chương 1: Este - Lipit

Câu 1. Este nào sau đây có mùi thơm của chuối chín?
A. Etyl fomat    B. Isoamyl axetat    C. Benzyl axetat    D. Etyl butirat
Đáp án: B.

Câu 2. Thủy phân hoàn toàn 8,8 gam etyl axetat trong dung dịch NaOH đun nóng. Khối lượng muối natri axetat thu được là:
A. 8,2 gam    B. 4,1 gam    C. 16,4 gam    D. 6,8 gam
Đáp án: A. Lời giải: n(CH3COOC2H5) = 8.8 / 88 = 0.1 mol => n(CH3COONa) = 0.1 mol => m = 0.1 * 82 = 8.2 gam.

Câu 3. Chất béo triolein có công thức phân tử là:
A. (C17H33COO)3C3H5    B. (C17H35COO)3C3H5    C. (C15H31COO)3C3H5    D. (C17H31COO)3C3H5
Đáp án: A.`,
    isPinned: false,
    isFavorite: false,
    isPublic: true,
    shareCode: 'HOA12-15P-ESTE',
    viewCount: 31,
    downloadCount: 12,
    aiSummary: 'Đề kiểm tra nhanh 15 phút gồm 10 câu trắc nghiệm bao quát các khái niệm cốt lõi của Este - Lipit và bài toán thủy phân cơ bản.',
    aiKeyTakeaways: [
      'Gọn nhẹ, thời gian làm bài 15 phút chuẩn xác',
      'Đã soạn sẵn 4 mã đề tráo vị trí chống quay cóp',
      'Có thể bóc tách tạo nhanh phòng kiểm tra trực tuyến 15 phút'
    ],
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 200).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 90).toISOString()
  }
];
