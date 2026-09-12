import { ComputerExam } from "../../types/computerExam";

export const EXAM_LICH_SU_105: ComputerExam = {
  id: "exam-lich-su-105",
  title: "Đề Thi Thử Tốt Nghiệp THPT Trên Máy Tính - Môn Lịch Sử (Mã Đề 105)",
  subject: "Lịch Sử",
  grade: "Lớp 12 / THPT",
  durationMinutes: 50,
  examCode: "105",
  totalQuestions: 28,
  published: true,
  createdAt: "2026-03-10T08:00:00.000Z",
  updatedAt: new Date().toISOString(),
  questions: [
    // =========================================================================
    // PHẦN I: CÂU HỎI TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN (18 CÂU - 4.5 ĐIỂM)
    // =========================================================================
    {
      id: "su-p1-q1",
      number: 1,
      part: "I",
      type: "mcq",
      question: "Hội nghị thành lập Đảng Cộng sản Việt Nam đầu năm 1930 diễn ra tại đâu?",
      options: [
        "Hương Cảng (Cửu Long - Hồng Kông, Trung Quốc)",
        "Quảng Châu (Trung Quốc)",
        "Pác Bó (Cao Bằng, Việt Nam)",
        "Tân Trào (Tuyên Quang, Việt Nam)"
      ],
      correctAnswer: 0,
      explanation: "Hội nghị hợp nhất các tổ chức cộng sản diễn ra từ ngày 6/1/1930 tại Cửu Long (Hương Cảng, Trung Quốc) do Nguyễn Ái Quốc chủ trì.",
      points: 0.25
    },
    {
      id: "su-p1-q2",
      number: 2,
      part: "I",
      type: "mcq",
      question: "Chiến thắng quân sự nào của quân và dân ta đã làm phá sản hoàn toàn kế hoạch Nava của thực dân Pháp?",
      options: [
        "Chiến dịch Điện Biên Phủ (1954)",
        "Chiến dịch Biên giới thu - đông (1950)",
        "Chiến dịch Việt Bắc thu - đông (1947)",
        "Chiến thắng Ấp Bắc (1963)"
      ],
      correctAnswer: 0,
      explanation: "Chiến thắng lịch sử Điện Biên Phủ 'lừng lẫy năm châu, chấn động địa cầu' năm 1954 đã đập tan hoàn toàn kế hoạch Nava, buộc Pháp phải ký Hiệp định Giơnevơ.",
      points: 0.25
    },
    {
      id: "su-p1-q3",
      number: 3,
      part: "I",
      type: "mcq",
      question: "Tổ chức quốc tế nào được thành lập năm 1945 với mục tiêu duy trì hòa bình và an ninh thế giới?",
      options: ["Liên Hợp Quốc (UN)", "Hội Quốc Liên", "Hiệp hội các quốc gia Đông Nam Á (ASEAN)", "Liên minh châu Âu (EU)"],
      correctAnswer: 0,
      explanation: "Liên Hợp Quốc được thành lập chính thức vào ngày 24/10/1945 khi bản Hiến chương có hiệu lực.",
      points: 0.25
    },
    {
      id: "su-p1-q4",
      number: 4,
      part: "I",
      type: "mcq",
      question: "Thắng lợi của phong trào 'Đồng khởi' (1959 - 1960) đã chuyển cách mạng miền Nam từ thế:",
      options: [
        "Giữ gìn lực lượng sang thế tiến công",
        "Tiến công sang phòng ngự chiến lược",
        "Chiến tranh cục bộ sang Việt Nam hóa chiến tranh",
        "Đấu tranh chính trị sang chiến tranh giải phóng dân tộc"
      ],
      correctAnswer: 0,
      explanation: "Phong trào Đồng khởi giáng đòn nặng nề vào chính sách thực dân mới của Mỹ, làm lung lay chính quyền Ngô Đình Diệm, đánh dấu bước phát triển nhảy vọt của cách mạng miền Nam từ thế giữ gìn lực lượng sang thế tiến công.",
      points: 0.25
    },
    {
      id: "su-p1-q5",
      number: 5,
      part: "I",
      type: "mcq",
      question: "Văn kiện nào được coi là bản Tuyên ngôn Độc lập đầu tiên của nước Việt Nam Dân chủ Cộng hòa?",
      options: [
        "Tuyên ngôn Độc lập (2/9/1945)",
        "Lời kêu gọi toàn quốc kháng chiến (19/12/1946)",
        "Cương lĩnh chính trị đầu tiên của Đảng (1930)",
        "Bản Yêu sách của nhân dân An Nam (1919)"
      ],
      correctAnswer: 0,
      explanation: "Ngày 2/9/1945 tại Quảng trường Ba Đình, Chủ tịch Hồ Chí Minh đọc bản Tuyên ngôn Độc lập khai sinh ra nước Việt Nam Dân chủ Cộng hòa.",
      points: 0.25
    },
    {
      id: "su-p1-q6",
      number: 6,
      part: "I",
      type: "mcq",
      question: "Hiệp định Pa-ri về chấm dứt chiến tranh, lập lại hòa bình ở Việt Nam được ký kết vào năm nào?",
      options: ["1973", "1972", "1975", "1954"],
      correctAnswer: 0,
      explanation: "Hiệp định Pari được ký chính thức ngày 27/1/1973, buộc quân đội Mỹ và đồng minh phải rút toàn bộ khỏi miền Nam Việt Nam.",
      points: 0.25
    },
    {
      id: "su-p1-q7",
      number: 7,
      part: "I",
      type: "mcq",
      question: "Sự kiện nào đánh dấu sự sụp đổ hoàn toàn của chủ nghĩa thực dân cũ ở châu Phi?",
      options: [
        "Năm 1994, Nen-xơn Man-đê-la trở thành Tổng thống da đen đầu tiên ở Nam Phi",
        "Năm 1960, có 17 quốc gia châu Phi tuyên bố độc lập ('Năm châu Phi')",
        "Thắng lợi của cách mạng Ăng-gô-la và Mô-dăm-bích (1975)",
        "Ai Cập lật đổ chế độ quân chủ (1952)"
      ],
      correctAnswer: 2,
      explanation: "Năm 1975 với thắng lợi của nhân dân Mô-dăm-bích và Ăng-gô-la, chủ nghĩa thực dân cũ về cơ bản bị sụp đổ. Đến năm 1993-1994, chế độ phân biệt chủng tộc Apacthai ở Nam Phi bị xóa bỏ hoàn toàn.",
      points: 0.25
    },
    {
      id: "su-p1-q8",
      number: 8,
      part: "I",
      type: "mcq",
      question: "Đại hội đại biểu toàn quốc lần thứ VI của Đảng Cộng sản Việt Nam (12/1986) đã mở ra thời kỳ nào?",
      options: [
        "Công cuộc Đổi mới đất nước",
        "Kháng chiến chống Mỹ cứu nước",
        "Xây dựng chủ nghĩa xã hội ở miền Bắc",
        "Khôi phục kinh tế sau năm 1975"
      ],
      correctAnswer: 0,
      explanation: "Đại hội VI (12/1986) đã đề ra đường lối đổi mới toàn diện đất nước, trọng tâm là đổi mới kinh tế.",
      points: 0.25
    },
    {
      id: "su-p1-q9",
      number: 9,
      part: "I",
      type: "mcq",
      question: "Chiến dịch mở màn cho cuộc Tổng tiến công và nổi dậy Xuân 1975 là:",
      options: [
        "Chiến dịch Tây Nguyên",
        "Chiến dịch Huế - Đà Nẵng",
        "Chiến dịch Hồ Chí Minh",
        "Chiến dịch Đường 14 - Phước Long"
      ],
      correctAnswer: 0,
      explanation: "Chiến dịch Tây Nguyên (bắt đầu từ trận mở màn then chốt Buôn Ma Thuột ngày 10/3/1975) đã mở ra cuộc Tổng tiến công và nổi dậy Xuân 1975.",
      points: 0.25
    },
    {
      id: "su-p1-q10",
      number: 10,
      part: "I",
      type: "mcq",
      question: "Chính sách đối ngoại nhất quán của Liên Xô sau Chiến tranh thế giới thứ hai là:",
      options: [
        "Bảo vệ hòa bình thế giới và ủng hộ phong trào giải phóng dân tộc",
        "Đẩy mạnh chạy đua vũ trang với khối Tây Âu",
        "Thực hiện chiến lược toàn cầu nhằm thiết lập trật tự đơn cực",
        "Chỉ quan hệ kinh tế với các nước trong khối Warszawa"
      ],
      correctAnswer: 0,
      explanation: "Liên Xô thực hiện đường lối đối ngoại hòa bình, tích cực ủng hộ phong trào giải phóng dân tộc và phong trào công nhân quốc tế.",
      points: 0.25
    },
    {
      id: "su-p1-q11",
      number: 11,
      part: "I",
      type: "mcq",
      question: "Hình thức đấu tranh chủ yếu trong phong trào cách mạng 1930 - 1931 ở Việt Nam là:",
      options: [
        "Bãi công, biểu tình kết hợp đấu tranh chính trị và vũ trang",
        "Đấu tranh nghị trường và báo chí công khai",
        "Đấu tranh vũ trang khởi nghĩa từng phần",
        "Vận động ngoại giao kết hợp chiến tranh du kích"
      ],
      correctAnswer: 0,
      explanation: "Phong trào 1930 - 1931 kết hợp bãi công của công nhân với biểu tình vũ trang của nông dân, đỉnh cao là thành lập Xô viết Nghệ - Tĩnh.",
      points: 0.25
    },
    {
      id: "su-p1-q12",
      number: 12,
      part: "I",
      type: "mcq",
      question: "Sự kiện nào đánh dấu cuộc Chiến tranh Lạnh giữa hai phe tư bản chủ nghĩa và xã hội chủ nghĩa chính thức bắt đầu?",
      options: [
        "Thông điệp của Tổng thống Mỹ Truman tại Quốc hội Mỹ (1947)",
        "Sự thành lập khối quân sự NATO (1949)",
        "Sự ra đời của Kế hoạch Mác-san (1947)",
        "Cuộc khủng hoảng tên lửa Cuba (1962)"
      ],
      correctAnswer: 0,
      explanation: "Tháng 3/1947, Tổng thống Truman đọc thông điệp tại Quốc hội Mỹ khẳng định sự tồn tại của Liên Xô là nguy cơ đe dọa, chính thức khởi đầu Chiến tranh Lạnh.",
      points: 0.25
    },
    {
      id: "su-p1-q13",
      number: 13,
      part: "I",
      type: "mcq",
      question: "Địa danh nào sau đây được chọn làm căn cứ địa chính của cách mạng Việt Nam trong cuộc kháng chiến chống thực dân Pháp (1946 - 1954)?",
      options: ["Việt Bắc", "Tây Bắc", "Khu 5", "Nam Bộ"],
      correctAnswer: 0,
      explanation: "Chiến khu Việt Bắc (Cao - Bắc - Lạng - Hà - Tuyên - Thái) là 'Thủ đô kháng chiến', căn cứ địa đầu não của Trung ương Đảng và Chính phủ.",
      points: 0.25
    },
    {
      id: "su-p1-q14",
      number: 14,
      part: "I",
      type: "mcq",
      question: "Nội dung nào sau đây là ý nghĩa lịch sử to lớn của Cách mạng tháng Tám năm 1945 ở Việt Nam?",
      options: [
        "Lật đổ ách thống trị của phát xít Nhật và chế độ phong kiến, lập nên nước Việt Nam Dân chủ Cộng hòa",
        "Hoàn thành triệt để cuộc cách mạng ruộng đất ở nông thôn",
        "Buộc đế quốc Mỹ phải rút quân về nước",
        "Đưa Việt Nam gia nhập Hiệp hội các quốc gia Đông Nam Á (ASEAN)"
      ],
      correctAnswer: 0,
      explanation: "Cách mạng tháng Tám 1945 đã lật đổ ách thống trị của phát xít Nhật, chấm dứt ngai vàng phong kiến hàng nghìn năm, mở ra kỷ nguyên độc lập, tự do.",
      points: 0.25
    },
    {
      id: "su-p1-q15",
      number: 15,
      part: "I",
      type: "mcq",
      question: "Việt Nam chính thức trở thành thành viên thứ 149 của Liên Hợp Quốc vào năm nào?",
      options: ["1977", "1975", "1979", "1995"],
      correctAnswer: 0,
      explanation: "Ngày 20/9/1977, tại khóa họp 32 Đại hội đồng Liên Hợp Quốc, Việt Nam chính thức được công nhận là thành viên thứ 149.",
      points: 0.25
    },
    {
      id: "su-p1-q16",
      number: 16,
      part: "I",
      type: "mcq",
      question: "Nguyên nhân quyết định nhất dẫn đến thắng lợi của cuộc kháng chiến chống Mỹ, cứu nước (1954 - 1975) là:",
      options: [
        "Sự lãnh đạo đúng đắn, sáng suốt của Đảng Cộng sản Việt Nam",
        "Sự ủng hộ to lớn của các nước xã hội chủ nghĩa anh em",
        "Tinh thần đoàn kết chiến đấu của nhân dân ba nước Đông Dương",
        "Phong trào phản chiến mạnh mẽ của nhân dân tiến bộ Mỹ"
      ],
      correctAnswer: 0,
      explanation: "Nguyên nhân quyết định hàng đầu mọi thắng lợi của cách mạng Việt Nam là sự lãnh đạo tài tình, sáng suốt của Đảng Cộng sản Việt Nam.",
      points: 0.25
    },
    {
      id: "su-p1-q17",
      number: 17,
      part: "I",
      type: "mcq",
      question: "Năm 1967, Hiệp hội các quốc gia Đông Nam Á (ASEAN) được thành lập tại đâu?",
      options: ["Băng Cốc (Thái Lan)", "Gia-các-ta (In-đô-nê-xi-a)", "Kua-la Lăm-pơ (Ma-lai-xi-a)", "Ma-ni-la (Phi-líp-pin)"],
      correctAnswer: 0,
      explanation: "Ngày 8/8/1967, Tuyên ngôn Băng Cốc (Thái Lan) được ký kết bởi 5 nước sáng lập: Indonesia, Malaysia, Philippines, Singapore và Thái Lan.",
      points: 0.25
    },
    {
      id: "su-p1-q18",
      number: 18,
      part: "I",
      type: "mcq",
      question: "Xu thế phát triển chủ đạo của thế giới sau khi Chiến tranh Lạnh chấm dứt là:",
      options: [
        "Hòa hoãn, hợp tác và phát triển kinh tế",
        "Đối đầu gay gắt giữa hai khối quân sự",
        "Chiến tranh tổng lực giữa các nước lớn",
        "Đóng cửa biên giới quốc gia để tự cung tự cấp"
      ],
      correctAnswer: 0,
      explanation: "Sau Chiến tranh Lạnh, các quốc gia đều điều chỉnh chiến lược phát triển lấy kinh tế làm trọng tâm, xu thế chủ đạo là hòa bình, hữu nghị, hợp tác cùng phát triển.",
      points: 0.25
    },

    // =========================================================================
    // PHẦN II: CÂU HỎI TRẮC NGHIỆM ĐÚNG / SAI (4 CÂU - 4.0 ĐIỂM)
    // =========================================================================
    {
      id: "su-p2-q19",
      number: 19,
      part: "II",
      type: "true_false",
      question: "Về Chiến dịch Điện Biên Phủ năm 1954. Xét tính đúng/sai của các nhận định lịch sử sau:",
      tfStatements: [
        { id: "su-19-a", label: "a", text: "Đại tướng Võ Nguyên Giáp là Tổng tư lệnh kiêm Chỉ huy trưởng Chiến dịch.", isCorrect: true },
        { id: "su-19-b", label: "b", text: "Phương châm tác chiến ban đầu của ta là 'đánh chắc, tiến chắc', sau đó chuyển sang 'đánh nhanh, thắng nhanh'.", isCorrect: false },
        { id: "su-19-c", label: "c", text: "Chiến dịch diễn ra qua 3 đợt tiến công liên tục từ ngày 13/3/1954 đến chiều ngày 7/5/1954.", isCorrect: true },
        { id: "su-19-d", label: "d", text: "Tướng Đờ Cát-xtơ-ri và toàn bộ cơ quan tham mưu tập đoàn cứ điểm bị bắt sống tại hầm chỉ huy.", isCorrect: true }
      ],
      explanation: "• Đại tướng Võ Nguyên Giáp là Tổng tư lệnh chiến dịch $\\rightarrow$ a ĐÚNG.\n• Phương châm ban đầu là 'đánh nhanh, thắng nhanh', sau đó Đại tướng đã sáng suốt quyết định chuyển sang 'đánh chắc, tiến chắc' $\\rightarrow$ b SAI (đảo ngược thứ tự).\n• Chiến dịch gồm 3 đợt từ 13/3 đến 7/5/1954 $\\rightarrow$ c ĐÚNG.\n• Chiều 7/5/1954, lá cờ 'Quyết chiến quyết thắng' tung bay trên nóc hầm Đờ Cát, toàn bộ bộ chỉ huy Pháp bị bắt $\\rightarrow$ d ĐÚNG.",
      points: 1.0
    },
    {
      id: "su-p2-q20",
      number: 20,
      part: "II",
      type: "true_false",
      question: "Về Cách mạng tháng Tám năm 1945 ở Việt Nam. Xét tính đúng/sai của các sự kiện sau:",
      tfStatements: [
        { id: "su-20-a", label: "a", text: "Hội nghị toàn quốc của Đảng họp tại Tân Trào (Tuyên Quang) quyết định phát động Tổng khởi nghĩa giành chính quyền.", isCorrect: true },
        { id: "su-20-b", label: "b", text: "Bốn tỉnh giành chính quyền sớm nhất trong cả nước là Bắc Giang, Hải Dương, Hà Tĩnh và Quảng Nam.", isCorrect: true },
        { id: "su-20-c", label: "c", text: "Tổng khởi nghĩa tháng Tám diễn ra trong vòng 15 ngày từ ngày 14/8 đến ngày 28/8/1945.", isCorrect: true },
        { id: "su-20-d", label: "d", text: "Vua Bảo Đại thoái vị ngày 30/8/1945 tại Huế với câu nói nổi tiếng: 'Thà làm dân một nước độc lập hơn làm vua một nước nô lệ'.", isCorrect: true }
      ],
      explanation: "Tất cả 4 khẳng định a, b, c, d đều là các cứ liệu lịch sử chuẩn xác trong sách giáo khoa Lịch Sử 12 của Bộ GD&ĐT.",
      points: 1.0
    },
    {
      id: "su-p2-q21",
      number: 21,
      part: "II",
      type: "true_false",
      question: "Về cuộc Tổng tiến công và nổi dậy Xuân 1975 giải phóng hoàn toàn miền Nam. Xét tính đúng/sai:",
      tfStatements: [
        { id: "su-21-a", label: "a", text: "Chiến dịch giải phóng Sài Gòn - Gia Định được mang tên Chiến dịch Hồ Chí Minh.", isCorrect: true },
        { id: "su-21-b", label: "b", text: "Xe tăng 390 và 843 húc đổ cổng Dinh Độc Lập vào lúc 11 giờ 30 phút ngày 30 tháng 4 năm 1975.", isCorrect: true },
        { id: "su-21-c", label: "c", text: "Tổng thống ngụy quyền Sài Gòn lúc này là Nguyễn Văn Thiệu trực tiếp tuyên bố đầu hàng không điều kiện.", isCorrect: false },
        { id: "su-21-d", label: "d", text: "Thắng lợi năm 1975 đã chấm dứt hoàn toàn 21 năm kháng chiến chống Mỹ và 30 năm chiến tranh giải phóng dân tộc.", isCorrect: true }
      ],
      explanation: "• Chiến dịch giải phóng Sài Gòn mang tên Bác $\\rightarrow$ a ĐÚNG.\n• Xe tăng húc đổ cổng Dinh Độc Lập lúc 11h30 trưa 30/4/1975 $\\rightarrow$ b ĐÚNG.\n• Người đọc lời tuyên bố đầu hàng không điều kiện tại Đài phát thanh Sài Gòn là Tổng thống Dương Văn Minh (Nguyễn Văn Thiệu đã từ chức và bỏ trốn ra nước ngoài trước đó) $\\rightarrow$ c SAI.\n• Chấm dứt 21 năm kháng chiến chống Mỹ (1954-1975) và 30 năm chiến tranh giải phóng (1945-1975) $\\rightarrow$ d ĐÚNG.",
      points: 1.0
    },
    {
      id: "su-p2-q22",
      number: 22,
      part: "II",
      type: "true_false",
      question: "Về sự hình thành trật tự thế giới hai cực I-an-ta và quan hệ quốc tế. Xét tính đúng/sai:",
      tfStatements: [
        { id: "su-22-a", label: "a", text: "Hội nghị Ianta (2/1945) có sự tham gia của nguyên thủ ba cường quốc: Liên Xô, Mỹ và Anh.", isCorrect: true },
        { id: "su-22-b", label: "b", text: "Theo thỏa thuận Ianta, vùng Tây Âu và Tây Đức thuộc phạm vi ảnh hưởng của Liên Xô.", isCorrect: false },
        { id: "su-22-c", label: "c", text: "Năm 1949, tổ chức Hiệp ước Bắc Đại Tây Dương (NATO) được thành lập dưới sự chi phối của Mỹ.", isCorrect: true },
        { id: "su-22-d", label: "d", text: "Tháng 12/1989, tại đảo Manta, Gorbachev và Bush (cha) chính thức tuyên bố chấm dứt Chiến tranh Lạnh.", isCorrect: true }
      ],
      explanation: "• Hội nghị Ianta gồm Stalin (Liên Xô), Roosevelt (Mỹ), Churchill (Anh) $\\rightarrow$ a ĐÚNG.\n• Tây Âu và Tây Đức thuộc ảnh hưởng của Mỹ và Anh; Đông Đức và Đông Âu thuộc ảnh hưởng của Liên Xô $\\rightarrow$ b SAI.\n• NATO thành lập năm 1949 $\\rightarrow$ c ĐÚNG.\n• Manta 1989 tuyên bố chấm dứt Chiến tranh Lạnh $\\rightarrow$ d ĐÚNG.",
      points: 1.0
    },

    // =========================================================================
    // PHẦN III: CÂU HỎI TRẮC NGHIỆM TRẢ LỜI NGẮN (6 CÂU - 1.5 ĐIỂM)
    // =========================================================================
    {
      id: "su-p3-q23",
      number: 23,
      part: "III",
      type: "short_answer",
      question: "Chiến thắng 'Điện Biên Phủ trên không' đánh bại hoàn toàn cuộc tập kích chiến lược bằng máy bay B-52 của đế quốc Mỹ vào thủ đô Hà Nội và miền Bắc diễn ra trong bao nhiêu ngày đêm cuối năm 1972?",
      shortAnswerKey: "12",
      explanation: "Cuộc chiến đấu kiên cường đánh bại máy bay B-52 diễn ra liên tục trong 12 ngày đêm từ ngày 18/12 đến 29/12/1972.",
      points: 0.25
    },
    {
      id: "su-p3-q24",
      number: 24,
      part: "III",
      type: "short_answer",
      question: "Nước Cộng hòa Xã hội Chủ nghĩa Việt Nam chính thức gia nhập Hiệp hội các quốc gia Đông Nam Á (ASEAN) vào năm nào? (Nhập số năm gồm 4 chữ số, ví dụ: 1995).",
      shortAnswerKey: "1995",
      explanation: "Ngày 28/7/1995, tại Hội nghị Bộ trưởng Ngoại giao ASEAN lần thứ 28 tại Brunei, Việt Nam chính thức trở thành thành viên thứ 7 của ASEAN.",
      points: 0.25
    },
    {
      id: "su-p3-q25",
      number: 25,
      part: "III",
      type: "short_answer",
      question: "Năm 1960 được lịch sử thế giới ghi nhận là 'Năm châu Phi' vì có bao nhiêu quốc gia tại châu lục này tuyên bố giành được độc lập?",
      shortAnswerKey: "17",
      explanation: "Năm 1960 có 17 quốc gia châu Phi tuyên bố độc lập, làm sụp đổ từng mảng lớn hệ thống thuộc địa của chủ nghĩa thực dân.",
      points: 0.25
    },
    {
      id: "su-p3-q26",
      number: 26,
      part: "III",
      type: "short_answer",
      question: "Đảng Cộng sản Việt Nam tiến hành cuộc vận động cách mạng dân chủ trong giai đoạn 1936 - 1939 kéo dài trong bao nhiêu năm?",
      shortAnswerKey: "3",
      explanation: "Giai đoạn 1936 - 1939 kéo dài 3 năm đấu tranh đòi tự do, dân sinh, dân chủ, cơm áo và hòa bình.",
      points: 0.25
    },
    {
      id: "su-p3-q27",
      number: 27,
      part: "III",
      type: "short_answer",
      question: "Hiệp định Giơ-ne-vơ về chấm dứt chiến tranh, lập lại hòa bình ở Đông Dương được ký kết vào năm nào?",
      shortAnswerKey: "1954",
      explanation: "Hiệp định Giơnevơ được ký kết ngày 21/7/1954 công nhận độc lập, chủ quyền, thống nhất và toàn vẹn lãnh thổ của 3 nước Việt Nam, Lào, Campuchia.",
      points: 0.25
    },
    {
      id: "su-p3-q28",
      number: 28,
      part: "III",
      type: "short_answer",
      question: "Cuộc Tổng tiến công và nổi dậy Tết Mậu Thân của quân và dân ta diễn ra vào năm nào?",
      shortAnswerKey: "1968",
      explanation: "Cuộc Tổng tiến công và nổi dậy Tết Mậu Thân diễn ra vào năm 1968, giáng đòn quyết định vào chiến lược 'Chiến tranh cục bộ' của Mỹ.",
      points: 0.25
    }
  ]
};
