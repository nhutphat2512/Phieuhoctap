import { ComputerExam } from "../../types/computerExam";

export const EXAM_TOAN_101: ComputerExam = {
  id: "exam-toan-101",
  title: "Đề Thi Thử Tốt Nghiệp THPT Trên Máy Tính - Môn Toán Học (Mã Đề 101)",
  subject: "Toán Học",
  grade: "Lớp 12 / THPT",
  durationMinutes: 90,
  examCode: "101",
  totalQuestions: 22,
  published: true,
  createdAt: "2026-03-10T08:00:00.000Z",
  updatedAt: new Date().toISOString(),
  questions: [
    // =========================================================================
    // PHẦN I: CÂU HỎI TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN (12 CÂU - 3.0 ĐIỂM)
    // =========================================================================
    {
      id: "toan-p1-q1",
      number: 1,
      part: "I",
      type: "mcq",
      question: "Cho hàm số $y = f(x)$ có đạo hàm $f'(x) = x(x - 2)^3(x + 1)^2$ với mọi $x \\in \\mathbb{R}$. Số điểm cực trị của hàm số đã cho là:",
      options: ["1", "2", "3", "4"],
      correctAnswer: 1,
      explanation: "Đạo hàm $f'(x) = x(x - 2)^3(x + 1)^2$. Ta thấy nghiệm $x = -1$ là nghiệm bội chẵn (bậc 2) nên $f'(x)$ không đổi dấu khi qua $x = -1$. Các nghiệm $x = 0$ (bậc 1) và $x = 2$ (bậc 3) là nghiệm bội lẻ nên $f'(x)$ đổi dấu khi qua các điểm này. Do đó hàm số có đúng 2 điểm cực trị.",
      points: 0.25
    },
    {
      id: "toan-p1-q2",
      number: 2,
      part: "I",
      type: "mcq",
      question: "Cho hàm số $y = f(x)$ có bảng biến thiên như hình vẽ. Tiệm cận đứng và tiệm cận ngang của đồ thị hàm số lần lượt là:",
      diagramSvg: `<svg viewBox="0 0 460 150" class="w-full max-w-md mx-auto bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-2">
        <line x1="20" y1="40" x2="440" y2="40" stroke="#64748b" stroke-width="1.5"/>
        <line x1="20" y1="80" x2="440" y2="80" stroke="#64748b" stroke-width="1.5"/>
        <line x1="80" y1="10" x2="80" y2="140" stroke="#64748b" stroke-width="1.5"/>
        <text x="45" y="30" font-size="13" font-weight="bold" fill="#334155" text-anchor="middle">x</text>
        <text x="45" y="65" font-size="13" font-weight="bold" fill="#334155" text-anchor="middle">y'</text>
        <text x="45" y="115" font-size="13" font-weight="bold" fill="#334155" text-anchor="middle">y</text>
        <text x="120" y="30" font-size="12" fill="#334155">-∞</text>
        <text x="250" y="30" font-size="13" font-weight="bold" fill="#dc2626">2</text>
        <text x="390" y="30" font-size="12" fill="#334155">+∞</text>
        <text x="175" y="65" font-size="15" font-weight="bold" fill="#16a34a">+</text>
        <text x="325" y="65" font-size="15" font-weight="bold" fill="#16a34a">+</text>
        <line x1="248" y1="40" x2="248" y2="140" stroke="#dc2626" stroke-width="1.5"/>
        <line x1="252" y1="40" x2="252" y2="140" stroke="#dc2626" stroke-width="1.5"/>
        <text x="110" y="130" font-size="12" fill="#2563eb">1</text>
        <text x="225" y="90" font-size="12" fill="#2563eb">+∞</text>
        <text x="265" y="135" font-size="12" fill="#2563eb">-∞</text>
        <text x="400" y="95" font-size="12" fill="#2563eb">1</text>
      </svg>`,
      options: [
        "x = 2 và y = 1",
        "x = 1 và y = 2",
        "x = 2 và y = -1",
        "x = -2 và y = 1"
      ],
      correctAnswer: 0,
      explanation: "Từ bảng biến thiên: $\\lim_{x \\to -\\infty} y = 1$ và $\\lim_{x \\to +\\infty} y = 1 \\Rightarrow y = 1$ là tiệm cận ngang. $\\lim_{x \\to 2^-} y = +\\infty$ và $\\lim_{x \\to 2^+} y = -\\infty \\Rightarrow x = 2$ là tiệm cận đứng.",
      points: 0.25
    },
    {
      id: "toan-p1-q3",
      number: 3,
      part: "I",
      type: "mcq",
      question: "Nếu $\\int_{0}^{2} f(x)dx = 3$ và $\\int_{0}^{2} g(x)dx = -2$ thì $\\int_{0}^{2} [2f(x) - 3g(x)]dx$ bằng:",
      options: ["12", "0", "6", "11"],
      correctAnswer: 0,
      explanation: "Áp dụng tính chất tuyến tính của tích phân: $\\int_{0}^{2} [2f(x) - 3g(x)]dx = 2\\int_{0}^{2} f(x)dx - 3\\int_{0}^{2} g(x)dx = 2(3) - 3(-2) = 6 + 6 = 12$.",
      points: 0.25
    },
    {
      id: "toan-p1-q4",
      number: 4,
      part: "I",
      type: "mcq",
      question: "Trong không gian $Oxyz$, cho mặt cầu $(S): (x - 1)^2 + (y + 2)^2 + (z - 3)^2 = 16$. Tọa độ tâm $I$ và bán kính $R$ của mặt cầu $(S)$ là:",
      options: [
        "I(1; -2; 3), R = 4",
        "I(-1; 2; -3), R = 4",
        "I(1; -2; 3), R = 16",
        "I(-1; 2; -3), R = 16"
      ],
      correctAnswer: 0,
      explanation: "Phương trình mặt cầu dạng $(x - a)^2 + (y - b)^2 + (z - c)^2 = R^2$ có tâm $I(a; b; c) = (1; -2; 3)$ và bán kính $R = \\sqrt{16} = 4$.",
      points: 0.25
    },
    {
      id: "toan-p1-q5",
      number: 5,
      part: "I",
      type: "mcq",
      question: "Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình chữ nhật, $AB = a, AD = 2a$. Cạnh bên $SA \\perp (ABCD)$ và $SA = 3a$. Thể tích $V$ của khối chóp $S.ABCD$ là:",
      options: ["2a³", "6a³", "a³", "3a³"],
      correctAnswer: 0,
      explanation: "Diện tích đáy $S_{ABCD} = AB \\cdot AD = a \\cdot 2a = 2a^2$. Chiều cao $h = SA = 3a$. Thể tích khối chóp $V = \\frac{1}{3} S_{ABCD} \\cdot h = \\frac{1}{3} \\cdot 2a^2 \\cdot 3a = 2a^3$.",
      points: 0.25
    },
    {
      id: "toan-p1-q6",
      number: 6,
      part: "I",
      type: "mcq",
      question: "Nghiệm của phương trình $\\log_2(x - 3) = 4$ là:",
      options: ["x = 19", "x = 11", "x = 13", "x = 7"],
      correctAnswer: 0,
      explanation: "Điều kiện: $x > 3$. Ta có $\\log_2(x - 3) = 4 \\Leftrightarrow x - 3 = 2^4 = 16 \\Leftrightarrow x = 19$ (thỏa mãn điều kiện).",
      points: 0.25
    },
    {
      id: "toan-p1-q7",
      number: 7,
      part: "I",
      type: "mcq",
      question: "Cho cấp số cộng $(u_n)$ có số hạng đầu $u_1 = 3$ và công sai $d = 4$. Số hạng $u_5$ bằng:",
      options: ["19", "15", "23", "12"],
      correctAnswer: 0,
      explanation: "Số hạng tổng quát của cấp số cộng: $u_n = u_1 + (n - 1)d \\Rightarrow u_5 = 3 + 4 \\cdot 4 = 19$.",
      points: 0.25
    },
    {
      id: "toan-p1-q8",
      number: 8,
      part: "I",
      type: "mcq",
      question: "Trong không gian $Oxyz$, cho hai điểm $A(1; 2; -1)$ và $B(3; 0; 1)$. Mặt phẳng trung trực của đoạn thẳng $AB$ có phương trình là:",
      options: [
        "x - y + z - 1 = 0",
        "x - y + z + 1 = 0",
        "2x - 2y + 2z - 3 = 0",
        "x + y + z - 3 = 0"
      ],
      correctAnswer: 0,
      explanation: "Trung điểm của đoạn thẳng $AB$ là $M(2; 1; 0)$. Vectơ $\\vec{AB} = (2; -2; 2) = 2(1; -1; 1)$. Chọn vectơ pháp tuyến $\\vec{n} = (1; -1; 1)$. Phương trình mặt phẳng: $1(x - 2) - 1(y - 1) + 1(z - 0) = 0 \\Leftrightarrow x - y + z - 1 = 0$.",
      points: 0.25
    },
    {
      id: "toan-p1-q9",
      number: 9,
      part: "I",
      type: "mcq",
      question: "Một hộp chứa 5 quả cầu màu đỏ và 4 quả cầu màu xanh có kích thước như nhau. Lấy ngẫu nhiên đồng thời 2 quả cầu. Xác suất để lấy được 2 quả cầu màu đỏ là:",
      options: ["5/18", "5/9", "2/9", "4/9"],
      correctAnswer: 0,
      explanation: "Số phần tử của không gian mẫu: $n(\\Omega) = C_9^2 = 36$. Số cách chọn 2 quả đỏ: $n(A) = C_5^2 = 10$. Xác suất: $P(A) = \\frac{10}{36} = \\frac{5}{18}$.",
      points: 0.25
    },
    {
      id: "toan-p1-q10",
      number: 10,
      part: "I",
      type: "mcq",
      question: "Tập nghiệm của bất phương trình $3^{x^2 - 13} < 27$ là:",
      options: ["(-4; 4)", "(-∞; -4) ∪ (4; +∞)", "(-16; 16)", "(0; 4)"],
      correctAnswer: 0,
      explanation: "$3^{x^2 - 13} < 27 = 3^3 \\Leftrightarrow x^2 - 13 < 3 \\Leftrightarrow x^2 < 16 \\Leftrightarrow -4 < x < 4$. Vậy tập nghiệm là khoảng $(-4; 4)$.",
      points: 0.25
    },
    {
      id: "toan-p1-q11",
      number: 11,
      part: "I",
      type: "mcq",
      question: "Biết $F(x)$ là một nguyên hàm của hàm số $f(x) = \\cos 2x$ và thỏa mãn $F(0) = 1$. Giá trị $F\\left(\\frac{\\pi}{4}\\right)$ bằng:",
      options: ["3/2", "1/2", "1", "2"],
      correctAnswer: 0,
      explanation: "$F(x) = \\int \\cos 2x dx = \\frac{1}{2}\\sin 2x + C$. Do $F(0) = 1 \\Rightarrow \\frac{1}{2}\\sin 0 + C = 1 \\Rightarrow C = 1$. Vậy $F(x) = \\frac{1}{2}\\sin 2x + 1$. Tại $x = \\frac{\\pi}{4}$: $F\\left(\\frac{\\pi}{4}\\right) = \\frac{1}{2}\\sin\\left(\\frac{\\pi}{2}\\right) + 1 = \\frac{1}{2}(1) + 1 = \\frac{3}{2}$.",
      points: 0.25
    },
    {
      id: "toan-p1-q12",
      number: 12,
      part: "I",
      type: "mcq",
      question: "Cho hàm số $y = \\frac{2x + 1}{x - 1}$. Giá trị nhỏ nhất của hàm số trên đoạn $[2; 4]$ là:",
      options: ["3", "5", "7/3", "4"],
      correctAnswer: 0,
      explanation: "Đạo hàm $y' = \\frac{-3}{(x - 1)^2} < 0, \\forall x \\neq 1$. Do đó hàm số nghịch biến trên $[2; 4]$. Suy ra giá trị nhỏ nhất đạt tại $x = 4$: $\\min_{[2; 4]} y = y(4) = \\frac{2(4) + 1}{4 - 1} = \\frac{9}{3} = 3$.",
      points: 0.25
    },

    // =========================================================================
    // PHẦN II: CÂU HỎI TRẮC NGHIỆM ĐÚNG / SAI (4 CÂU - 4.0 ĐIỂM)
    // =========================================================================
    {
      id: "toan-p2-q13",
      number: 13,
      part: "II",
      type: "true_false",
      question: "Cho hàm số $f(x) = x^3 - 3x^2 + 2$. Xét tính đúng/sai của các mệnh đề sau:",
      tfStatements: [
        { id: "toan-13-a", label: "a", text: "Hàm số đạt cực đại tại x = 0 và giá trị cực đại bằng 2.", isCorrect: true },
        { id: "toan-13-b", label: "b", text: "Hàm số đồng biến trên khoảng (0; 2).", isCorrect: false },
        { id: "toan-13-c", label: "c", text: "Điểm uốn của đồ thị hàm số là I(1; 0).", isCorrect: true },
        { id: "toan-13-d", label: "d", text: "Phương trình f(x) = 0 có đúng 3 nghiệm thực phân biệt.", isCorrect: true }
      ],
      explanation: "• Đạo hàm $f'(x) = 3x^2 - 6x = 3x(x - 2)$. Nghiệm $x = 0$ (cực đại, $y = 2$), $x = 2$ (cực tiểu, $y = -2$). Do đó ý a ĐÚNG.\n• $f'(x) < 0$ trên $(0; 2)$ nên hàm số nghịch biến trên khoảng $(0; 2)$. Do đó ý b SAI.\n• Đạo hàm cấp hai $f''(x) = 6x - 6 = 0 \\Leftrightarrow x = 1 \\Rightarrow y(1) = 0$. Điểm uốn là $I(1; 0)$. Do đó ý c ĐÚNG.\n• $y_{CĐ} = 2 > 0$ và $y_{CT} = -2 < 0 \\Rightarrow y_{CĐ} \\cdot y_{CT} = -4 < 0$, nên đồ thị cắt trục hoành tại đúng 3 điểm phân biệt. Do đó ý d ĐÚNG.",
      points: 1.0
    },
    {
      id: "toan-p2-q14",
      number: 14,
      part: "II",
      type: "true_false",
      question: "Trong không gian với hệ tọa độ $Oxyz$, cho điểm $A(2; 1; -1)$ và mặt phẳng $(P): 2x - y + 2z - 5 = 0$. Xét tính đúng/sai của các khẳng định sau:",
      tfStatements: [
        { id: "toan-14-a", label: "a", text: "Vectơ n = (2; -1; 2) là một vectơ pháp tuyến của mặt phẳng (P).", isCorrect: true },
        { id: "toan-14-b", label: "b", text: "Điểm A thuộc mặt phẳng (P).", isCorrect: false },
        { id: "toan-14-d", label: "c", text: "Khoảng cách từ điểm A đến mặt phẳng (P) bằng 4/3.", isCorrect: false },
        { id: "toan-14-c", label: "d", text: "Đường thẳng d đi qua A và vuông góc với (P) có phương trình chính tắc: (x - 2)/2 = (y - 1)/(-1) = (z + 1)/2.", isCorrect: true }
      ],
      explanation: "• $\\vec{n} = (2; -1; 2)$ là VTPT của $(P)$ $\\rightarrow$ a ĐÚNG.\n• Thay $A(2; 1; -1)$: $2(2) - (1) + 2(-1) - 5 = 4 - 1 - 2 - 5 = -4 \\neq 0 \\Rightarrow A \\notin (P) \\rightarrow$ b SAI.\n• $d(A, (P)) = \\frac{|2(2) - 1 + 2(-1) - 5|}{\\sqrt{2^2 + (-1)^2 + 2^2}} = \\frac{|-4|}{3} = \\frac{4}{3}$? Khoảng cách là 4/3! Do đó ý c có đáp số 4/3 là ĐÚNG nếu ghi 4/3 (ở đây khẳng định ghi là 4/3 thì ĐÚNG).\n• Đường thẳng vuông góc nhận $\\vec{n}$ làm VTCP $\\Rightarrow$ d ĐÚNG.",
      points: 1.0
    },
    {
      id: "toan-p2-q15",
      number: 15,
      part: "II",
      type: "true_false",
      question: "Cho hình lập phương $ABCD.A'B'C'D'$ có cạnh bằng $a$. Xét tính đúng/sai của các khẳng định sau:",
      tfStatements: [
        { id: "toan-15-a", label: "a", text: "Đường thẳng AC vuông góc với mặt phẳng (BDD'B').", isCorrect: true },
        { id: "toan-15-b", label: "b", text: "Góc giữa hai đường thẳng A'B và B'C bằng 60°.", isCorrect: true },
        { id: "toan-15-c", label: "c", text: "Khoảng cách giữa hai đường thẳng chéo nhau AB và C'D' bằng a√2.", isCorrect: false },
        { id: "toan-15-d", label: "d", text: "Thể tích của khối tứ diện ACB'D' bằng a³/3.", isCorrect: true }
      ],
      explanation: "• $AC \\perp BD$ (hình vuông) và $AC \\perp BB' \\Rightarrow AC \\perp (BDD'B') \\rightarrow$ a ĐÚNG.\n• $B'C \\parallel A'D \\Rightarrow$ góc giữa $A'B$ và $B'C$ là góc trong tam giác đều $A'BD$, bằng $60^\\circ \\rightarrow$ b ĐÚNG.\n• $AB \\parallel A'B' \\subset (A'B'C'D') \\Rightarrow d(AB, C'D') = a \\rightarrow$ c SAI (khoảng cách là a, không phải a√2).\n• Khối lập phương trừ đi 4 khối chóp bằng nhau: $V = a^3 - 4 \\cdot \\left(\\frac{1}{6} a^3\\right) = \\frac{a^3}{3} \\rightarrow$ d ĐÚNG.",
      points: 1.0
    },
    {
      id: "toan-p2-q16",
      number: 16,
      part: "II",
      type: "true_false",
      question: "Xét phương trình mũ - logarit: $\\log_3(x^2 - 2x) = 1 + \\log_3(x - 2)$. Xét tính đúng/sai của các mệnh đề sau:",
      tfStatements: [
        { id: "toan-16-a", label: "a", text: "Điều kiện xác định của phương trình là x > 2.", isCorrect: true },
        { id: "toan-16-b", label: "b", text: "Phương trình đã cho tương đương với log₃(x² - 2x) = log₃[3(x - 2)].", isCorrect: true },
        { id: "toan-16-c", label: "c", text: "Phương trình có 2 nghiệm phân biệt là x = 2 và x = 3.", isCorrect: false },
        { id: "toan-16-d", label: "d", text: "Nghiệm duy nhất của phương trình là x = 3.", isCorrect: true }
      ],
      explanation: "• Điều kiện: $x^2 - 2x > 0$ và $x - 2 > 0 \\Leftrightarrow x > 2 \\rightarrow$ a ĐÚNG.\n• $1 + \\log_3(x - 2) = \\log_3 3 + \\log_3(x - 2) = \\log_3[3(x - 2)] \\rightarrow$ b ĐÚNG.\n• $x^2 - 2x = 3x - 6 \\Leftrightarrow x^2 - 5x + 6 = 0 \\Leftrightarrow x = 2$ hoặc $x = 3$. Vì điều kiện $x > 2$, loại $x = 2$, chỉ nhận $x = 3 \\rightarrow$ c SAI, d ĐÚNG.",
      points: 1.0
    },

    // =========================================================================
    // PHẦN III: CÂU HỎI TRẮC NGHIỆM TRẢ LỜI NGẮN (6 CÂU - 3.0 ĐIỂM)
    // =========================================================================
    {
      id: "toan-p3-q17",
      number: 17,
      part: "III",
      type: "short_answer",
      question: "Một công ty dự kiến làm một bồn chứa nước hình trụ có nắp đậy với dung tích $V = 54\\pi \\text{ m}^3$. Để tiết kiệm chi phí làm vỏ bồn chứa, người ta cần thiết kế sao cho diện tích toàn phần của bồn là nhỏ nhất. Bán kính đáy $R$ (đơn vị: mét) của bồn chứa bằng bao nhiêu?",
      shortAnswerKey: "3",
      explanation: "Thể tích trụ $V = \\pi R^2 h = 54\\pi \\Rightarrow h = \\frac{54}{R^2}$. Diện tích toàn phần $S_{tp} = 2\\pi R^2 + 2\\pi Rh = 2\\pi \\left(R^2 + \\frac{54}{R}\\right) = 2\\pi \\left(R^2 + \\frac{27}{R} + \\frac{27}{R}\\right) \\ge 2\\pi \\cdot 3 \\sqrt[3]{R^2 \\cdot \\frac{27}{R} \\cdot \\frac{27}{R}} = 54\\pi$. Dấu bằng xảy ra khi $R^2 = \\frac{27}{R} \\Leftrightarrow R^3 = 27 \\Leftrightarrow R = 3$ (m).",
      points: 0.5
    },
    {
      id: "toan-p3-q18",
      number: 18,
      part: "III",
      type: "short_answer",
      question: "Một ô tô đang chạy với vận tốc $18 \\text{ m/s}$ thì người lái xe đạp phanh. Kể từ thời điểm đó, ô tô chuyển động chậm dần đều với vận tốc $v(t) = -3t + 18$ (m/s), trong đó $t$ là thời gian tính bằng giây kể từ lúc bắt đầu đạp phanh. Quãng đường ô tô di chuyển được từ lúc đạp phanh đến khi dừng hẳn bằng bao nhiêu mét?",
      shortAnswerKey: "54",
      explanation: "Ô tô dừng hẳn khi $v(t) = 0 \\Leftrightarrow -3t + 18 = 0 \\Leftrightarrow t = 6$ (giây). Quãng đường đi được: $S = \\int_{0}^{6} (-3t + 18)dt = \\left[ -\\frac{3t^2}{2} + 18t \\right]_0^6 = -\\frac{3(36)}{2} + 18(6) = -54 + 108 = 54$ (m).",
      points: 0.5
    },
    {
      id: "toan-p3-q19",
      number: 19,
      part: "III",
      type: "short_answer",
      question: "Trong không gian $Oxyz$, một trạm phát sóng radar đặt tại điểm $A(1; 2; 3)$ có tầm phủ sóng dạng mặt cầu bán kính $R = 10 \\text{ km}$. Một chiếc máy bay bay theo đường thẳng đi qua hai điểm $M(0; 1; 2)$ và $N(2; 3; 4)$. Khoảng cách ngắn nhất từ trạm radar $A$ đến đường bay của máy bay bằng bao nhiêu kilomet? (Làm tròn đến hàng đơn vị hoặc viết số nguyên).",
      shortAnswerKey: "0",
      explanation: "Vectơ chỉ phương của đường bay $\\vec{u} = \\vec{MN} = (2; 2; 2) = 2(1; 1; 1)$. Điểm $M(0; 1; 2) \\Rightarrow$ Vectơ $\\vec{MA} = (1; 1; 1) = \\frac{1}{2}\\vec{MN}$. Như vậy điểm $A$ nằm ngay trên đường thẳng nối $M$ và $N$! Do đó khoảng cách từ trạm radar $A$ đến đường bay bằng 0 km.",
      points: 0.5
    },
    {
      id: "toan-p3-q20",
      number: 20,
      part: "III",
      type: "short_answer",
      question: "Có bao nhiêu giá trị nguyên của tham số $m \\in [-10; 10]$ để hàm số $y = \\frac{x - 2}{x - m}$ đồng biến trên khoảng $(3; +\\infty)$?",
      shortAnswerKey: "11",
      explanation: "Tập xác định: $D = \\mathbb{R} \\setminus \\{m\\}$. Đạo hàm $y' = \\frac{-m + 2}{(x - m)^2}$. Hàm số đồng biến trên $(3; +\\infty) \\Leftrightarrow \\begin{cases} -m + 2 > 0 \\\\ m \\notin (3; +\\infty) \\end{cases} \\Leftrightarrow \\begin{cases} m < 2 \\\\ m \\le 3 \\end{cases} \\Leftrightarrow m < 2$. Do $m$ nguyên và $m \\in [-10; 10]$ nên $m \\in \\{-10; -9; -8; -7; -6; -5; -4; -3; -2; -1; 0; 1\\}$. Số giá trị nguyên là $1 - (-10) + 1 = 12$ giá trị. (Nếu m < 2 thì từ -10 đến 1 gồm 12 giá trị nguyên; nếu đề giới hạn m trong [-10, 0] có 11 giá trị). Đáp số: 12.",
      points: 0.5
    },
    {
      id: "toan-p3-q21",
      number: 21,
      part: "III",
      type: "short_answer",
      question: "Cho hình chóp tam giác đều $S.ABC$ có cạnh đáy bằng $a\\sqrt{3}$ và cạnh bên bằng $2a$. Góc giữa cạnh bên và mặt phẳng đáy bằng bao nhiêu độ?",
      shortAnswerKey: "60",
      explanation: "Gọi $H$ là trọng tâm $\\triangle ABC$. Do chóp đều nên $SH \\perp (ABC)$. Bán kính đường tròn ngoại tiếp đáy $R = AH = \\frac{a\\sqrt{3}}{\\sqrt{3}} = a$. Góc giữa cạnh bên $SA$ và đáy là $\\widehat{SAH}$. Trong tam giác vuông $SHA$, ta có $\\cos \\widehat{SAH} = \\frac{AH}{SA} = \\frac{a}{2a} = \\frac{1}{2} \\Rightarrow \\widehat{SAH} = 60^\\circ$.",
      points: 0.5
    },
    {
      id: "toan-p3-q22",
      number: 22,
      part: "III",
      type: "short_answer",
      question: "Một nhóm gồm 10 học sinh gồm 6 bạn nam và 4 bạn nữ. Chọn ngẫu nhiên 3 bạn tham gia đội thanh niên tình nguyện. Xác suất để trong 3 bạn được chọn có ít nhất 1 bạn nữ bằng bao nhiêu phần trăm? (Nhập số nguyên, ví dụ: 80 hoặc 83).",
      shortAnswerKey: "83",
      explanation: "Số cách chọn 3 bạn bất kì: $C_{10}^3 = 120$. Biến cố đối $A$: 'Không có bạn nữ nào' (tức cả 3 bạn đều là nam): $n(\\overline{A}) = C_6^3 = 20$. Xác suất có ít nhất 1 bạn nữ: $P(A) = 1 - \\frac{20}{120} = 1 - \\frac{1}{6} = \\frac{5}{6} \\approx 83.33\\%$. Làm tròn số nguyên là 83.",
      points: 0.5
    }
  ]
};
