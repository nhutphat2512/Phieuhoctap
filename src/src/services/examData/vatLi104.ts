import { ComputerExam } from "../../types/computerExam";

export const EXAM_VAT_LI_104: ComputerExam = {
  id: "exam-vat-li-104",
  title: "Đề Thi Thử Tốt Nghiệp THPT Trên Máy Tính - Môn Vật Lí (Mã Đề 104)",
  subject: "Vật Lí",
  grade: "Lớp 12 / THPT",
  durationMinutes: 50,
  examCode: "104",
  totalQuestions: 28,
  published: true,
  createdAt: "2026-03-10T08:00:00.000Z",
  updatedAt: new Date().toISOString(),
  questions: [
    // =========================================================================
    // PHẦN I: CÂU HỎI TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN (18 CÂU - 4.5 ĐIỂM)
    // =========================================================================
    {
      id: "ly-p1-q1",
      number: 1,
      part: "I",
      type: "mcq",
      question: "Một vật dao động điều hòa theo phương trình $x = A\\cos(\\omega t + \\varphi)$. Đại lượng $\\omega$ được gọi là:",
      options: ["Tần số góc", "Chu kỳ dao động", "Biên độ dao động", "Pha ban đầu"],
      correctAnswer: 0,
      explanation: "Trong phương trình dao động điều hòa $x = A\\cos(\\omega t + \\varphi)$, $\\omega$ là tần số góc của dao động (đơn vị: rad/s).",
      points: 0.25
    },
    {
      id: "ly-p1-q2",
      number: 2,
      part: "I",
      type: "mcq",
      question: "Tại một nơi có gia tốc trọng trường $g$, chu kỳ dao động điều hòa của con lắc đơn có chiều dài $\\ell$ là:",
      options: [
        "T = 2π√(ℓ/g)",
        "T = 2π√(g/ℓ)",
        "T = (1/2π)√(ℓ/g)",
        "T = 2π√(m/k)"
      ],
      correctAnswer: 0,
      explanation: "Công thức chu kỳ của con lắc đơn: $T = 2\\pi \\sqrt{\\frac{\\ell}{g}}$.",
      points: 0.25
    },
    {
      id: "ly-p1-q3",
      number: 3,
      part: "I",
      type: "mcq",
      question: "Khi một sóng cơ học truyền từ không khí vào nước thì đại lượng nào sau đây không đổi?",
      options: ["Tần số của sóng", "Vận tốc truyền sóng", "Bước sóng", "Biên độ sóng"],
      correctAnswer: 0,
      explanation: "Khi sóng truyền qua các môi trường khác nhau, tần số dao động $f$ do nguồn phát quyết định và luôn không đổi.",
      points: 0.25
    },
    {
      id: "ly-p1-q4",
      number: 4,
      part: "I",
      type: "mcq",
      question: "Một sợi dây đàn hồi dài $\\ell$ có hai đầu cố định. Để có sóng dừng trên dây với bước sóng $\\lambda$, chiều dài dây phải thỏa mãn điều kiện:",
      options: [
        "ℓ = k(λ/2) với k ∈ ℤ⁺",
        "ℓ = (2k + 1)(λ/4)",
        "ℓ = kλ",
        "ℓ = (2k + 1)λ"
      ],
      correctAnswer: 0,
      explanation: "Điều kiện sóng dừng trên dây 2 đầu cố định: $\\ell = k \\frac{\\lambda}{2}$ với $k$ là số bó sóng nguyên dương ($k = 1, 2, 3...$).",
      points: 0.25
    },
    {
      id: "ly-p1-q5",
      number: 5,
      part: "I",
      type: "mcq",
      question: "Đặt điện áp xoay chiều $u = U_0\\cos(\\omega t)$ vào hai đầu cuộn cảm thuần có độ tự cảm $L$. Cảm kháng của cuộn cảm là:",
      options: ["Z_L = ωL", "Z_L = 1/(ωL)", "Z_L = ω/L", "Z_L = √(ωL)"],
      correctAnswer: 0,
      explanation: "Cảm kháng của cuộn dây thuần cảm: $Z_L = \\omega L$.",
      points: 0.25
    },
    {
      id: "ly-p1-q6",
      number: 6,
      part: "I",
      type: "mcq",
      question: "Trong mạch điện xoay chiều $RLC$ mắc nối tiếp đang có cộng hưởng điện. Hệ số công suất $\\cos\\varphi$ của đoạn mạch khi đó bằng:",
      options: ["1", "0", "0.5", "0.707"],
      correctAnswer: 0,
      explanation: "Khi cộng hưởng điện ($Z_L = Z_C$), tổng trở $Z = R$, độ lệch pha giữa điện áp và dòng điện $\\varphi = 0 \\Rightarrow \\cos\\varphi = 1$.",
      points: 0.25
    },
    {
      id: "ly-p1-q7",
      number: 7,
      part: "I",
      type: "mcq",
      question: "Máy biến áp là thiết bị biến đổi:",
      options: [
        "Điện áp của dòng điện xoay chiều mà không làm thay đổi tần số",
        "Dòng điện một chiều thành dòng điện xoay chiều",
        "Công suất của nguồn điện",
        "Tần số của dòng điện xoay chiều"
      ],
      correctAnswer: 0,
      explanation: "Máy biến áp là thiết bị biến đổi điện áp xoay chiều mà giữ nguyên tần số của dòng điện.",
      points: 0.25
    },
    {
      id: "ly-p1-q8",
      number: 8,
      part: "I",
      type: "mcq",
      question: "Sóng điện từ nào sau đây có khả năng đâm xuyên mạnh nhất và được ứng dụng trong chụp X-quang y tế?",
      options: ["Tia X (Rơnghen)", "Tia hồng ngoại", "Tia tử ngoại", "Sóng vô tuyến"],
      correctAnswer: 0,
      explanation: "Tia X có bước sóng rất ngắn ($10^{-11} \\text{ m} \\div 10^{-8} \\text{ m}$), năng lượng photon lớn nên có khả năng đâm xuyên mạnh, được dùng để chụp X-quang.",
      points: 0.25
    },
    {
      id: "ly-p1-q9",
      number: 9,
      part: "I",
      type: "mcq",
      question: "Trong thí nghiệm Y-âng về giao thoa ánh sáng đơn sắc, khoảng vân $i$ trên màn quan sát được tính theo công thức:",
      options: ["i = λD/a", "i = λa/D", "i = aD/λ", "i = λ/(aD)"],
      correctAnswer: 0,
      explanation: "Khoảng cách giữa hai vân sáng hoặc hai vân tối liên tiếp là khoảng vân: $i = \\frac{\\lambda D}{a}$.",
      points: 0.25
    },
    {
      id: "ly-p1-q10",
      number: 10,
      part: "I",
      type: "mcq",
      question: "Hiện tượng quang điện ngoài xảy ra khi chiếu ánh sáng thích hợp vào bề mặt kim loại làm giải phóng các:",
      options: ["Electron ra khỏi bề mặt kim loại", "Proton", "Nơtron", "Ion dương"],
      correctAnswer: 0,
      explanation: "Hiện tượng ánh sáng làm bật các electron ra khỏi bề mặt kim loại gọi là hiện tượng quang điện ngoài.",
      points: 0.25
    },
    {
      id: "ly-p1-q11",
      number: 11,
      part: "I",
      type: "mcq",
      question: "Hạt nhân nguyên tử $^{238}_{92}U$ có số nơtron bằng:",
      options: ["146", "92", "238", "330"],
      correctAnswer: 0,
      explanation: "Số khối $A = 238$, số proton $Z = 92$. Số nơtron $N = A - Z = 238 - 92 = 146$.",
      points: 0.25
    },
    {
      id: "ly-p1-q12",
      number: 12,
      part: "I",
      type: "mcq",
      question: "Một chất phóng xạ có chu kỳ bán rã $T = 4$ ngày đêm. Sau 12 ngày đêm, lượng chất phóng xạ còn lại bằng bao nhiêu phần trăm lượng ban đầu?",
      options: ["12.5%", "25%", "50%", "6.25%"],
      correctAnswer: 0,
      explanation: "Thời gian $t = 12 = 3T$. Số hạt nhân còn lại: $N = N_0 \\cdot 2^{-t/T} = N_0 \\cdot 2^{-3} = \\frac{N_0}{8} = 12.5\\% N_0$.",
      points: 0.25
    },
    {
      id: "ly-p1-q13",
      number: 13,
      part: "I",
      type: "mcq",
      question: "Đại lượng nào sau đây là đặc trưng sinh lí của âm?",
      options: ["Độ cao, độ to và âm sắc", "Tần số âm", "Cường độ âm", "Mức cường độ âm"],
      correctAnswer: 0,
      explanation: "Đặc trưng sinh lí của âm gồm: Độ cao (gắn liền với tần số), Độ to (gắn liền với mức cường độ âm) và Âm sắc (gắn liền với đồ thị dao động âm).",
      points: 0.25
    },
    {
      id: "ly-p1-q14",
      number: 14,
      part: "I",
      type: "mcq",
      question: "Quang phổ vạch phát xạ do chất nào sau đây phát ra khi bị nung nóng đến nhiệt độ cao?",
      options: [
        "Chất khí ở áp suất thấp",
        "Chất rắn, lỏng hoặc khí ở áp suất lớn",
        "Kim loại nóng chảy",
        "Mặt trời và các ngôi sao"
      ],
      correctAnswer: 0,
      explanation: "Quang phổ vạch phát xạ do các chất khí hoặc hơi ở áp suất thấp phát ra khi bị kích thích (nung nóng hoặc phóng điện).",
      points: 0.25
    },
    {
      id: "ly-p1-q15",
      number: 15,
      part: "I",
      type: "mcq",
      question: "Lực kéo về tác dụng lên một vật dao động điều hòa luôn hướng về:",
      options: ["Vị trí cân bằng", "Vị trí biên dương", "Vị trí biên âm", "Theo chiều chuyển động"],
      correctAnswer: 0,
      explanation: "Lực kéo về $F = -kx$ luôn hướng về vị trí cân bằng và có độ lớn tỉ lệ với li độ.",
      points: 0.25
    },
    {
      id: "ly-p1-q16",
      number: 16,
      part: "I",
      type: "mcq",
      question: "Khi nói về sóng điện từ, phát biểu nào sau đây là SAI?",
      options: [
        "Sóng điện từ là sóng dọc và không truyền được trong chân không",
        "Sóng điện từ mang năng lượng",
        "Sóng điện từ lan truyền trong chân không với tốc độ c ≈ 3.10⁸ m/s",
        "Vectơ cường độ điện trường E và cảm ứng từ B luôn vuông góc với nhau"
      ],
      correctAnswer: 0,
      explanation: "Sóng điện từ là sóng ngang và truyền được trong chân không. Do đó phát biểu 'sóng dọc và không truyền được trong chân không' là SAI.",
      points: 0.25
    },
    {
      id: "ly-p1-q17",
      number: 17,
      part: "I",
      type: "mcq",
      question: "Năng lượng liên kết riêng của hạt nhân càng lớn thì:",
      options: [
        "Hạt nhân càng bền vững",
        "Hạt nhân càng kém bền vững",
        "Số khối của hạt nhân càng lớn",
        "Hạt nhân dễ bị phân rã phóng xạ"
      ],
      correctAnswer: 0,
      explanation: "Năng lượng liên kết riêng tính trên một nuclon ($\frac{\\Delta E}{A}$) là đại lượng đặc trưng cho mức độ bền vững của hạt nhân. Năng lượng liên kết riêng càng lớn thì hạt nhân càng bền vững.",
      points: 0.25
    },
    {
      id: "ly-p1-q18",
      number: 18,
      part: "I",
      type: "mcq",
      question: "Hai dao động điều hòa cùng phương, cùng tần số có độ lệch pha $\\Delta\\varphi = \\pi$ (ngược pha). Biên độ dao động tổng hợp là:",
      options: ["A = |A₁ - A₂|", "A = A₁ + A₂", "A = √(A₁² + A₂²)", "A = (A₁ + A₂)/2"],
      correctAnswer: 0,
      explanation: "Khi hai dao động ngược pha, biên độ tổng hợp đạt cực tiểu: $A = |A_1 - A_2|$.",
      points: 0.25
    },

    // =========================================================================
    // PHẦN II: CÂU HỎI TRẮC NGHIỆM ĐÚNG / SAI (4 CÂU - 4.0 ĐIỂM)
    // =========================================================================
    {
      id: "ly-p2-q19",
      number: 19,
      part: "II",
      type: "true_false",
      question: "Một con lắc lò xo gồm vật nhỏ khối lượng $m = 100\\text{ g}$ và lò xo có độ cứng $k = 40\\text{ N/m}$ dao động điều hòa trên mặt phẳng nằm ngang không ma sát với biên độ $A = 5\\text{ cm}$. Lấy $\\pi^2 = 10$. Xét tính đúng/sai của các mệnh đề sau:",
      tfStatements: [
        { id: "ly-19-a", label: "a", text: "Tần số góc dao động của con lắc là ω = 20 rad/s.", isCorrect: true },
        { id: "ly-19-b", label: "b", text: "Chu kỳ dao động điều hòa của con lắc là T = 0.5 s.", isCorrect: false },
        { id: "ly-19-c", label: "c", text: "Cơ năng dao động của con lắc bằng 0.05 J.", isCorrect: true },
        { id: "ly-19-d", label: "d", text: "Vận tốc của vật khi đi qua vị trí cân bằng có độ lớn cực đại là 1 m/s.", isCorrect: true }
      ],
      explanation: "• $\\omega = \\sqrt{\\frac{k}{m}} = \\sqrt{\\frac{40}{0.1}} = \\sqrt{400} = 20 \\text{ rad/s} \\rightarrow$ a ĐÚNG.\n• $T = \\frac{2\\pi}{\\omega} = \\frac{2\\pi}{20} = \\frac{\\pi}{10} \\approx 0.314 \\text{ s} \\neq 0.5 \\text{ s} \\rightarrow$ b SAI.\n• $W = \\frac{1}{2} k A^2 = \\frac{1}{2} (40) (0.05)^2 = 20 \\times 0.0025 = 0.05 \\text{ J} \\rightarrow$ c ĐÚNG.\n• $v_{max} = \\omega A = 20 \\times 0.05 = 1 \\text{ m/s} \\rightarrow$ d ĐÚNG.",
      points: 1.0
    },
    {
      id: "ly-p2-q20",
      number: 20,
      part: "II",
      type: "true_false",
      question: "Đoạn mạch xoay chiều $AB$ gồm điện trở thuần $R = 40\\ \\Omega$, cuộn cảm thuần có cảm kháng $Z_L = 70\\ \\Omega$ và tụ điện có dung kháng $Z_C = 30\\ \\Omega$ mắc nối tiếp. Điện áp đặt vào hai đầu đoạn mạch là $u = 120\\sqrt{2}\\cos(100\\pi t)\\text{ (V)}$. Xét tính đúng/sai của các nhận định sau:",
      tfStatements: [
        { id: "ly-20-a", label: "a", text: "Tổng trở của đoạn mạch AB bằng 56.57 Ω.", isCorrect: false },
        { id: "ly-20-b", label: "b", text: "Cường độ dòng điện hiệu dụng trong mạch bằng 2.12 A (tức 120 / (40√2)).", isCorrect: true },
        { id: "ly-20-c", label: "c", text: "Điện áp tức thời u sớm pha π/4 so với cường độ dòng điện tức thời i trong mạch.", isCorrect: true },
        { id: "ly-20-d", label: "d", text: "Công suất tiêu thụ của đoạn mạch AB bằng 180 W.", isCorrect: true }
      ],
      explanation: "• $Z = \\sqrt{R^2 + (Z_L - Z_C)^2} = \\sqrt{40^2 + (70 - 30)^2} = \\sqrt{40^2 + 40^2} = 40\\sqrt{2} \\approx 56.57\\ \\Omega \\rightarrow$ a ĐÚNG.\n• $I = \\frac{U}{Z} = \\frac{120}{40\\sqrt{2}} = \\frac{3}{\\sqrt{2}} \\approx 2.12 \\text{ A} \\rightarrow$ b ĐÚNG.\n• $\\tan\\varphi = \\frac{Z_L - Z_C}{R} = \\frac{40}{40} = 1 \\Rightarrow \\varphi = \\frac{\\pi}{4} > 0 \\Rightarrow u$ sớm pha $\\frac{\\pi}{4}$ so với $i \\rightarrow$ c ĐÚNG.\n• $P = I^2 R = \\left(\\frac{3}{\\sqrt{2}}\\right)^2 \\times 40 = 4.5 \\times 40 = 180 \\text{ W} \\rightarrow$ d ĐÚNG.",
      points: 1.0
    },
    {
      id: "ly-p2-q21",
      number: 21,
      part: "II",
      type: "true_false",
      question: "Trong thí nghiệm Y-âng về giao thoa ánh sáng, khoảng cách giữa hai khe là $a = 1\\text{ mm}$, khoảng cách từ mặt phẳng chứa hai khe đến màn quan sát là $D = 2\\text{ m}$. Ánh sáng đơn sắc có bước sóng $\\lambda = 0.5\\ \\mu\\text{m}$. Xét tính đúng/sai của các phát biểu sau:",
      tfStatements: [
        { id: "ly-21-a", label: "a", text: "Khoảng vân giao thoa đo được trên màn quan sát là i = 1 mm.", isCorrect: true },
        { id: "ly-21-b", label: "b", text: "Vân sáng bậc 3 cách vân sáng trung tâm một khoảng bằng 3 mm.", isCorrect: true },
        { id: "ly-21-c", label: "c", text: "Tại điểm M trên màn cách vân trung tâm 2.5 mm là vị trí của vân tối thứ 3.", isCorrect: true },
        { id: "ly-21-d", label: "d", text: "Nếu tăng khoảng cách D lên gấp đôi thì khoảng vân i sẽ giảm đi một nửa.", isCorrect: false }
      ],
      explanation: "• $i = \\frac{\\lambda D}{a} = \\frac{0.5 \\times 10^{-3} \\times 2000}{1} = 1 \\text{ mm} \\rightarrow$ a ĐÚNG.\n• $x_{s3} = 3i = 3 \\times 1 = 3 \\text{ mm} \\rightarrow$ b ĐÚNG.\n• $x_M = 2.5 = 2.5 i = (3 - 0.5)i \\Rightarrow$ vân tối thứ 3 $\\rightarrow$ c ĐÚNG.\n• $i = \\frac{\\lambda D}{a} \\Rightarrow$ Khi $D$ tăng gấp đôi thì $i$ tỉ lệ thuận cũng tăng gấp đôi, không phải giảm $\\rightarrow$ d SAI.",
      points: 1.0
    },
    {
      id: "ly-p2-q22",
      number: 22,
      part: "II",
      type: "true_false",
      question: "Xét phản ứng hạt nhân: $^1_0n + ^{235}_{92}U \\rightarrow ^{95}_{39}Y + ^{138}_{53}I + k \\cdot ^1_0n$. Cho biết khối lượng các hạt: $m_n = 1.0087\\text{ u}$, $m_U = 234.9935\\text{ u}$, $m_Y = 94.8901\\text{ u}$, $m_I = 137.9006\\text{ u}$; $1\\text{ u} = 931.5\\text{ MeV/c}^2$. Xét tính đúng/sai:",
      tfStatements: [
        { id: "ly-22-a", label: "a", text: "Số hạt nơtron phóng ra sau phản ứng là k = 3.", isCorrect: true },
        { id: "ly-22-b", label: "b", text: "Đây là phản ứng phân hạch hạt nhân kích thích bởi nơtron chậm.", isCorrect: true },
        { id: "ly-22-c", label: "c", text: "Tổng khối lượng nghỉ của các hạt trước phản ứng lớn hơn tổng khối lượng nghỉ sau phản ứng.", isCorrect: true },
        { id: "ly-22-d", label: "d", text: "Phản ứng này là phản ứng thu năng lượng.", isCorrect: false }
      ],
      explanation: "• Bảo toàn số khối: $1 + 235 = 95 + 138 + k \\Rightarrow 236 = 233 + k \\Rightarrow k = 3 \\rightarrow$ a ĐÚNG.\n• Hạt nhân $U^{235}$ hấp thụ nơtron vỡ thành 2 mảnh nhẹ hơn và kèm 3 nơtron là phản ứng phân hạch $\\rightarrow$ b ĐÚNG.\n• Phản ứng tỏa năng lượng nên khối lượng trước lớn hơn khối lượng sau $\\rightarrow$ c ĐÚNG, d SAI (phản ứng tỏa năng lượng).",
      points: 1.0
    },

    // =========================================================================
    // PHẦN III: CÂU HỎI TRẮC NGHIỆM TRẢ LỜI NGẮN (6 CÂU - 1.5 ĐIỂM)
    // =========================================================================
    {
      id: "ly-p3-q23",
      number: 23,
      part: "III",
      type: "short_answer",
      question: "Một sóng cơ hình sin truyền dọc theo trục $Ox$ với vận tốc $v = 1.6\\text{ m/s}$ và tần số $f = 20\\text{ Hz}$. Bước sóng $\\lambda$ của sóng này bằng bao nhiêu centimet (cm)?",
      shortAnswerKey: "8",
      explanation: "Bước sóng $\\lambda = \\frac{v}{f} = \\frac{1.6}{20} = 0.08 \\text{ m} = 8 \\text{ cm}$.",
      points: 0.25
    },
    {
      id: "ly-p3-q24",
      number: 24,
      part: "III",
      type: "short_answer",
      question: "Một con lắc lò xo có độ cứng $k = 100\\text{ N/m}$. Khi vật dao động điều hòa qua li độ $x = 3\\text{ cm}$ thì thế năng đàn hồi của lò xo bằng bao nhiêu Jun (J)? (Điền số thập phân, ví dụ: 0.045).",
      shortAnswerKey: "0.045",
      explanation: "Thế năng đàn hồi: $W_t = \\frac{1}{2} k x^2 = \\frac{1}{2} \\times 100 \\times (0.03)^2 = 50 \\times 0.0009 = 0.045 \\text{ J}$.",
      points: 0.25
    },
    {
      id: "ly-p3-q25",
      number: 25,
      part: "III",
      type: "short_answer",
      question: "Đặt một điện áp xoay chiều có giá trị hiệu dụng $U = 220\\text{ V}$ vào hai đầu một bóng đèn sợi đốt có điện trở thuần $R = 484\\ \\Omega$. Công suất tiêu thụ của bóng đèn bằng bao nhiêu Oát (W)?",
      shortAnswerKey: "100",
      explanation: "Công suất tiêu thụ $P = \\frac{U^2}{R} = \\frac{220^2}{484} = \\frac{48400}{484} = 100 \\text{ W}$.",
      points: 0.25
    },
    {
      id: "ly-p3-q26",
      number: 26,
      part: "III",
      type: "short_answer",
      question: "Một máy biến áp lý tưởng có số vòng dây cuộn sơ cấp $N_1 = 2200$ vòng và cuộn thứ cấp $N_2 = 110$ vòng. Khi đặt điện áp xoay chiều hiệu dụng $U_1 = 220\\text{ V}$ vào cuộn sơ cấp thì điện áp hiệu dụng ở hai đầu cuộn thứ cấp để hở $U_2$ bằng bao nhiêu Vôn (V)?",
      shortAnswerKey: "11",
      explanation: "Công thức máy biến áp: $\\frac{U_2}{U_1} = \\frac{N_2}{N_1} \\Rightarrow U_2 = 220 \\times \\frac{110}{2200} = 220 \\times \\frac{1}{20} = 11 \\text{ V}$.",
      points: 0.25
    },
    {
      id: "ly-p3-q27",
      number: 27,
      part: "III",
      type: "short_answer",
      question: "Công thoát electron của kim loại kẽm ($Zn$) là $A = 3.55\\text{ eV}$. Giới hạn quang điện $\\lambda_0$ của kẽm bằng bao nhiêu micromet ($\\mu\\text{m}$)? Cho $h = 6.625 \\cdot 10^{-34}\\text{ J}\\cdot\\text{s}, c = 3 \\cdot 10^8\\text{ m/s}, 1\\text{ eV} = 1.6 \\cdot 10^{-19}\\text{ J}$. (Làm tròn 2 chữ số thập phân, ví dụ: 0.35).",
      shortAnswerKey: "0.35",
      explanation: "$\\lambda_0 = \\frac{hc}{A} = \\frac{6.625 \\times 10^{-34} \\times 3 \\times 10^8}{3.55 \\times 1.6 \\times 10^{-19}} = \\frac{1.9875 \\times 10^{-25}}{5.68 \\times 10^{-19}} \\approx 0.3499 \\times 10^{-6} \\text{ m} = 0.35\\ \\mu\\text{m}$.",
      points: 0.25
    },
    {
      id: "ly-p3-q28",
      number: 28,
      part: "III",
      type: "short_answer",
      question: "Đồng vị $^{14}_6C$ có chu kỳ bán rã $T = 5730$ năm. Một mẫu gỗ cổ được phát hiện có độ phóng xạ bằng 25% độ phóng xạ của mẫu gỗ tươi cùng khối lượng. Tuổi của mẫu gỗ cổ đó là bao nhiêu năm?",
      shortAnswerKey: "11460",
      explanation: "Độ phóng xạ $H = H_0 \\cdot 2^{-t/T} = 0.25 H_0 = \\frac{1}{4} H_0 = 2^{-2} H_0 \\Rightarrow \\frac{t}{T} = 2 \\Rightarrow t = 2T = 2 \\times 5730 = 11460$ năm.",
      points: 0.25
    }
  ]
};
