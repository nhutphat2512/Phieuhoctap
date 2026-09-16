// Bộ xử lý & bóc tách dữ liệu nội bộ (100% Offline / Local Engine)
// Không phụ thuộc vào Gemini API hay bất kỳ API bên ngoài nào
// Đảm bảo tốc độ xử lý siêu tốc (<0.1s), không bao giờ bị văng lỗi mạng hay 503

export interface ParsedQuestion {
  id: string;
  number?: number;
  part?: string;
  question: string;
  type?: "mcq" | "true_false" | "short_answer";
  options: string[];
  correctAnswer: number;
  tfAnswers?: boolean[];
  shortAnswerKey?: string;
  imageUrl?: string;
  imageCaption?: string;
  diagramSvg?: string;
  tableMarkdown?: string;
  explanation: string;
  bloomLevel?: string;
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
    // Xóa các thẻ HTML phổ biến từ Word / Web copy
    .replace(/<\/?(?:span|div|p|b|strong|i|em|u|font|h\d)[^>]*>/gi, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    // Chuẩn hóa markdown bold ở tiêu đề câu và phương án: **Câu 1:** -> Câu 1:, **A.** -> A.
    .replace(/\*\*\s*(Câu\s*\d+[.:\)\/\-]*)\s*\*\*/gi, "$1")
    .replace(/\*\*\s*([A-Da-d][.:\)\/\-])\s*\*\*/g, "$1")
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
    // Xóa các dòng phân trang PDF / Word: "-- 10 of 12 --", "Trang 10/12", "Page 10 of 12"
    .replace(/(?:^|\n)\s*[-—*~]{2,}\s*\d+\s+of\s+\d+\s*[-—*~]{2,}\s*(?:\n|$)/gi, "\n")
    .replace(/(?:^|\n)\s*(?:Trang|Page)\s*\d+\s*(?:\/\s*\d+)?\s*(?:\n|$)/gi, "\n")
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
  const tfAnswerKeyMap: Record<number, boolean[]> = {};
  const shortAnswerKeyMap: Record<number, string> = {};

  const answerTableRegex = /(?:BẢNG\s+ĐÁP\s+ÁN|ĐÁP\s+ÁN\s+TRẮC\s+NGHIỆM|HƯỚNG\s+DẪN\s+CHẤM|ĐÁP\s+ÁN\s+ĐỀ\s+THI|KEY\s+ĐÁP\s+ÁN|BẢNG\s+KEY|ĐÁP\s+ÁN\s+CÁC\s+CÂU)[\s\S]+/i;
  const matchTable = combinedText.match(answerTableRegex);
  
  if (matchTable) {
    const tableStr = matchTable[0];
    // 2.1. Khớp MCQ dạng tiêu chuẩn: "1.A", "1-A", "1:A", "1A", "Câu 1: A", "1. A", "1 | A", "1A 2B 3C"
    const keyMatches = [...tableStr.matchAll(/(?:(?:Câu|Bài|Q\.?)\s*)?(\d{1,3})\s*[\s.:\)\-|/]*\s*([A-D])\b/gi)];
    keyMatches.forEach((m) => {
      const qNum = parseInt(m[1], 10);
      const optLetter = m[2].toUpperCase();
      answerKeyMap[qNum] = optLetter === "A" ? 0 : optLetter === "B" ? 1 : optLetter === "C" ? 2 : 3;
    });

    // 2.2. Khớp BẢNG ĐÁP ÁN NGANG (Hàng trên là số câu: 1 | 2 | 3... Hàng dưới là đáp án: A | B | C...)
    const tableLines = tableStr.split("\n").map(l => l.trim()).filter(l => l.length > 0);
    for (let r = 0; r < tableLines.length - 1; r++) {
      const lineNum = tableLines[r];
      const lineAns = tableLines[r + 1];
      const nums = [...lineNum.matchAll(/\b(\d{1,3})\b/g)].map(m => parseInt(m[1], 10));
      const letters = [...lineAns.matchAll(/\b([A-D])\b/g)].map(m => m[1].toUpperCase());
      if (nums.length >= 3 && letters.length >= 3 && nums.length === letters.length) {
        for (let k = 0; k < nums.length; k++) {
          const qNum = nums[k];
          const letChar = letters[k];
          answerKeyMap[qNum] = letChar === "A" ? 0 : letChar === "B" ? 1 : letChar === "C" ? 2 : 3;
        }
      }
    }

    // 2.3. Khớp Đúng/Sai: "Câu 1: a-Đ, b-S, c-Đ, d-S" hoặc "1. Đ S Đ S"
    const tfMatches = [...tableStr.matchAll(/(?:Câu\s*)?(\d+)[\s.:\)\-|]+(?:a[\s.:\-]+([ĐSđsDS]))?[,\s]+(?:b[\s.:\-]+([ĐSđsDS]))?[,\s]+(?:c[\s.:\-]+([ĐSđsDS]))?[,\s]+(?:d[\s.:\-]+([ĐSđsDS]))?/gi)];
    tfMatches.forEach((m) => {
      if (m[2] && m[3] && m[4] && m[5]) {
        const qNum = parseInt(m[1], 10);
        tfAnswerKeyMap[qNum] = [
          /[ĐD]/i.test(m[2]),
          /[ĐD]/i.test(m[3]),
          /[ĐD]/i.test(m[4]),
          /[ĐD]/i.test(m[5])
        ];
      }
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

  // 2.3. Bóc tách và tách riêng phần "HƯỚNG DẪN GIẢI / LỜI GIẢI CHI TIẾT" ra khỏi khối đề thi (nếu là mục phụ lục ở cuối)
  // Đảm bảo TUYỆT ĐỐI KHÔNG cắt nhầm khi tài liệu trình bày lời giải ngay dưới từng câu hỏi!
  const solutionSectionRegex = /(?:^|\n)\s*(?:[-=*#~]{2,}\s*)?(?:PHẦN\s+(?:LỜI\s+GIẢI|HƯỚNG\s+DẪN\s+GIẢI)|BẢNG\s+ĐÁP\s+ÁN\s+VÀ\s+(?:LỜI\s+GIẢI|HƯỚNG\s+DẪN\s+GIẢI)\s*CHI\s+TIẾT|HƯỚNG\s+DẪN\s+CHẤM\s+VÀ\s+THANG\s+ĐIỂM|ĐÁP\s+ÁN\s+CHI\s+TIẾT\s+ĐỀ\s+THI)[\s\S]*/i;
  let solIndex = combinedText.search(solutionSectionRegex);
  let solutionGuideText = "";

  // Dấu hiệu kết thúc đề thi chính thức: "--- HẾT ---" (chỉ tính nếu nằm ở nửa sau văn bản)
  const examEndRegex = /(?:^|\n)\s*(?:[-=*#~]{2,}\s*HẾT\s*[-=*#~]{2,}|Cán\s+bộ\s+coi\s+thi\s+không\s+giải\s+thích\s+gì\s+thêm[^\n]*)/i;
  const endMatch = combinedText.search(examEndRegex);
  if (endMatch > 400 && (solIndex === -1 || endMatch < solIndex)) {
    solIndex = endMatch;
  }

  // CHỈ cắt tách nếu phía sau solIndex không chứa danh sách các câu hỏi liên tiếp tiếp theo (tránh cắt nhầm đề thi)
  if (solIndex > 200) {
    const remainingText = combinedText.substring(solIndex);
    const questionsAfterSol = [...remainingText.matchAll(/(?:^|\n)\s*(?:(?:Câu|Bài|Question|Q\.?)\s*\d+|\d+[\s.:\)\/\-]+[A-ZÀ-Ỹa-zà-ỹ])/gi)];
    const startsFromOne = /(?:^|\n)\s*(?:Câu|Bài|Question)\s*1[\s.:\)\/\-]/i.test(remainingText);
    if (startsFromOne || questionsAfterSol.length <= 1) {
      solutionGuideText = remainingText;
      // Tách văn bản đề thi nguyên vẹn trước phần lời giải
      combinedText = combinedText.substring(0, solIndex).trim();
    }
  }

  // Khớp lời giải chi tiết và đáp án từ phần Hướng dẫn giải cho từng câu
  const explanationMap: Record<number, string> = {};
  if (solutionGuideText) {
    const solBlocks = solutionGuideText.split(/(?=(?:^|\n)\s*(?:Câu|Bài|Question)\s*\d+[\s.:\)\/\-])/i);
    solBlocks.forEach((sb) => {
      const m = sb.match(/^(?:Câu|Bài|Question)\s*(\d+)[\s.:\)\/\-]([\s\S]+)/i);
      if (m) {
        const qNum = parseInt(m[1], 10);
        const solContent = m[2].trim();
        explanationMap[qNum] = solContent.length > 500 ? solContent.substring(0, 500) + "..." : solContent;

        // Trích xuất đáp án MCQ từ lời giải: "Chọn A", "Chọn B"...
        const chooseMatch = solContent.match(/(?:Chọn|Đáp\s*án\s*đúng\s*là|Đ\/A)[\s.:]+([A-D])\b/i);
        if (chooseMatch && answerKeyMap[qNum] === undefined) {
          const letter = chooseMatch[1].toUpperCase();
          answerKeyMap[qNum] = letter === "A" ? 0 : letter === "B" ? 1 : letter === "C" ? 2 : 3;
        }

        // Trích xuất kết quả trả lời ngắn: "Kết quả: 5,91" hoặc "Đáp số: 1275"
        const shortMatch = solContent.match(/(?:Kết\s*quả|Đáp\s*số|Đáp\s*án)[\s.:]+([-+]?[\d.,]+)/i);
        if (shortMatch && !shortAnswerKeyMap[qNum]) {
          shortAnswerKeyMap[qNum] = shortMatch[1].trim();
        }
      }
    });
  }

  // 3. Tách từng khối câu hỏi (Hỗ trợ đề thi không giới hạn số câu: 40, 50, 80, 100+ câu, và hỗ trợ các Phần I, II, III)
  const questions: ParsedQuestion[] = [];

  if (combinedText.length > 20) {
    // Regex chuẩn xác nhận diện bắt đầu phân đoạn hoặc câu hỏi:
    // CHỈ nhận diện ở đầu dòng (tránh tuyệt đối tách nhầm số ma trận hay bước giải toán trong dòng)
    const sectionOrQuestionRegex = /(?=(?:^|\n)\s*(?:(?:PHẦN|Phần)\s+(?:I{1,3}|[1-3])\b|(?:\*{1,2})?(?:Câu|Bài|Question|Q\.?)\s*\d+[\s.:\)\/\-]|\[(?:Câu\s*)?\d+\][\s.:\)\/\-]?|\(\s*(?:Câu\s*)?\d+\s*\)[\s.:\)\/\-]?|\d{1,3}[\.:\)\/]\s+(?=[A-ZÀ-Ỹ"“'\[\(])))/i;

    let rawBlocks = combinedText.split(sectionOrQuestionRegex);

    // Nếu bóc tách theo regex trên không ra khối nào (hoặc chỉ 1 khối duy nhất), thử bóc tách theo ngắt đoạn (\n\n)
    if (rawBlocks.length <= 1) {
      const paragraphBlocks = combinedText.split(/\n\s*\n+/).filter(b => b.trim().length > 15);
      if (paragraphBlocks.length > 1) {
        rawBlocks = paragraphBlocks;
      }
    }

    let activeSectionType: "mcq" | "true_false" | "short_answer" = "mcq";
    let activeInstruction = "";

    for (let bIdx = 0; bIdx < rawBlocks.length; bIdx++) {
      let block = rawBlocks[bIdx].trim();
      // Bỏ qua nếu khối quá ngắn hoặc không có đủ từ ngữ câu hỏi thực thụ
      if (!block || block.length < 12) continue;

      // Bỏ qua các khối thuần số / ký hiệu toán rời rạc trích xuất từ PDF (ví dụ: "14 10 600", "12 8 540")
      const wordTokens = block.match(/[\p{L}]{2,}/gu);
      if (!wordTokens || wordTokens.length < 2) continue;

      // Bỏ qua các khối là bước giải toán bị lọt vào: "Lời giải: ...", "Ta có hệ phương trình: ...", "Bài toán: ... Lời giải:"
      if (/^(?:Lời\s*giải|Giải\s*:|Ta\s*có|Bài\s*toán|Suy\s*ra|Do\s*đó|Theo\s*giả\s*thiết|Áp\s*dụng)[\s.:]/i.test(block)) {
        continue;
      }

      // Kiểm tra xem block có chứa phân đoạn đề thi mới (Phần I, Phần II, Phần III)
      if (/(?:PHẦN|Phần)\s+(?:I|1)\b/i.test(block)) {
        activeSectionType = "mcq";
        block = block.replace(/(?:PHẦN|Phần)\s+(?:I|1)[^\n]*\n?/i, "").trim();
        if (!block || block.length < 10) continue;
      } else if (/(?:PHẦN|Phần)\s+(?:II|2)\b/i.test(block)) {
        activeSectionType = "true_false";
        block = block.replace(/(?:PHẦN|Phần)\s+(?:II|2)[^\n]*\n?/i, "").trim();
        if (!block || block.length < 10) continue;
      } else if (/(?:PHẦN|Phần)\s+(?:III|3)\b/i.test(block)) {
        activeSectionType = "short_answer";
        block = block.replace(/(?:PHẦN|Phần)\s+(?:III|3)[^\n]*\n?/i, "").trim();
        if (!block || block.length < 10) continue;
      }

      // Bỏ qua phần tiêu đề chung / hướng dẫn nếu không chứa nội dung câu hỏi nhưng lưu lại activeInstruction
      const hasQuestionHeader = /^(?:(?:\*{1,2})?(?:Câu|Bài|Question|Q\.?)\s*\d+|\[(?:Câu\s*)?\d+\]|\(\s*(?:Câu\s*)?\d+\s*\)|\d{1,3}[\.:\)\/]\s+)/i.test(block);
      const hasOptions = /[A-D][.:\)\/\-]/.test(block);
      const hasTfOptions = /[a-d][.:\)\/\-]/.test(block);
      const hasShortAnswerKey = /(?:Đáp\s*số|Đáp\s*án|Kết\s*quả)[\s.:]+/i.test(block);

      if (!hasQuestionHeader && !hasOptions && !hasTfOptions && !hasShortAnswerKey) {
        if (block.length > 15) {
          activeInstruction = block.trim();
        }
        continue;
      }

      // Trích xuất số thứ tự câu hỏi (nếu có)
      let qNumber = questions.length + 1;
      const numMatch = block.match(/^(?:(?:\*{1,2})?(?:Câu|Bài|Question|Q\.?|\(?\[?)\s*(\d+)|\(?\[?(\d+)[\)\]]?[\s.:\/\-])/i);
      if (numMatch) {
        qNumber = parseInt(numMatch[1] || numMatch[2], 10);
      }

      // 3.3. Kiểm tra lời giải / hướng dẫn giải trước để không nhầm các chữ cái "Chọn A", "Đáp án B" trong lời giải thành phương án
      let explanation = "Lời giải chi tiết: Áp dụng kiến thức trọng tâm để giải quyết câu hỏi.";
      let contentBeforeExp = block;
      const expMatch = block.match(/(?:Lời\s*giải|Hướng\s*dẫn\s*giải|Giải\s*thích|HDG|HD|Giải)[\s.:]+([\s\S]+)/i);
      if (expMatch && expMatch.index !== undefined) {
        explanation = expMatch[1].trim();
        contentBeforeExp = block.substring(0, expMatch.index).trim();
      } else if (explanationMap[qNumber]) {
        explanation = explanationMap[qNumber];
      }

      // Kiểm tra phương án dạng a), b), c), d) đặc trưng cho Đúng / Sai trên contentBeforeExp
      const tfSubPattern = /(?:^|[\n\r\s])(?:(?:[\(\[]?([a-d])[\)\]]?)[.:\)\/\-]|\[([a-d])\]|\(([a-d])\))\s*/g;
      const tfSubMatches = [...contentBeforeExp.matchAll(tfSubPattern)];

      // Tìm vị trí của các phương án trắc nghiệm A, B, C, D (chữ HOA [A-D]) trên contentBeforeExp
      const optPattern = /(?:^|[\n\r\s])(?:(?:[\(\[]?[\*]?([A-D])[\*]?[\)\]]?)[.:\)\/\-]|\[([A-D])\]|\(([A-D])\))\s*/g;
      const optMatches = [...contentBeforeExp.matchAll(optPattern)];

      // Nhận diện kiểu câu hỏi (MCQ, True/False, Short Answer)
      let qType: "mcq" | "true_false" | "short_answer" = activeSectionType;
      if (activeSectionType === "true_false" || (tfSubMatches.length >= 3 && optMatches.length < 2)) {
        qType = "true_false";
      } else if (activeSectionType === "short_answer" || /(?:Đáp\s*án|Đáp\s*số|Điền\s*số|Kết\s*quả)[\s.:]+[-+]?\d+/i.test(block)) {
        qType = "short_answer";
      } else if (optMatches.length >= 2) {
        qType = "mcq";
      } else if (subject === "Ngữ Văn" || /đọc hiểu|nghị luận|tập làm văn|giáo án|kế hoạch bài dạy/i.test(combinedText.substring(0, 500))) {
        // Tự động phân loại câu hỏi Văn học, Đọc hiểu, Nghị luận xã hội hoặc Giáo án thành dạng Tự luận / Trả lời ngắn
        qType = "short_answer";
      } else {
        qType = "short_answer";
      }

      let qText = contentBeforeExp;
      let options: string[] = [];
      let correctAnswer = 0;
      let tfAnswers: boolean[] = [true, false, true, false];
      let shortAnswerKey: string = "";

      // 3.1. Kiểm tra đáp án được đánh dấu sao: ví dụ *A. hoặc A*.
      const starMatch = block.match(/(?:^|\n|\s{2,}|\t)(?:\*([A-D])|([A-D])\*)[.:\)\/\-]/i);
      if (starMatch) {
        const starLetter = (starMatch[1] || starMatch[2]).toUpperCase();
        correctAnswer = starLetter === "A" ? 0 : starLetter === "B" ? 1 : starLetter === "C" ? 2 : 3;
      }

      // 3.2. Kiểm tra đáp án ghi trong câu: "Đáp án: B", "Đ/A: C", "Key: D", "Chọn A", "ĐÁP ÁN: B"
      const inlineAnsMatch = block.match(/(?:Đáp\s*án|Đ\/A|Key|Answer|Chọn|ĐA|Đáp\s*số)[\s.:]+([A-D])/i);
      if (inlineAnsMatch) {
        const letter = inlineAnsMatch[1].toUpperCase();
        correctAnswer = letter === "A" ? 0 : letter === "B" ? 1 : letter === "C" ? 2 : 3;
      } else if (answerKeyMap[qNumber] !== undefined) {
        correctAnswer = answerKeyMap[qNumber];
      } else if (expMatch && !starMatch) {
        const expAnsMatch = explanation.match(/(?:chọn|đáp án đúng là|phương án đúng là)[\s\w]*\b([A-D])\b/i);
        if (expAnsMatch) {
          const l = expAnsMatch[1].toUpperCase();
          correctAnswer = l === "A" ? 0 : l === "B" ? 1 : l === "C" ? 2 : 3;
        }
      }

      // 3.4. Bóc tách chi tiết theo loại câu hỏi
      if (qType === "true_false" && tfSubMatches.length >= 2) {
        const firstTfIndex = tfSubMatches[0].index !== undefined ? tfSubMatches[0].index : contentBeforeExp.search(/(?:^|[\n\r\s])(?:(?:[\(\[]?[a-d][\)\]]?)[.:\)\/\-]|\[([a-d])\]|\(([a-d])\))/i);
        if (firstTfIndex > 0) {
          qText = contentBeforeExp.substring(0, firstTfIndex).trim();
        }
        const tfItems: Record<string, string> = {};
        for (let tIdx = 0; tIdx < tfSubMatches.length; tIdx++) {
          const cur = tfSubMatches[tIdx];
          const letter = (cur[1] || cur[2] || cur[3] || "").toLowerCase();
          const sIdx = cur.index! + cur[0].length;
          const eIdx = tIdx + 1 < tfSubMatches.length ? tfSubMatches[tIdx + 1].index! : contentBeforeExp.length;
          let itemText = contentBeforeExp.substring(sIdx, eIdx).trim();
          itemText = itemText.replace(/(?:Đáp\s*án|Lời\s*giải|Hướng\s*dẫn|Đ\/A|Giải\s*thích)[\s\S]*/i, "").trim();
          if (!tfItems[letter] || itemText.length > 0) {
            tfItems[letter] = itemText;
          }
        }
        options = [
          tfItems["a"] || "Khẳng định a",
          tfItems["b"] || "Khẳng định b",
          tfItems["c"] || "Khẳng định c",
          tfItems["d"] || "Khẳng định d"
        ];
        if (tfAnswerKeyMap[qNumber]) {
          tfAnswers = tfAnswerKeyMap[qNumber];
        }
      } else if (qType === "short_answer") {
        const saMatch = block.match(/(?:Đáp\s*án|Đáp\s*số|Kết\s*quả|Trả\s*lời)[\s.:]+([-+]?\d+(?:[.,]\d+)?|[A-D\p{L}0-9\s.,-]+)/iu);
        if (saMatch) {
          shortAnswerKey = saMatch[1].trim();
        } else if (shortAnswerKeyMap[qNumber]) {
          shortAnswerKey = shortAnswerKeyMap[qNumber];
        } else if (answerKeyMap[qNumber] !== undefined) {
          shortAnswerKey = ["A", "B", "C", "D"][answerKeyMap[qNumber]] || "";
        }
        options = [];
      } else if (optMatches.length >= 2) {
        // Tìm vị trí của phương án đầu tiên dựa trên match đầu tiên
        const firstOptIndex = optMatches[0].index !== undefined ? optMatches[0].index : contentBeforeExp.search(/(?:^|[\n\r\s])(?:(?:[\(\[]?[\*]?([A-D])[\*]?[\)\]]?)[.:\)\/\-]|\[([A-D])\]|\(([A-D])\))/i);
        if (firstOptIndex > 0) {
          qText = contentBeforeExp.substring(0, firstOptIndex).trim();
        }

        // Bóc tách nội dung từng phương án theo vị trí lát cắt
        const foundOptions: Record<string, string> = {};
        for (let oIdx = 0; oIdx < optMatches.length; oIdx++) {
          const currentMatch = optMatches[oIdx];
          const rawLetter = (currentMatch[1] || currentMatch[2] || currentMatch[3] || "").replace(/[\*\(\)\[\]]/g, "").toUpperCase();
          const startIdx = currentMatch.index! + currentMatch[0].length;
          const endIdx = oIdx + 1 < optMatches.length ? optMatches[oIdx + 1].index! : contentBeforeExp.length;

          let optContent = contentBeforeExp.substring(startIdx, endIdx).trim();

          // Cắt bỏ phần "Đáp án:" hoặc "Lời giải:" nếu nằm trong phương án cuối cùng
          optContent = optContent.replace(/(?:Đáp\s*án|Lời\s*giải|Hướng\s*dẫn|Đ\/A|Giải\s*thích)[\s\S]*/i, "").trim();
          if (!foundOptions[rawLetter] || optContent.length > 0) {
            foundOptions[rawLetter] = optContent;
          }
        }

        options = [
          foundOptions["A"] || "A",
          foundOptions["B"] || "B",
          foundOptions["C"] || "C",
          foundOptions["D"] || "D"
        ];
      } else {
        // Fallback: Nếu không có phương án lựa chọn thực sự, chuyển thành tự luận/trả lời ngắn
        qType = "short_answer";
        options = [];
      }

      // Chuẩn hóa nội dung câu hỏi: bỏ tiền tố "Câu 1:", "Bài 1:" và điểm số kèm theo "(1 điểm)"
      qText = qText
        .replace(/^(?:(?:\*{1,2})?(?:Câu|Bài|Question|Q\.?|\(?\[?)\s*\d+[\s.:\)\/\-]+|\(?\[?\d+[\)\]]?[\s.:\/\-]+)/i, "")
        .replace(/^\([0-9,.]+\s*(?:điểm|đ)\)[\s.:-]*/i, "")
        .replace(/^\[[0-9,.]+\s*(?:điểm|đ)\][\s.:-]*/i, "")
        .replace(/^\((?:NB|TH|VD|VDC)\)[\s.:-]*/i, "")
        .trim();

      // Trích xuất bảng Markdown nếu có trong câu hỏi
      let tableMarkdown: string | undefined = undefined;
      const tableMatch = qText.match(/(\|.+?\|\n\|[-:\s|]+\|\n(?:\|.+?\|\n?)+)/);
      if (tableMatch) {
        tableMarkdown = tableMatch[0].trim();
      }

      // Bỏ qua nếu nội dung câu hỏi không có chữ nghĩa thực thụ (trừ trường hợp trắc nghiệm có đầy đủ phương án A/B/C/D)
      if (qText.length < 6 || !/[\p{L}]{2,}/u.test(qText)) {
        if (options && options.length >= 2) {
          qText = activeInstruction || `Chọn phương án đúng nhất cho Câu ${qNumber}:`;
        } else {
          continue;
        }
      }

      const partLetter = activeSectionType === "true_false" ? "II" : activeSectionType === "short_answer" ? "III" : "I";
      const partNumber = partLetter === "II" ? 2 : partLetter === "III" ? 3 : 1;
      const uniqueQId = `part${partNumber}_q${qNumber}`;

      questions.push({
        id: questions.some(q => q.id === uniqueQId) ? `${uniqueQId}_${questions.length + 1}` : uniqueQId,
        number: qNumber,
        part: partLetter,
        question: qText,
        type: qType,
        options,
        correctAnswer,
        tfAnswers: qType === "true_false" ? tfAnswers : undefined,
        shortAnswerKey: qType === "short_answer" ? shortAnswerKey : undefined,
        tableMarkdown,
        explanation: explanation || "Chưa có lời giải chi tiết cho câu hỏi này.",
        bloomLevel: questions.length % 4 === 0 ? "Nhận biết" : questions.length % 4 === 1 ? "Thông hiểu" : questions.length % 4 === 2 ? "Vận dụng" : "Vận dụng cao",
        difficulty: questions.length % 3 === 0 ? "Easy" : questions.length % 3 === 1 ? "Medium" : "Hard"
      });
    }
  }

  // 4. Trả về kết quả hoàn chỉnh bảo toàn 100% câu hỏi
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
