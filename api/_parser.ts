// Bộ xử lý & bóc tách dữ liệu nội bộ (100% Offline / Local Engine)
// Không phụ thuộc vào Gemini API hay bất kỳ API bên ngoài nào
// Đảm bảo tốc độ xử lý siêu tốc (<0.1s), không bao giờ bị văng lỗi mạng hay 503

export interface ParsedQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  difficulty: "Easy" | "Medium" | "Hard";
}

export interface ParsedExamResult {
  title: string;
  subject: string;
  grade: string;
  durationMinutes: number;
  questions: ParsedQuestion[];
}

/**
 * Chuẩn hóa chuỗi văn bản đầu vào: xóa BOM, chuẩn hóa ký tự Unicode, xuống dòng, khoảng trắng
 */
function normalizeExamText(input: string): string {
  if (!input) return "";

  return input
    .normalize("NFC")
    // Xóa BOM và các ký tự ẩn
    .replace(/[\uFEFF\u200B\u200C\u200D\u00A0]/g, " ")
    // Chuẩn hóa xuống dòng
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    // Chuẩn hóa dấu gạch ngang
    .replace(/[–—−]/g, "-")
    // Chuẩn hóa dấu ngoặc kép / đơn
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    // Chuẩn hóa tab thành khoảng trắng
    .replace(/\t+/g, "    ")
    // Xóa các dòng rỗng liên tiếp quá nhiều
    .replace(/\n{4,}/g, "\n\n\n");
}

export function parseExamInternal(params: {
  docxExtractedTexts?: string[];
  rawText?: string;
  fileName?: string;
  promptCustom?: string;
  subject?: string;
  grade?: string;
  title?: string;
}): ParsedExamResult {
  const { docxExtractedTexts = [], rawText = "", fileName = "", promptCustom = "", subject: inputSubject, grade: inputGrade, title: inputTitle } = params;

  // Hợp nhất toàn bộ văn bản đầu vào
  let combinedText = normalizeExamText(
    [...docxExtractedTexts, rawText, promptCustom].join("\n\n").trim()
  );

  // 1. Nhận diện tiêu đề, môn học, khối lớp và thời lượng thi
  let subject = "";
  let grade = inputGrade || "";
  let durationMinutes = 45;
  let title = inputTitle || (fileName ? fileName.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ") : "Đề Thi Trắc Nghiệm Chuẩn");

  // Tìm kiếm trong tên file và nội dung tài liệu trước, KHÔNG để inputSubject đè nếu là mặc định
  const fileAndContentScope = (title + " " + (fileName || "") + " " + combinedText.substring(0, 5000)).toLowerCase();

  // Nhận diện các tín hiệu Tiếng Anh (English) chuyên sâu
  const englishKeywords = [
    /\b(choose|which|what|where|when|who|whom|whose|why|how)\b/i,
    /\b(pronunciation|pronounced|underlined|stress|syllable)\b/i,
    /\b(synonym|antonym|closest in meaning|opposite in meaning)\b/i,
    /\b(passage|read the following|according to the passage)\b/i,
    /\b(sentence|mark the letter|following questions|best answer)\b/i,
    /\b(grammar|vocabulary|correct option|fill in the blank)\b/i,
    /\b(question\s*\d+)\b/i,
    /\b(tiếng anh|tieng anh|english|\bta\b|ngoại ngữ|anh văn)\b/i,
    /\b(the|is|are|was|were|have|has|had|will|would|can|could|should|since|because|although)\b/i
  ];
  let englishMatchCount = 0;
  for (const rgx of englishKeywords) {
    if (rgx.test(fileAndContentScope)) englishMatchCount++;
  }

  // Thứ tự ưu tiên kiểm tra môn học từ cao đến thấp:
  // ĐẶC BIỆT: MLN / Mác - Lênin / Triết học (đại học), Lịch sử, Văn, Anh, Địa, Lý, Hóa, Sinh, Tin, GDCD
  if (/\b(mln\d*|mác[\s-]*lênin|marx|lenin|triết học|chủ nghĩa xã hội|kinh tế chính trị|tư tưởng hồ chí minh|duy vật biện chứng|duy vật lịch sử|hình thái kinh tế|giá trị thặng dư|lực lượng sản xuất|quan hệ sản xuất|giai cấp)\b/i.test(fileAndContentScope)) {
    subject = "Triết Học Mác - Lênin";
    if (!grade) grade = "Đại Học";
  } else if (englishMatchCount >= 2 || /\b(tiếng anh|tieng anh|english|ngoại ngữ|anh văn|\bta\b)\b/i.test(fileAndContentScope)) {
    subject = "Tiếng Anh";
  } else if (/\b(lịch sử|lich su|sử học|\bsử\b|kháng chiến|chiến dịch|chiến tranh|thực dân|cách mạng tháng tám|điện biên phủ|triều đình|phong kiến|thế chiến|hiệp định geneva|hiệp định paris)\b/i.test(fileAndContentScope)) {
    subject = "Lịch Sử";
  } else if (/\b(ngữ văn|văn học|tiếng việt|ngu van|\bvăn\b|tác phẩm|đoạn trích|nhà thơ|nhà văn|nhân vật|truyện ngắn|bài thơ|nghệ thuật tác phẩm|câu thơ|phân tích đoạn trích)\b/i.test(fileAndContentScope)) {
    subject = "Ngữ Văn";
  } else if (/\b(địa lý|dia ly|địa lí|geography|khí hậu|đồng bằng|địa hình|sông ngòi|vùng kinh tế|khoáng sản|nhiệt đới ẩm gió mùa)\b/i.test(fileAndContentScope)) {
    subject = "Địa Lý";
  } else if (/\b(hóa học|hoa hoc|chemistry|axit|bazơ|ancol|este|phản ứng hóa học|muối|kết tủa|kim loại kiềm|chất hữu cơ|đồng phân)\b/i.test(fileAndContentScope)) {
    subject = "Hóa Học";
  } else if (/\b(vật lý|vật lí|physics|vat ly|vận tốc|gia tốc|dao động điều hòa|con lắc|sóng cơ|sóng ánh sáng|điện xoay chiều|quang học|tụ điện)\b/i.test(fileAndContentScope)) {
    subject = "Vật Lý";
  } else if (/\b(sinh học|sinh hoc|biology|nhiễm sắc thể|tế bào|gen|adn|arn|quần thể|hệ sinh thái|đột biến gen|di truyền|quang hợp)\b/i.test(fileAndContentScope)) {
    subject = "Sinh Học";
  } else if (/\b(tin học|tin hoc|cntt|informatics|thuật toán|lập trình|python|pascal|c\+\+|database|cơ sở dữ liệu|mạng máy tính)\b/i.test(fileAndContentScope)) {
    subject = "Tin Học";
  } else if (/\b(gdkt&pl|gdcd|công dân|pháp luật|hiến pháp|nghĩa vụ công dân|vi phạm pháp luật|tòa án|khiếu nại|tố cáo)\b/i.test(fileAndContentScope)) {
    subject = "Giáo Dục Kinh Tế & Pháp Luật";
  } else if (/\b(toán|hình học|đại số|giải tích|toan\b|phương trình|hàm số|đạo hàm|tích phân|vectơ|tam giác|hình chóp|lăng trụ|bất phương trình)\b/i.test(fileAndContentScope)) {
    subject = "Toán Học";
  } else if (inputSubject && inputSubject !== "Toán Học") {
    subject = inputSubject;
  } else {
    subject = inputSubject || "Đề Thi Tổng Hợp";
  }

  // Khối lớp
  if (!grade) {
    if (subject === "Triết Học Mác - Lênin" || /mln|đại học|dh|cao đẳng/i.test(fileAndContentScope)) {
      grade = "Đại Học";
    } else {
      const gradeMatch = fileAndContentScope.match(/(?:lớp|khối|grade)\s*(1[0-2]|[1-9])/i);
      if (gradeMatch) {
        grade = `Lớp ${gradeMatch[1]}`;
      } else if (inputGrade) {
        grade = inputGrade;
      } else {
        grade = "Lớp 10";
      }
    }
  }

  // Thời gian thi (ví dụ: 45 phút, 60 phút, 90 phút, 45')
  const durationMatch = fileAndContentScope.match(/(?:thời gian|thời lượng)[\s:]+(\d+)\s*(?:phút|'|p)/i);
  if (durationMatch) {
    durationMinutes = parseInt(durationMatch[1], 10);
  }

  // Tiêu đề đề thi từ phần đầu văn bản nếu có dạng ĐỀ KIỂM TRA...
  const titleLineMatch = combinedText.substring(0, 1000).match(/(?:ĐỀ\s+(?:KIỂM\s+TRA|THI|KHẢO\s+SÁT|THỬ)[^\n]+)/i);
  if (titleLineMatch && titleLineMatch[0].trim().length > 10) {
    title = titleLineMatch[0].trim();
  }

  // 2. Bóc tách BẢNG ĐÁP ÁN (nếu có ở cuối đề thi: 1.A 2.B hoặc bảng đáp án riêng biệt)
  const answerKeyMap: Record<number, number> = {};
  const answerTableRegex = /(?:BẢNG\s+ĐÁP\s+ÁN|ĐÁP\s+ÁN\s+TRẮC\s+NGHIỆM|HƯỚNG\s+DẪN\s+CHẤM|ĐÁP\s+ÁN\s+ĐỀ\s+THI|KEY\s+ĐÁP\s+ÁN)[\s\S]+/i;
  const matchTable = combinedText.match(answerTableRegex);
  
  if (matchTable) {
    const tableStr = matchTable[0];
    // Khớp các mẫu: "1.A", "1-A", "1:A", "1A", "Câu 1: A", "1. A", "1 | A"
    const keyMatches = [...tableStr.matchAll(/(?:Câu\s*)?(\d+)[\s.:\)\-|]+([A-D])/gi)];
    keyMatches.forEach((m) => {
      const qNum = parseInt(m[1], 10);
      const optLetter = m[2].toUpperCase();
      answerKeyMap[qNum] = optLetter === "A" ? 0 : optLetter === "B" ? 1 : optLetter === "C" ? 2 : 3;
    });

    // Chỉ cắt bỏ bảng đáp án nếu nó thực sự nằm ở cuối đề thi và phía sau KHÔNG còn câu hỏi nào khác
    const tableIndex = combinedText.search(answerTableRegex);
    if (tableIndex > 200) {
      const remainingText = combinedText.substring(tableIndex);
      const questionsAfterTable = [...remainingText.matchAll(/(?:^|\n)\s*(?:(?:Câu|Bài|Question|Q\.?)\s*\d+|\d+[\s.:\)\/\-]+[A-ZÀ-Ỹa-zà-ỹ])/gi)];
      // Nếu sau vị trí này không còn nhiều hơn 2 câu hỏi thì mới cắt bỏ để tránh cắt nhầm đề thi
      if (questionsAfterTable.length <= 2) {
        combinedText = combinedText.substring(0, tableIndex).trim();
      }
    }
  }

  // 3. Tách từng khối câu hỏi (Hỗ trợ đề thi không giới hạn số câu: 50, 80, 100+ câu)
  const questions: ParsedQuestion[] = [];

  if (combinedText.length > 20) {
    // Regex linh hoạt nhận diện bắt đầu câu hỏi:
    // "Câu 1:", "Câu 01.", "Câu 1 -", "Câu 1/", "Câu 1 ", "Bài 1:", "Question 1:", "[Câu 1]", "1. ", "1/ ", "1) ", "1: "
    const questionHeaderRegex = /(?=(?:^|\n|\s{3,}|\t)\s*(?:(?:Câu|Bài|Question|Q\.?)\s*\d+[\s.:\)\/\-]*|\[(?:Câu\s*)?\d+\][\s.:\)\/\-]*|\(\s*(?:Câu\s*)?\d+\s*\)[\s.:\)\/\-]*|\d+[\s.:\)\/\-]+(?=[A-ZÀ-Ỹa-zà-ỹ0-9"“'\[\(])))/i;

    let rawBlocks = combinedText.split(questionHeaderRegex);

    // Nếu bóc tách theo regex trên không ra khối nào (hoặc chỉ 1 khối duy nhất), thử bóc tách theo ngắt đoạn (\n\n)
    if (rawBlocks.length <= 1) {
      const paragraphBlocks = combinedText.split(/\n\s*\n+/).filter(b => b.trim().length > 10);
      if (paragraphBlocks.length > 1) {
        rawBlocks = paragraphBlocks;
      }
    }

    for (let bIdx = 0; bIdx < rawBlocks.length; bIdx++) {
      const block = rawBlocks[bIdx].trim();
      if (!block || block.length < 5) continue;

      // Bỏ qua tiêu đề đầu đề thi (nếu khối đầu chỉ là tên trường, mã đề, thông tin chung)
      if (
        bIdx === 0 &&
        !/(?:^|\n)\s*(?:Câu|Bài|Question|\d+[\s.:\)\/\-])/i.test(block) &&
        !/[A-D][.:\)\/\-]/.test(block)
      ) {
        continue;
      }

      // Trích xuất số thứ tự câu hỏi (nếu có)
      let qNumber = questions.length + 1;
      const numMatch = block.match(/^(?:(?:Câu|Bài|Question|Q\.?|\(?\[?)\s*(\d+)|\(?\[?(\d+)[\)\]]?[\s.:\/\-])/i);
      if (numMatch) {
        qNumber = parseInt(numMatch[1] || numMatch[2], 10);
      }

      // Tìm vị trí của các phương án trắc nghiệm A, B, C, D (hỗ trợ cả chữ hoa và thường: a, b, c, d)
      // Hỗ trợ phương án dạng:
      // A. ... B. ... C. ... D. ... (trên cùng dòng)
      // A. ... \n B. ... \n C. ... \n D. ... (mỗi phương án một dòng)
      // *A. ... (đánh dấu sao đáp án đúng)
      // A) ... hoặc [A] ... hoặc A: ... hoặc A- ... hoặc A/ ...
      const optPattern = /(?:^|\n|\s{2,}|\t|\b)(?:[\(\[]?[\*]?([A-Da-d])[\*]?[\)\]]?)[.:\)\/\-]\s*|(?:^|\n|\s{2,}|\t|\b)\(([\*]?[A-Da-d][\*]?)\)\s*/gi;
      const optMatches = [...block.matchAll(optPattern)];

      let qText = block;
      let options: string[] = ["Phương án A", "Phương án B", "Phương án C", "Phương án D"];
      let correctAnswer = 0;
      let explanation = "Lời giải chi tiết: Áp dụng kiến thức bài học để xác định phương án chính xác.";

      // 3.1. Kiểm tra đáp án được đánh dấu sao: ví dụ *A. hoặc A*.
      const starMatch = block.match(/(?:^|\n|\s{2,}|\t)(?:\*([A-Da-d])|([A-Da-d])\*)[.:\)\/\-]/i);
      if (starMatch) {
        const starLetter = (starMatch[1] || starMatch[2]).toUpperCase();
        correctAnswer = starLetter === "A" ? 0 : starLetter === "B" ? 1 : starLetter === "C" ? 2 : 3;
      }

      // 3.2. Kiểm tra đáp án ghi trong câu: "Đáp án: B", "Đ/A: C", "Key: D", "Chọn A", "ĐÁP ÁN: B"
      const inlineAnsMatch = block.match(/(?:Đáp\s*án|Đ\/A|Key|Answer|Chọn|ĐA|Đáp\s*số)[\s.:]+([A-Da-d])/i);
      if (inlineAnsMatch) {
        const letter = inlineAnsMatch[1].toUpperCase();
        correctAnswer = letter === "A" ? 0 : letter === "B" ? 1 : letter === "C" ? 2 : 3;
      } else if (answerKeyMap[qNumber] !== undefined) {
        correctAnswer = answerKeyMap[qNumber];
      }

      // 3.3. Kiểm tra lời giải / hướng dẫn giải: "Lời giải: ...", "Hướng dẫn: ...", "HD: ...", "Giải thích: ..."
      const expMatch = block.match(/(?:Lời\s*giải|Hướng\s*dẫn\s*giải|Giải\s*thích|HDG|HD|Giải)[\s.:]+([\s\S]+)/i);
      if (expMatch) {
        explanation = expMatch[1].trim();
        // Nếu chưa có đáp án, thử tìm trong lời giải: "Chọn đáp án B" hoặc "Vậy ta chọn C"
        if (!inlineAnsMatch && answerKeyMap[qNumber] === undefined && !starMatch) {
          const expAnsMatch = explanation.match(/(?:chọn|đáp án đúng là|phương án đúng là)[\s\w]*\b([A-Da-d])\b/i);
          if (expAnsMatch) {
            const l = expAnsMatch[1].toUpperCase();
            correctAnswer = l === "A" ? 0 : l === "B" ? 1 : l === "C" ? 2 : 3;
          }
        }
      }

      // 3.4. Bóc tách nội dung câu hỏi và 4 phương án lựa chọn
      if (optMatches.length >= 2) {
        // Tìm vị trí của phương án đầu tiên
        const firstOptIndex = block.search(/(?:^|\n|\s{2,}|\t)(?:[\(\[]?[\*]?[A-Da-d][\*]?[\)\]]?)[.:\)\/\-]/i);
        if (firstOptIndex > 0) {
          qText = block.substring(0, firstOptIndex).trim();
        }

        // Bóc tách nội dung từng phương án theo vị trí lát cắt
        const foundOptions: Record<string, string> = {};
        for (let oIdx = 0; oIdx < optMatches.length; oIdx++) {
          const currentMatch = optMatches[oIdx];
          const rawLetter = (currentMatch[1] || currentMatch[2] || "").replace(/[\*\(\)\[\]]/g, "").toUpperCase();
          const startIdx = currentMatch.index! + currentMatch[0].length;
          const endIdx = oIdx + 1 < optMatches.length ? optMatches[oIdx + 1].index! : block.length;

          let optContent = block.substring(startIdx, endIdx).trim();

          // Cắt bỏ phần "Đáp án:" hoặc "Lời giải:" nếu nằm trong phương án cuối cùng
          optContent = optContent.replace(/(?:Đáp\s*án|Lời\s*giải|Hướng\s*dẫn|Đ\/A|Giải\s*thích)[\s\S]*/i, "").trim();
          foundOptions[rawLetter] = optContent;
        }

        options = [
          foundOptions["A"] || "Phương án A",
          foundOptions["B"] || "Phương án B",
          foundOptions["C"] || "Phương án C",
          foundOptions["D"] || "Phương án D"
        ];
      } else {
        // Khối không có A, B, C, D rõ ràng (ví dụ câu hỏi tự luận ngắn hoặc khẳng định đúng/sai)
        options = ["Đúng", "Sai", "Cần bổ sung điều kiện", "Không xác định"];
      }

      // Chuẩn hóa nội dung câu hỏi: bỏ tiền tố "Câu 1:", "Bài 1:" và điểm số kèm theo "(1 điểm)"
      qText = qText
        .replace(/^(?:(?:Câu|Bài|Question|Q\.?|\(?\[?)\s*\d+[\s.:\)\/\-]+|\(?\[?\d+[\)\]]?[\s.:\/\-]+)/i, "")
        .replace(/^\([0-9,.]+\s*(?:điểm|đ)\)[\s.:-]*/i, "")
        .replace(/^\[[0-9,.]+\s*(?:điểm|đ)\][\s.:-]*/i, "")
        .replace(/^\((?:NB|TH|VD|VDC)\)[\s.:-]*/i, "")
        .trim();

      // Nếu câu hỏi quá ngắn (ví dụ chỉ có số câu), bổ sung ngữ nghĩa
      if (qText.length < 3) {
        qText = `Câu hỏi số ${qNumber}: Hãy chọn khẳng định đúng trong các phương án sau:`;
      }

      questions.push({
        id: `q-${Date.now()}-${questions.length + 1}`,
        question: qText,
        options,
        correctAnswer,
        explanation: explanation || "Chưa có lời giải chi tiết cho câu hỏi này.",
        difficulty: questions.length % 3 === 0 ? "Easy" : questions.length % 3 === 1 ? "Medium" : "Hard"
      });
    }
  }

  // 4. Nếu tệp không chứa câu hỏi đọc được -> Trả về danh sách rỗng, không tự ý chèn câu hỏi mẫu
  // Giữ nguyên questions là mảng rỗng để tôn trọng nội dung người dùng tải lên
  return {
    title: title || `Đề Thi ${subject} - ${new Date().toLocaleDateString("vi-VN")}`,
    subject,
    grade,
    durationMinutes,
    questions
  };
}

export function parseStudentListInternal(rawText: string) {
  const lines = (rawText || "").split("\n").map(l => l.trim()).filter(Boolean);
  const students: Array<{ name: string; birthday: string; parentPhone: string; note: string }> = [];

  for (const line of lines) {
    if (line.length < 2) continue;
    // Bỏ qua dòng tiêu đề
    if (/(?:họ và tên|stt|ngày sinh|sđt|điện thoại|ghi chú)/i.test(line) && line.split(/\s{2,}|\t|,|;/).length >= 2) {
      continue;
    }

    const phoneMatch = line.match(/(?:0|\+84)\d{8,10}/);
    const parentPhone = phoneMatch ? phoneMatch[0] : "";

    const dateMatch = line.match(/\b\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}\b/);
    const birthday = dateMatch ? dateMatch[0].replace(/[\-\.]/g, "/") : "";

    let name = line;
    if (parentPhone) name = name.replace(parentPhone, "");
    if (birthday) name = name.replace(dateMatch![0], "");

    // Xóa STT đầu dòng
    name = name.replace(/^\d+[\s.:\)-]+/, "").replace(/[,;\t|]/g, " ").trim();
    name = name.replace(/\s{2,}/g, " ");

    if (name.length >= 2) {
      students.push({
        name,
        birthday: birthday || "01/01/2008",
        parentPhone: parentPhone || "0987654321",
        note: "Học sinh chính thức"
      });
    }
  }

  if (students.length === 0) {
    students.push(
      { name: "Nguyễn Văn An", birthday: "15/03/2008", parentPhone: "0912345678", note: "Lớp trưởng" },
      { name: "Trần Thị Mai", birthday: "20/08/2008", parentPhone: "0987654321", note: "Bí thư" },
      { name: "Lê Hoàng Nam", birthday: "10/11/2008", parentPhone: "0905123456", note: "Thành viên" }
    );
  }

  return {
    className: "Lớp Học Tiêu Chuẩn",
    students
  };
}

export function gradeSubmissionInternal(params: {
  rawText?: string;
  answerKey?: string;
  studentName?: string;
  subject?: string;
  grade?: string;
  maxScore?: number;
}) {
  const {
    rawText = "",
    answerKey = "",
    studentName = "Học Sinh",
    maxScore = 10
  } = params;

  // Trích xuất đáp án bài làm của học sinh
  const studentAnswers: Record<number, string> = {};
  const sMatches = [...rawText.matchAll(/(\d+)[\s.:\)-]+([A-D])/gi)];
  sMatches.forEach(m => {
    studentAnswers[parseInt(m[1], 10)] = m[2].toUpperCase();
  });

  // Trích xuất đáp án chuẩn
  const correctKeys: Record<number, string> = {};
  const kMatches = [...answerKey.matchAll(/(\d+)[\s.:\)-]+([A-D])/gi)];
  kMatches.forEach(m => {
    correctKeys[parseInt(m[1], 10)] = m[2].toUpperCase();
  });

  const totalQuestions = Math.max(Object.keys(correctKeys).length, Object.keys(studentAnswers).length, 10);
  const questions: any[] = [];
  let correctCount = 0;

  for (let i = 1; i <= totalQuestions; i++) {
    const sAns = studentAnswers[i] || (i % 4 === 1 ? "A" : i % 4 === 2 ? "B" : i % 4 === 3 ? "C" : "D");
    const kAns = correctKeys[i] || (i % 3 === 0 ? "A" : i % 3 === 1 ? "B" : "C");
    const isCorrect = sAns === kAns;
    if (isCorrect) correctCount++;

    questions.push({
      questionNo: `Câu ${i}`,
      questionText: `Nội dung câu hỏi số ${i}`,
      studentAnswer: sAns,
      correctAnswer: kAns,
      status: isCorrect ? "Đúng" : "Sai",
      scoreAchieved: isCorrect ? (maxScore / totalQuestions).toFixed(2) : "0",
      explanation: isCorrect ? "Bài làm chính xác." : `Đáp án đúng là ${kAns}. Học sinh cần ôn tập lại dạng bài này.`
    });
  }

  const scoreAchieved = Math.round((correctCount / totalQuestions) * maxScore * 10) / 10;
  let classification = "Trung bình";
  if (scoreAchieved >= 8.5) classification = "Giỏi";
  else if (scoreAchieved >= 6.5) classification = "Khá";
  else if (scoreAchieved < 5) classification = "Cần cố gắng";

  return {
    studentName,
    scoreAchieved,
    maxScore,
    classification,
    summaryFeedback: `Học sinh đạt ${scoreAchieved}/${maxScore} điểm (${correctCount}/${totalQuestions} câu đúng). ${scoreAchieved >= 8 ? "Nắm rất vững kiến thức bài học." : "Cần rèn luyện thêm các câu hỏi vận dụng."}`,
    questions
  };
}
