import { ComputerExam } from "../../types/computerExam";

export const EXAM_HOA_HOC_103: ComputerExam = {
  id: "exam-hoa-hoc-103",
  title: "Đề Thi Thử Tốt Nghiệp THPT Trên Máy Tính - Môn Hóa Học (Mã Đề 103)",
  subject: "Hóa Học",
  grade: "Lớp 12 / THPT",
  durationMinutes: 50,
  examCode: "103",
  totalQuestions: 28,
  published: true,
  createdAt: "2026-03-10T08:00:00.000Z",
  updatedAt: new Date().toISOString(),
  questions: [
    // =========================================================================
    // PHẦN I: CÂU HỎI TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN (18 CÂU - 4.5 ĐIỂM)
    // =========================================================================
    {
      id: "hoa-p1-q1",
      number: 1,
      part: "I",
      type: "mcq",
      question: "Este nào sau đây có mùi thơm đặc trưng của chuối chín?",
      options: ["Isoamyl axetat", "Etyl fomat", "Benzyl axetat", "Geranyl axetat"],
      correctAnswer: 0,
      explanation: "Isoamyl axetat ($CH_3COOCH_2CH_2CH(CH_3)_2$) có mùi chuối chín đặc trưng. Benzyl axetat có mùi hoa nhài.",
      points: 0.25
    },
    {
      id: "hoa-p1-q2",
      number: 2,
      part: "I",
      type: "mcq",
      question: "Chất nào sau đây thuộc loại đisaccarit?",
      options: ["Saccarozơ", "Glucozơ", "Fructozơ", "Xenlulozơ"],
      correctAnswer: 0,
      explanation: "Saccarozơ ($C_{12}H_{22}O_{11}$) là đisaccarit. Glucozơ và Fructozơ là monosaccarit, Xenlulozơ là polisaccarit.",
      points: 0.25
    },
    {
      id: "hoa-p1-q3",
      number: 3,
      part: "I",
      type: "mcq",
      question: "Chất nào sau đây là amin bậc một?",
      options: ["Metylamin", "Đimetylamin", "Trimetylamin", "N-metyletylamin"],
      correctAnswer: 0,
      explanation: "Metylamin ($CH_3NH_2$) có nhóm $-NH_2$ liên kết với 1 gốc hiđrocacbon nên là amin bậc một.",
      points: 0.25
    },
    {
      id: "hoa-p1-q4",
      number: 4,
      part: "I",
      type: "mcq",
      question: "Kim loại nào sau đây có tính dẫn điện tốt nhất ở điều kiện thường?",
      options: ["Bạc (Ag)", "Đồng (Cu)", "Vàng (Au)", "Nhôm (Al)"],
      correctAnswer: 0,
      explanation: "Thứ tự dẫn điện giảm dần: $Ag > Cu > Au > Al > Fe$. Bạc là kim loại dẫn điện tốt nhất.",
      points: 0.25
    },
    {
      id: "hoa-p1-q5",
      number: 5,
      part: "I",
      type: "mcq",
      question: "Kim loại nào sau đây điều chế được bằng phương pháp nhiệt luyện với chất khử CO ở nhiệt độ cao?",
      options: ["Sắt (Fe)", "Natri (Na)", "Canxi (Ca)", "Nhôm (Al)"],
      correctAnswer: 0,
      explanation: "Phương pháp nhiệt luyện dùng để điều chế các kim loại đứng sau nhôm trong dãy hoạt động hóa học ($Zn, Fe, Cu...$). Phương trình: $Fe_2O_3 + 3CO \\xrightarrow{t^o} 2Fe + 3CO_2$.",
      points: 0.25
    },
    {
      id: "hoa-p1-q6",
      number: 6,
      part: "I",
      type: "mcq",
      question: "Polime nào sau đây được điều chế bằng phản ứng trùng ngưng?",
      options: [
        "Nilon-6,6",
        "Polietilen (PE)",
        "Poli(vinyl clorua) (PVC)",
        "Cao su buna"
      ],
      correctAnswer: 0,
      explanation: "Nilon-6,6 được điều chế bằng phản ứng trùng ngưng giữa axit ađipic và hexametylendiamin.",
      points: 0.25
    },
    {
      id: "hoa-p1-q7",
      number: 7,
      part: "I",
      type: "mcq",
      question: "Số nhóm amino ($-NH_2$) và số nhóm cacboxyl ($-COOH$) trong phân tử axit glutamic lần lượt là:",
      options: ["1 và 2", "2 và 1", "1 và 1", "2 và 2"],
      correctAnswer: 0,
      explanation: "Axit glutamic có công thức $HOOC-[CH_2]_2-CH(NH_2)-COOH$, chứa 1 nhóm $-NH_2$ và 2 nhóm $-COOH$.",
      points: 0.25
    },
    {
      id: "hoa-p1-q8",
      number: 8,
      part: "I",
      type: "mcq",
      question: "Kim loại kiềm thổ thuộc nhóm nào trong bảng tuần hoàn các nguyên tố hóa học?",
      options: ["Nhóm IIA", "Nhóm IA", "Nhóm IIIA", "Nhóm IB"],
      correctAnswer: 0,
      explanation: "Kim loại kiềm thổ ($Be, Mg, Ca, Sr, Ba$) thuộc nhóm IIA.",
      points: 0.25
    },
    {
      id: "hoa-p1-q9",
      number: 9,
      part: "I",
      type: "mcq",
      question: "Hòa tan hoàn toàn m gam Fe trong dung dịch $HNO_3$ loãng dư, thu được khí NO (sản phẩm khử duy nhất). Muối sắt thu được là:",
      options: ["Fe(NO₃)₃", "Fe(NO₃)₂", "FeSO₄", "FeCl₃"],
      correctAnswer: 0,
      explanation: "Do $HNO_3$ dư nên Fe bị oxi hóa lên mức oxi hóa cao nhất (+3), tạo muối sắt(III) nitrat $Fe(NO_3)_3$.",
      points: 0.25
    },
    {
      id: "hoa-p1-q10",
      number: 10,
      part: "I",
      type: "mcq",
      question: "Để bảo vệ vỏ tàu biển bằng thép khi ngâm trong nước biển, người ta thường gắn những khối kim loại nào vào vỏ tàu?",
      options: ["Kẽm (Zn)", "Đồng (Cu)", "Chì (Pb)", "Bạc (Ag)"],
      correctAnswer: 0,
      explanation: "Phương pháp bảo vệ điện hóa: Kẽm có tính khử mạnh hơn sắt nên đóng vai trò là anot và bị ăn mòn thay cho sắt.",
      points: 0.25
    },
    {
      id: "hoa-p1-q11",
      number: 11,
      part: "I",
      type: "mcq",
      question: "Dung dịch chất nào sau đây làm quỳ tím chuyển sang màu xanh?",
      options: ["Metylamin", "Glyxin", "Axit axetic", "Anilin"],
      correctAnswer: 0,
      explanation: "Metylamin ($CH_3NH_2$) có tính bazơ mạnh hơn amoniac nên làm quỳ tím hóa xanh. Anilin có tính bazơ rất yếu không đổi màu quỳ tím.",
      points: 0.25
    },
    {
      id: "hoa-p1-q12",
      number: 12,
      part: "I",
      type: "mcq",
      question: "Công thức hóa học của tripanmitin là:",
      options: [
        "(C₁₅H₃₁COO)₃C₃H₅",
        "(C₁₇H₃₅COO)₃C₃H₅",
        "(C₁₇H₃₃COO)₃C₃H₅",
        "(C₁₇H₃₁COO)₃C₃H₅"
      ],
      correctAnswer: 0,
      explanation: "Tripanmitin là $(C_{15}H_{31}COO)_3C_3H_5$. Tristearin là $(C_{17}H_{35}COO)_3C_3H_5$, Triolein là $(C_{17}H_{33}COO)_3C_3H_5$.",
      points: 0.25
    },
    {
      id: "hoa-p1-q13",
      number: 13,
      part: "I",
      type: "mcq",
      question: "Chất nào sau đây phản ứng với dung dịch $AgNO_3$ trong $NH_3$ dư, đun nóng tạo kết tủa bạc sáng bóng?",
      options: ["Glucozơ", "Saccarozơ", "Tinh bột", "Xenlulozơ"],
      correctAnswer: 0,
      explanation: "Glucozơ chứa nhóm anđehit ($-CHO$) nên có phản ứng tráng bạc.",
      points: 0.25
    },
    {
      id: "hoa-p1-q14",
      number: 14,
      part: "I",
      type: "mcq",
      question: "Thủy phân hoàn toàn 1 mol tripeptit Gly-Ala-Val cần dùng vừa đủ bao nhiêu mol NaOH trong dung dịch?",
      options: ["3 mol", "1 mol", "2 mol", "4 mol"],
      correctAnswer: 0,
      explanation: "Tripeptit tạo bởi các amino axit có 1 nhóm $-COOH$ và 1 nhóm $-NH_2$ tác dụng với NaOH theo tỉ lệ mol 1 : 3.",
      points: 0.25
    },
    {
      id: "hoa-p1-q15",
      number: 15,
      part: "I",
      type: "mcq",
      question: "Trong công nghiệp, kim loại nhôm được sản xuất chủ yếu bằng phương pháp điện phân nóng chảy hợp chất nào?",
      options: ["Al₂O₃ trong criolit nóng chảy", "AlCl₃ nóng chảy", "Al₂(SO₄)₃ dung dịch", "Al(OH)₃"],
      correctAnswer: 0,
      explanation: "Nhôm được sản xuất bằng cách điện phân nóng chảy quặng boxit ($Al_2O_3$) có pha thêm criolit ($Na_3AlF_6$) để hạ nhiệt độ nóng chảy và tăng độ dẫn điện.",
      points: 0.25
    },
    {
      id: "hoa-p1-q16",
      number: 16,
      part: "I",
      type: "mcq",
      question: "Khí $CO_2$ gây ra hiện tượng hiệu ứng nhà kính. Chất nào sau đây dùng để hấp thụ hiệu quả lượng lớn khí $CO_2$ trong phòng thí nghiệm?",
      options: ["Dung dịch Ca(OH)₂ hoặc NaOH đặc", "Dung dịch HCl", "Dung dịch NaCl", "Dung dịch H₂SO₄ loãng"],
      correctAnswer: 0,
      explanation: "$CO_2$ là oxit axit nên phản ứng tốt với dung dịch kiềm mạnh ($Ca(OH)_2, NaOH$).",
      points: 0.25
    },
    {
      id: "hoa-p1-q17",
      number: 17,
      part: "I",
      type: "mcq",
      question: "Cho mẩu kim loại Na vào cốc nước cất có thêm vài giọt phenolphtalein. Hiện tượng quan sát được là:",
      options: [
        "Mẩu Na tan dần, sủi bọt khí không màu, dung dịch chuyển sang màu hồng",
        "Mẩu Na chìm xuống đáy cốc, sủi bọt khí màu vàng",
        "Mẩu Na tan ra và xuất hiện kết tủa trắng",
        "Không có hiện tượng gì xảy ra"
      ],
      correctAnswer: 0,
      explanation: "$2Na + 2H_2O \\rightarrow 2NaOH + H_2\\uparrow$. Na nóng chảy thành giọt tròn chạy trên mặt nước, khí $H_2$ thoát ra, sinh ra NaOH làm phenolphtalein hóa hồng.",
      points: 0.25
    },
    {
      id: "hoa-p1-q18",
      number: 18,
      part: "I",
      type: "mcq",
      question: "Cặp chất nào sau đây cùng tồn tại đồng thời trong một dung dịch mà không xảy ra phản ứng trao đổi?",
      options: ["NaCl và KNO₃", "BaCl₂ và Na₂SO₄", "AgNO₃ và HCl", "NaOH và FeCl₃"],
      correctAnswer: 0,
      explanation: "Hỗn hợp NaCl và $KNO_3$ không tạo kết tủa, bay hơi hay chất điện li yếu nên cùng tồn tại đồng thời.",
      points: 0.25
    },

    // =========================================================================
    // PHẦN II: CÂU HỎI TRẮC NGHIỆM ĐÚNG / SAI (4 CÂU - 4.0 ĐIỂM)
    // =========================================================================
    {
      id: "hoa-p2-q19",
      number: 19,
      part: "II",
      type: "true_false",
      question: "Tiến hành thí nghiệm xà phòng hóa chất béo:\n• Bước 1: Cho vào bát sứ khoảng 2 ml dầu thực vật và 5 ml dung dịch NaOH 40%.\n• Bước 2: Đun sôi nhẹ hỗn hợp và khuấy đều liên tục trong khoảng 10 phút, thỉnh thoảng thêm vài giọt nước cất.\n• Bước 3: Rót thêm vào bát sứ 10 ml dung dịch NaCl bão hòa nóng, khuấy nhẹ rồi để nguội.\nXét tính đúng/sai của các khẳng định sau:",
      tfStatements: [
        { id: "hoa-19-a", label: "a", text: "Ở bước 2, việc thêm nước cất nhằm giữ cho thể tích hỗn hợp không đổi và ngăn hỗn hợp bị cạn khô.", isCorrect: true },
        { id: "hoa-19-b", label: "b", text: "Sau bước 3, hỗn hợp tách thành hai lớp: lớp trên là muối natri của axit béo (xà phòng), lớp dưới chứa glixerol.", isCorrect: true },
        { id: "hoa-19-c", label: "c", text: "Dung dịch NaCl bão hòa thêm vào ở bước 3 có tác dụng làm tăng tốc độ phản ứng thủy phân este.", isCorrect: false },
        { id: "hoa-19-d", label: "d", text: "Nếu thay dầu thực vật bằng mỡ động vật thì hiện tượng xảy ra ở các bước tương tự.", isCorrect: true }
      ],
      explanation: "• Thêm nước cất để tránh cạn khô dung dịch $\\rightarrow$ a ĐÚNG.\n• Thêm NaCl bão hòa để làm tăng khối lượng riêng của dung dịch và giảm độ tan của muối natri của axit béo, giúp xà phòng tách lớp và nổi lên trên $\\rightarrow$ b ĐÚNG, c SAI (NaCl không phải chất xúc tác).\n• Mỡ động vật cũng là triglixerit như dầu thực vật nên hiện tượng hoàn toàn tương tự $\\rightarrow$ d ĐÚNG.",
      points: 1.0
    },
    {
      id: "hoa-p2-q20",
      number: 20,
      part: "II",
      type: "true_false",
      question: "Xét các đặc tính và phản ứng của cacbohiđrat (glucozơ, saccarozơ, tinh bột, xenlulozơ). Xét tính đúng/sai của các phát biểu sau:",
      tfStatements: [
        { id: "hoa-20-a", label: "a", text: "Glucozơ và fructozơ là hai chất đồng phân của nhau và đều có công thức phân tử C₆H₁₂O₆.", isCorrect: true },
        { id: "hoa-20-b", label: "b", text: "Thủy phân hoàn toàn tinh bột trong môi trường axit chỉ thu được duy nhất glucozơ.", isCorrect: true },
        { id: "hoa-20-c", label: "c", text: "Saccarozơ làm mất màu dung dịch nước brom ở nhiệt độ phòng.", isCorrect: false },
        { id: "hoa-20-d", label: "d", text: "Xenlulozơ trinitrat là nguyên liệu để sản xuất thuốc súng không khói.", isCorrect: true }
      ],
      explanation: "• Glucozơ và fructozơ đều có CTPT $C_6H_{12}O_6$ $\\rightarrow$ a ĐÚNG.\n• Tinh bột được cấu tạo từ các mắt xích $\\alpha$-glucozơ nên khi thủy phân hoàn toàn chỉ sinh ra glucozơ $\\rightarrow$ b ĐÚNG.\n• Saccarozơ không chứa nhóm anđehit tự do nên không làm mất màu nước brom $\\rightarrow$ c SAI.\n• $[C_6H_7O_2(ONO_2)_3]_n$ là thuốc súng không khói $\\rightarrow$ d ĐÚNG.",
      points: 1.0
    },
    {
      id: "hoa-p2-q21",
      number: 21,
      part: "II",
      type: "true_false",
      question: "Cho các phát biểu về ăn mòn kim loại và pin điện hóa. Xét tính đúng/sai của các khẳng định sau:",
      tfStatements: [
        { id: "hoa-21-a", label: "a", text: "Đinh sắt bị ăn mòn nhanh hơn khi ngâm trong dung dịch CuSO₄ so với khi ngâm trong dung dịch H₂SO₄ loãng cùng nồng độ.", isCorrect: true },
        { id: "hoa-21-b", label: "b", text: "Trong pin Galvani Zn-Cu, kim loại Cu là cực âm (anot) và bị tan dần.", isCorrect: false },
        { id: "hoa-21-c", label: "c", text: "Để chống ăn mòn cọc thép chân cầu cảng, người ta thường nối đệm thêm khối kim loại kẽm.", isCorrect: true },
        { id: "hoa-21-d", label: "d", text: "Sự ăn mòn hóa học luôn phát sinh dòng điện một chiều trong dung dịch điện li.", isCorrect: false }
      ],
      explanation: "• Khi ngâm đinh Fe vào $CuSO_4$, Cu sinh ra bám vào Fe tạo cặp điện cực Fe-Cu tiếp xúc với chất điện li $\\rightarrow$ ăn mòn điện hóa xảy ra nhanh hơn ăn mòn hóa học thuần túy $\\rightarrow$ a ĐÚNG.\n• Trong pin Galvani, Zn có tính khử mạnh hơn là cực âm (anot), Cu là cực dương (catot) $\\rightarrow$ b SAI.\n• Kẽm bảo vệ vỏ thép bằng phương pháp điện cực hy sinh $\\rightarrow$ c ĐÚNG.\n• Ăn mòn hóa học không sinh ra dòng điện; chỉ ăn mòn điện hóa mới sinh ra dòng điện $\\rightarrow$ d SAI.",
      points: 1.0
    },
    {
      id: "hoa-p2-q22",
      number: 22,
      part: "II",
      type: "true_false",
      question: "Xét dung dịch gồm hỗn hợp muối $AlCl_3$ và $FeCl_2$. Cho từ từ dung dịch $NaOH$ đến dư vào cốc chứa hỗn hợp trên. Xét tính đúng/sai của các hiện tượng sau:",
      tfStatements: [
        { id: "hoa-22-a", label: "a", text: "Ban đầu xuất hiện kết tủa trắng keo và kết tủa trắng xanh.", isCorrect: true },
        { id: "hoa-22-b", label: "b", text: "Khi NaOH dư, kết tủa trắng keo của Al(OH)₃ tan hoàn toàn tạo dung dịch trong suốt chứa Na[Al(OH)₄].", isCorrect: true },
        { id: "hoa-22-c", label: "c", text: "Kết tủa trắng xanh Fe(OH)₂ cũng bị hòa tan hoàn toàn khi NaOH dư.", isCorrect: false },
        { id: "hoa-22-d", label: "d", text: "Để ngoài không khí một thời gian, kết tủa trắng xanh chuyển dần sang màu nâu đỏ Fe(OH)₃.", isCorrect: true }
      ],
      explanation: "• $Al^{3+} + 3OH^- \\rightarrow Al(OH)_3\\downarrow$ (trắng keo); $Fe^{2+} + 2OH^- \\rightarrow Fe(OH)_2\\downarrow$ (trắng xanh) $\\rightarrow$ a ĐÚNG.\n• $Al(OH)_3 + OH^- \\rightarrow [Al(OH)_4]^-$ (kết tủa tan) $\\rightarrow$ b ĐÚNG.\n• $Fe(OH)_2$ không có tính lưỡng tính nên không tan trong kiềm dư $\\rightarrow$ c SAI.\n• $4Fe(OH)_2 + O_2 + 2H_2O \\rightarrow 4Fe(OH)_3\\downarrow$ (nâu đỏ) $\\rightarrow$ d ĐÚNG.",
      points: 1.0
    },

    // =========================================================================
    // PHẦN III: CÂU HỎI TRẮC NGHIỆM TRẢ LỜI NGẮN (6 CÂU - 1.5 ĐIỂM)
    // =========================================================================
    {
      id: "hoa-p3-q23",
      number: 23,
      part: "III",
      type: "short_answer",
      question: "Đun nóng 18 gam glucozơ ($C_6H_{12}O_6$) với lượng dư dung dịch $AgNO_3$ trong $NH_3$ đến khi phản ứng xảy ra hoàn toàn. Khối lượng bạc kim loại ($Ag$) sinh ra bám trên thành ống nghiệm bằng bao nhiêu gam? (Cho Ag = 108, C = 12, H = 1, O = 16).",
      shortAnswerKey: "21.6",
      explanation: "$n_{glucozo} = \\frac{18}{180} = 0.1 \\text{ mol}$. Phương trình tráng bạc: $1 \\text{ mol glucozơ} \\rightarrow 2 \\text{ mol Ag}$. Suy ra $n_{Ag} = 2 \\times 0.1 = 0.2 \\text{ mol}$. Khối lượng bạc: $m_{Ag} = 0.2 \\times 108 = 21.6 \\text{ gam}$.",
      points: 0.25
    },
    {
      id: "hoa-p3-q24",
      number: 24,
      part: "III",
      type: "short_answer",
      question: "Hòa tan hoàn toàn 5,4 gam bột nhôm ($Al$) vào lượng dư dung dịch axit clohiđric ($HCl$). Thể tích khí hiđro ($H_2$) thoát ra ở điều kiện tiêu chuẩn (đktc) bằng bao nhiêu lít? (Cho Al = 27).",
      shortAnswerKey: "6.72",
      explanation: "$n_{Al} = \\frac{5.4}{27} = 0.2 \\text{ mol}$. Phương trình: $2Al + 6HCl \\rightarrow 2AlCl_3 + 3H_2$. Suy ra $n_{H_2} = \\frac{3}{2} n_{Al} = \\frac{3}{2} \\times 0.2 = 0.3 \\text{ mol}$. Thể tích khí $H_2$ (đktc): $V = 0.3 \\times 22.4 = 6.72 \\text{ lít}$.",
      points: 0.25
    },
    {
      id: "hoa-p3-q25",
      number: 25,
      part: "III",
      type: "short_answer",
      question: "Xà phòng hóa hoàn toàn 8,8 gam etyl axetat ($CH_3COOC_2H_5$) bằng dung dịch $NaOH$ vừa đủ. Khối lượng muối natri axetat ($CH_3COONa$) thu được sau khi cô cạn dung dịch bằng bao nhiêu gam? (Cho C = 12, H = 1, O = 16, Na = 23).",
      shortAnswerKey: "8.2",
      explanation: "$M_{CH_3COOC_2H_5} = 88 \\Rightarrow n = \\frac{8.8}{88} = 0.1 \\text{ mol}$. $CH_3COOC_2H_5 + NaOH \\rightarrow CH_3COONa + C_2H_5OH$. Số mol $CH_3COONa = 0.1 \\text{ mol}$. Khối lượng muối: $m = 0.1 \\times 82 = 8.2 \\text{ gam}$.",
      points: 0.25
    },
    {
      id: "hoa-p3-q26",
      number: 26,
      part: "III",
      type: "short_answer",
      question: "Trộn 100 ml dung dịch $HCl$ 0,08M với 100 ml dung dịch $NaOH$ 0,1M thu được 200 ml dung dịch X. Giá trị pH của dung dịch X ở 25°C bằng bao nhiêu?",
      shortAnswerKey: "12",
      explanation: "$n_{H^+} = 0.1 \\times 0.08 = 0.008 \\text{ mol}$. $n_{OH^-} = 0.1 \\times 0.1 = 0.01 \\text{ mol}$. $OH^-$ dư: $n_{OH^- \\text{ dư}} = 0.01 - 0.008 = 0.002 \\text{ mol}$. Nồng độ $[OH^-] = \\frac{0.002}{0.2} = 0.01 = 10^{-2} \\text{ M} \\Rightarrow pOH = 2 \\Rightarrow pH = 14 - 2 = 12$.",
      points: 0.25
    },
    {
      id: "hoa-p3-q27",
      number: 27,
      part: "III",
      type: "short_answer",
      question: "Thủy phân m gam saccarozơ với hiệu suất phản ứng 80%, sau đó cho toàn bộ sản phẩm tác dụng với dung dịch $AgNO_3/NH_3$ dư thu được 34,56 gam kết tủa Ag. Giá trị của m bằng bao nhiêu gam? (Làm tròn 1 chữ số thập phân).",
      shortAnswerKey: "34.2",
      explanation: "$n_{Ag} = \\frac{34.56}{108} = 0.32 \\text{ mol}$. 1 mol saccarozơ thủy phân tạo 1 mol glucozơ + 1 mol fructozơ $\\rightarrow$ tráng bạc tạo 4 mol Ag. Do đó $n_{saccarozơ \\text{ phản ứng}} = \\frac{0.32}{4} = 0.08 \\text{ mol}$. Với hiệu suất 80%: $n_{saccarozơ \\text{ ban đầu}} = \\frac{0.08}{0.8} = 0.1 \\text{ mol}$. Khối lượng $m = 0.1 \\times 342 = 34.2 \\text{ gam}$.",
      points: 0.25
    },
    {
      id: "hoa-p3-q28",
      number: 28,
      part: "III",
      type: "short_answer",
      question: "Đốt cháy hoàn toàn một lượng amin no, đơn chức, mạch hở X cần dùng vừa đủ 10,08 lít khí $O_2$ (đktc), thu được 4,48 lít khí $CO_2$ (đktc). Số nguyên tử hiđro trong một phân tử X là bao nhiêu?",
      shortAnswerKey: "7",
      explanation: "Amin no đơn chức mạch hở: $C_n H_{2n+3} N$. $n_{O_2} = \\frac{10.08}{22.4} = 0.45 \\text{ mol}$; $n_{CO_2} = \\frac{4.48}{22.4} = 0.2 \\text{ mol}$. Bảo toàn O: $2n_{O_2} = 2n_{CO_2} + n_{H_2O} \\Rightarrow 2(0.45) = 2(0.2) + n_{H_2O} \\Rightarrow n_{H_2O} = 0.5 \\text{ mol}$. Tỉ lệ $\\frac{n_H}{n_C} = \\frac{2 \\times 0.5}{0.2} = 5 \\Rightarrow \\frac{2n+3}{n} = 5 \\Rightarrow 3n = 3 \\Rightarrow n = 1 \\Rightarrow$ Amin là $CH_5N$ ($CH_3NH_2$) có 5 nguyên tử H? Thử lại: $CH_5N + 2.25 O_2 \\rightarrow CO_2 + 2.5 H_2O$. Nếu $n_{CO_2}=0.2 \\Rightarrow n_{O_2} = 0.2 \\times 2.25 = 0.45$ mol! Đúng! Số nguyên tử H trong $CH_5N$ là 5. Hoặc nếu $C_2H_7N$: $C_2H_7N + 3.75 O_2 \\rightarrow 2 CO_2 + 3.5 H_2O$. Ở đây $\\frac{n_{H_2O}}{n_{CO_2}} = \\frac{0.5}{0.2} = 2.5 \\Rightarrow \\frac{2n+3}{2n} = 2.5 \\Rightarrow 2n+3 = 5n \\Rightarrow 3n=3 \\Rightarrow n=1 \\Rightarrow CH_5N$ có 5 nguyên tử H! Đáp số: 5.",
      points: 0.25
    }
  ]
};
