import type { VercelRequest, VercelResponse } from "@vercel/node";
import { GoogleGenAI, Type } from "@google/genai";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import JSZip from "jszip";
import { parseExamInternal, parseStudentListInternal, gradeSubmissionInternal } from "./_parser.ts";

async function extractTextFromPdfBuffer(buffer: Buffer): Promise<string> {
  try {
    const parser = new PDFParse({ data: buffer });
    const res = await parser.getText();
    if (typeof res === "string") return res;
    if (res && typeof (res as any).text === "string") return (res as any).text;
    return "";
  } catch (err) {
    console.warn("Lỗi trích xuất văn bản PDF:", err);
    return "";
  }
}

async function extractImagesFromDocxBuffer(buffer: Buffer): Promise<Array<{ mimeType: string; data: string }>> {
  try {
    const zip = await JSZip.loadAsync(buffer);
    const mediaFiles = Object.keys(zip.files).filter((k) =>
      k.startsWith("word/media/") && /\.(png|jpe?g|webp|gif|bmp)$/i.test(k)
    );
    mediaFiles.sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, "") || "0", 10);
      const numB = parseInt(b.replace(/\D/g, "") || "0", 10);
      return numA - numB;
    });
    const images: Array<{ mimeType: string; data: string }> = [];
    for (const f of mediaFiles) {
      const file = zip.file(f);
      if (file) {
        const ext = f.split(".").pop()?.toLowerCase() || "png";
        const mime = ext === "jpg" || ext === "jpeg" ? "image/jpeg" : `image/${ext}`;
        const b64 = await file.async("base64");
        images.push({ mimeType: mime, data: b64 });
      }
      if (images.length >= 20) break;
    }
    return images;
  } catch (e) {
    console.warn("Lỗi trích xuất ảnh từ docx:", e);
    return [];
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,PATCH,DELETE,POST,PUT");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
  );

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method === "GET") {
    return res.status(200).json({
      status: "ok",
      endpoint: "/api/ai-analysis",
      actions: ["parse-exam", "parse-student-list", "grade-submission", "grade-batch-submissions"],
      hasKey: !!process.env.GEMINI_API_KEY
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    let body = req.body;
    if (typeof body === "string") {
      try { body = JSON.parse(body); } catch (e) {}
    }

    const action = ((req.query.action as string) || "").toLowerCase();
    const url = req.url || "";
    const apiKey = process.env.GEMINI_API_KEY;

    // Phân loại luồng tự động nếu action không được truyền rõ ràng
    const isStudentList = action === "parse-student-list" || url.includes("parse-student-list");
    const isBatchGrade = action === "grade-batch-submissions" || action === "batch" || url.includes("grade-batch-submissions") || Array.isArray(body?.submissions);
    const isSingleGrade = action === "grade-submission" || action === "grade" || url.includes("grade-submission") || body?.answerKey || body?.studentName;
    const isParseExam = action === "parse-exam" || url.includes("parse-exam") || (!isStudentList && !isBatchGrade && !isSingleGrade);

    // =========================================================================
    // NẾU KHÔNG CÓ GEMINI_API_KEY: TỰ ĐỘNG XỬ LÝ NỘI BỘ TRONG CODE (KHÔNG BÁO LỖI)
    // =========================================================================
    if (!apiKey) {
      if (isStudentList) {
        const { rawText } = body || {};
        const result = parseStudentListInternal(rawText || "");
        return res.status(200).json({ status: "success", data: result });
      }

      if (isBatchGrade) {
        const { submissions = [], answerKey, subject, grade, maxScore } = body || {};
        const results = submissions.map((sub: any, idx: number) => {
          return gradeSubmissionInternal({
            rawText: sub.rawText || sub.content || "",
            answerKey: answerKey || "",
            studentName: sub.studentName || `Học sinh ${idx + 1}`,
            subject,
            grade,
            maxScore: maxScore || 10
          });
        });
        return res.status(200).json({ status: "success", data: results });
      }

      if (isSingleGrade) {
        const { rawText, answerKey, subject, grade, studentName, maxScore } = body || {};
        const result = gradeSubmissionInternal({
          rawText,
          answerKey,
          studentName,
          subject,
          grade,
          maxScore: maxScore || 10
        });
        return res.status(200).json({ status: "success", data: result });
      }

      // Mặc định: Phân tích và quét đề thi
      const { files, fileBase64, mimeType, fileName, rawText, promptCustom } = body || {};
      let inputFiles: Array<{ fileBase64: string; mimeType: string; fileName?: string }> = [];
      if (Array.isArray(files) && files.length > 0) {
        inputFiles = files.slice(0, 5);
      } else if (fileBase64 && mimeType) {
        inputFiles = [{ fileBase64, mimeType, fileName }];
      }

      let docxExtractedTexts: string[] = [];
      for (let i = 0; i < inputFiles.length; i++) {
        const item = inputFiles[i];
        if (!item.fileBase64 || !item.mimeType) continue;

        if (item.mimeType.includes("officedocument.wordprocessingml")) {
          try {
            const buffer = Buffer.from(item.fileBase64, "base64");
            const extractionResult = await mammoth.extractRawText({ buffer });
            if (extractionResult.value && extractionResult.value.trim()) {
              docxExtractedTexts.push(`[Nội dung tệp Word ${item.fileName || `Tệp ${i + 1}`}]:\n${extractionResult.value.trim()}`);
            }
          } catch (docxErr) {
            console.warn("Lỗi đọc tệp docx nội bộ:", docxErr);
          }
        } else if (item.mimeType.startsWith("text/") || item.mimeType === "text/plain") {
          try {
            const decodedText = Buffer.from(item.fileBase64, "base64").toString("utf-8");
            if (decodedText.trim()) {
              docxExtractedTexts.push(`[Nội dung tệp Text ${item.fileName || `Tệp ${i + 1}`}]:\n${decodedText.trim()}`);
            }
          } catch (txtErr) {
            console.warn("Lỗi đọc tệp txt nội bộ:", txtErr);
          }
        }
      }

      const parsedExam = parseExamInternal({
        docxExtractedTexts,
        rawText,
        fileName: inputFiles[0]?.fileName || fileName,
        promptCustom
      });

      return res.status(200).json({ status: "success", data: parsedExam });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });

    const modelsToTry = ["gemini-2.5-flash", "gemini-flash-latest", "gemini-3.1-flash-lite", "gemini-3.8-flash"];

    // =========================================================================
    // 1. LUỒNG: TRÍCH XUẤT DANH SÁCH HỌC SINH (parse-student-list)
    // =========================================================================
    if (isStudentList) {
      const { fileBase64, mimeType, rawText } = body || {};

      let contents: any[] = [];
      const promptText = `Bạn là Chuyên gia Xử lý Dữ liệu Giáo dục.
Nhiệm vụ của bạn là đọc và trích xuất danh sách học sinh từ tài liệu đính kèm (ảnh chụp sổ điểm, danh sách in, PDF, Excel hoặc văn bản dán vào).
Hãy trích xuất tên lớp học và danh sách từng học sinh gồm: họ và tên (name), ngày sinh (birthday - định dạng DD/MM/YYYY nếu có), số điện thoại phụ huynh (parentPhone), ghi chú (note).`;

      contents.push({ text: promptText });

      if (fileBase64 && mimeType) {
        contents.push({
          inlineData: {
            mimeType,
            data: fileBase64
          }
        });
      } else if (rawText) {
        contents.push({ text: `DANH SÁCH HỌC SINH ĐẦU VÀO:\n${rawText}` });
      }

      let aiResponse: any = null;
      for (const modelName of modelsToTry) {
        try {
          aiResponse = await ai.models.generateContent({
            model: modelName,
            contents,
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  className: { type: Type.STRING },
                  students: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        birthday: { type: Type.STRING },
                        parentPhone: { type: Type.STRING },
                        note: { type: Type.STRING }
                      },
                      required: ["name"]
                    }
                  }
                },
                required: ["students"]
              }
            }
          });
          if (aiResponse && aiResponse.text) break;
        } catch (e) {}
      }

      if (!aiResponse || !aiResponse.text) {
        throw new Error("Không nhận được kết quả phân tích danh sách từ AI.");
      }

      let rawTextResult = (aiResponse.text || "").trim();
      if (rawTextResult.startsWith("```json")) {
        rawTextResult = rawTextResult.replace(/^```json\s*/i, "").replace(/\s*```$/i, "");
      } else if (rawTextResult.startsWith("```")) {
        rawTextResult = rawTextResult.replace(/^```\s*/i, "").replace(/\s*```$/i, "");
      }

      return res.status(200).json({ status: "success", data: JSON.parse(rawTextResult || "{}") });
    }

    // =========================================================================
    // 2. LUỒNG: CHẤM BÀI HÀNG LOẠT (grade-batch-submissions)
    // =========================================================================
    if (isBatchGrade) {
      const { submissions, answerKey, subject, grade, maxScore } = body || {};

      if (!Array.isArray(submissions) || submissions.length === 0) {
        return res.status(400).json({ error: "Danh sách bài làm trống." });
      }

      const results = await Promise.all(
        submissions.slice(0, 5).map(async (item: any, index: number) => {
          const studentName = item.studentName || `Học sinh ${index + 1}`;
          let contents: any[] = [];

          const systemInstructionPrompt = `Bạn là Giám Khảo AI Chấm Bài Thông Minh & Giáo Viên Chuyên Nghiệp.
Nhiệm vụ của bạn là đọc/phân tích bài làm của học sinh (ảnh chụp, PDF, Word hoặc văn bản) và chấm điểm chính xác, tỉ mỉ, công bằng.

Thang điểm tối đa: ${maxScore || 10}.
Môn học: ${subject || "Tự do"}.
Khối lớp: ${grade || "Tự do"}.
Tên học sinh: ${studentName}.

${answerKey ? `ĐÁP ÁN & THANG ĐIỂM CHUẨN CỦA GIÁO VIÊN ĐẦU VÀO:\n---\n${answerKey}\n---` : "Lưu ý: Nếu không có đáp án của giáo viên đi kèm, hãy dùng tri thức chuẩn xác của bạn đối với môn học để tự phân tích câu hỏi và đối chiếu bài làm."}`;

          contents.push({ text: systemInstructionPrompt });

          if (item.fileBase64 && item.mimeType) {
            contents.push({
              inlineData: {
                mimeType: item.mimeType,
                data: item.fileBase64
              }
            });
          } else if (item.rawText) {
            contents.push({ text: `BÀI LÀM CỦA HỌC SINH ${studentName}:\n${item.rawText}` });
          }

          let aiResponse: any = null;
          for (const modelName of modelsToTry) {
            try {
              aiResponse = await ai.models.generateContent({
                model: modelName,
                contents,
                config: {
                  responseMimeType: "application/json",
                  responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                      studentName: { type: Type.STRING },
                      scoreAchieved: { type: Type.NUMBER },
                      maxScore: { type: Type.NUMBER },
                      classification: { type: Type.STRING },
                      summaryFeedback: { type: Type.STRING },
                      questions: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            questionNo: { type: Type.STRING },
                            questionText: { type: Type.STRING },
                            studentAnswer: { type: Type.STRING },
                            status: { type: Type.STRING },
                            scoreAchieved: { type: Type.STRING },
                            correctAnswer: { type: Type.STRING },
                            errorLocation: { type: Type.STRING },
                            explanation: { type: Type.STRING }
                          },
                          required: ["questionNo", "studentAnswer", "status", "scoreAchieved", "explanation"]
                        }
                      }
                    },
                    required: ["studentName", "scoreAchieved", "maxScore", "classification", "summaryFeedback", "questions"]
                  }
                }
              });
              if (aiResponse && aiResponse.text) break;
            } catch (e) {}
          }

          if (!aiResponse || !aiResponse.text) {
            throw new Error(`Không nhận được phản hồi chấm bài cho học sinh ${studentName}`);
          }

          let rawText = (aiResponse.text || "").trim();
          if (rawText.startsWith("```json")) {
            rawText = rawText.replace(/^```json\s*/i, "").replace(/\s*```$/i, "");
          } else if (rawText.startsWith("```")) {
            rawText = rawText.replace(/^```\s*/i, "").replace(/\s*```$/i, "");
          }

          return JSON.parse(rawText || "{}");
        })
      );

      return res.status(200).json({ status: "success", data: results });
    }

    // =========================================================================
    // 3. LUỒNG: CHẤM BÀI ĐƠN LẺ (grade-submission)
    // =========================================================================
    if (isSingleGrade) {
      const { fileBase64, mimeType, rawText, answerKey, subject, grade, studentName, maxScore } = body || {};

      let contents: any[] = [];
      const systemInstructionPrompt = `Bạn là Giám Khảo AI Chấm Bài Thông Minh & Giáo Viên Chuyên Nghiệp.
Nhiệm vụ của bạn là đọc/phân tích bài làm của học sinh (ảnh chụp giấy viết tay/đánh máy, PDF, Word hoặc văn bản) và tiến hành chấm điểm bài làm đó một cách chính xác, tỉ mỉ và công bằng.

Thang điểm tối đa: ${maxScore || 10}.
Môn học: ${subject || "Tự do"}.
Khối lớp: ${grade || "Tự do"}.
Tên học sinh: ${studentName || "Học sinh"}.

${answerKey ? `ĐÁP ÁN & THANG ĐIỂM CHUẨN CỦA GIÁO VIÊN ĐẦU VÀO:\n---\n${answerKey}\n---` : "Lưu ý: Nếu không có đáp án của giáo viên đi kèm, hãy dùng tri thức chuẩn xác của bạn đối với môn học để tự phân tích câu hỏi và đối chiếu bài làm."}`;

      contents.push({ text: systemInstructionPrompt });

      if (fileBase64 && mimeType) {
        contents.push({
          inlineData: {
            mimeType,
            data: fileBase64
          }
        });
      } else if (rawText) {
        contents.push({ text: `BÀI LÀM CỦA HỌC SINH:\n${rawText}` });
      }

      let aiResponse: any = null;
      for (const modelName of modelsToTry) {
        try {
          aiResponse = await ai.models.generateContent({
            model: modelName,
            contents,
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  studentName: { type: Type.STRING },
                  scoreAchieved: { type: Type.NUMBER },
                  maxScore: { type: Type.NUMBER },
                  classification: { type: Type.STRING },
                  summaryFeedback: { type: Type.STRING },
                  questions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        questionNo: { type: Type.STRING },
                        questionText: { type: Type.STRING },
                        studentAnswer: { type: Type.STRING },
                        status: { type: Type.STRING },
                        scoreAchieved: { type: Type.STRING },
                        correctAnswer: { type: Type.STRING },
                        errorLocation: { type: Type.STRING },
                        explanation: { type: Type.STRING }
                      },
                      required: ["questionNo", "studentAnswer", "status", "scoreAchieved", "explanation"]
                    }
                  }
                },
                required: ["studentName", "scoreAchieved", "maxScore", "classification", "summaryFeedback", "questions"]
              }
            }
          });
          if (aiResponse && aiResponse.text) break;
        } catch (e) {}
      }

      if (!aiResponse || !aiResponse.text) {
        throw new Error("Không nhận được phản hồi chấm bài từ AI.");
      }

      let rawTextResult = (aiResponse.text || "").trim();
      if (rawTextResult.startsWith("```json")) {
        rawTextResult = rawTextResult.replace(/^```json\s*/i, "").replace(/\s*```$/i, "");
      } else if (rawTextResult.startsWith("```")) {
        rawTextResult = rawTextResult.replace(/^```\s*/i, "").replace(/\s*```$/i, "");
      }

      return res.status(200).json({ status: "success", data: JSON.parse(rawTextResult || "{}") });
    }

    // =========================================================================
    // 4. LUỒNG: BÓC TÁCH & SOẠN ĐỀ THI TỰ ĐỘNG (parse-exam) BẰNG AI CHUẨN BỘ GD&ĐT
    // =========================================================================
    const { files, fileBase64, mimeType, fileName, rawText, promptCustom } = body || {};

    let inputFiles: Array<{ fileBase64: string; mimeType: string; fileName?: string }> = [];
    if (Array.isArray(files) && files.length > 0) {
      inputFiles = files.slice(0, 100);
    } else if (fileBase64 && mimeType) {
      inputFiles = [{ fileBase64, mimeType, fileName }];
    }

    let docxExtractedTexts: string[] = [];
    let inlineGeminiFiles: Array<{ inlineData: { mimeType: string; data: string } }> = [];

    if (inputFiles.length > 0) {
      for (let i = 0; i < inputFiles.length; i++) {
        const item = inputFiles[i];
        if (!item.fileBase64) continue;

        const fName = (item.fileName || `Tệp ${i + 1}`).toLowerCase();
        const mType = (item.mimeType || "").toLowerCase();

        // Image files can be sent directly to Gemini multimodal
        if (mType.startsWith("image/")) {
          inlineGeminiFiles.push({
            inlineData: {
              mimeType: item.mimeType,
              data: item.fileBase64
            }
          });
          continue;
        }

        if (mType === "application/pdf" || fName.endsWith(".pdf")) {
          try {
            const buffer = Buffer.from(item.fileBase64, "base64");
            const pdfText = await extractTextFromPdfBuffer(buffer);
            if (pdfText && pdfText.trim()) {
              docxExtractedTexts.push(`[Nội dung tệp PDF ${item.fileName || `Tệp ${i + 1}`}]:\n${pdfText.trim()}`);
            } else {
              // If PDF is scanned images, send to Gemini as inlineData
              inlineGeminiFiles.push({
                inlineData: {
                  mimeType: "application/pdf",
                  data: item.fileBase64
                }
              });
            }
          } catch (pdfErr: any) {
            console.warn("Lỗi đọc tệp pdf:", pdfErr?.message);
          }
        } else if (mType.includes("officedocument.wordprocessingml") || fName.endsWith(".docx")) {
          try {
            const buffer = Buffer.from(item.fileBase64, "base64");
            const extractionResult = await mammoth.extractRawText({ buffer });
            const extractedText = extractionResult.value;
            if (extractedText && extractedText.trim()) {
              docxExtractedTexts.push(`[Nội dung tệp Word ${item.fileName || `Tệp ${i + 1}`}]:\n${extractedText.trim()}`);
            }

            // Trích xuất hình ảnh nhúng bên trong file DOCX từ word/media/ để gửi trực tiếp cho Gemini
            const docxImages = await extractImagesFromDocxBuffer(buffer);
            docxImages.forEach((img) => {
              inlineGeminiFiles.push({ inlineData: img });
            });
          } catch (docxErr: any) {
            console.warn("Lỗi đọc tệp docx:", docxErr?.message);
          }
        } else if (mType.includes("msword") || fName.endsWith(".doc")) {
          try {
            const buffer = Buffer.from(item.fileBase64, "base64");
            const rawStr = buffer.toString("utf-8");
            const cleanMatches = rawStr.match(/[\p{L}\p{N}\p{P}\s]{10,}/gu);
            if (cleanMatches && cleanMatches.length > 0) {
              const extracted = cleanMatches.join("\n").trim();
              if (extracted.length > 50) {
                docxExtractedTexts.push(`[Nội dung tệp Word .doc ${item.fileName}]:\n${extracted}`);
              }
            }
          } catch (docErr) {}
        } else if (mType.startsWith("text/") || mType === "text/plain" || fName.endsWith(".txt") || fName.endsWith(".csv")) {
          try {
            const decodedText = Buffer.from(item.fileBase64, "base64").toString("utf-8");
            if (decodedText.trim()) {
              docxExtractedTexts.push(`[Nội dung tệp Text ${item.fileName || `Tệp ${i + 1}`}]:\n${decodedText.trim()}`);
            }
          } catch (txtErr) {
            console.warn("Lỗi đọc tệp txt:", txtErr);
          }
        }
      }
    }

    const combinedExtractedText = [...docxExtractedTexts, rawText || ""].filter(Boolean).join("\n\n").trim();

    // -------------------------------------------------------------------------
    // AI SCANNING VỚI GEMINI (NẾU CÓ KEY VÀ DỮ LIỆU ĐẦU VÀO)
    // -------------------------------------------------------------------------
    if (apiKey && (combinedExtractedText.length > 20 || inlineGeminiFiles.length > 0)) {
      try {
        const aiPrompt = `Bạn là Chuyên gia Khảo thí và Đo lường Giáo dục Quốc gia chuyên trách cấu trúc đề thi Tốt nghiệp THPT theo chương trình GDPT 2018 của Bộ GD&ĐT Việt Nam.
Nhiệm vụ: Phân tích, bóc tách và chuẩn hóa 100% đề thi của TẤT CẢ các môn học (Toán, Vật lí, Hóa học, Sinh học, Lịch sử, Địa lí, GDKT&PL, Tin học, Tiếng Anh, Ngữ văn).

QUY TẮC BẮT BUỘC THEO QUY CHẾ BỘ GD&ĐT:
1. BẮT BUỘC QUÉT TÁCH BIỆT RÕ RÀNG 3 PHẦN ĐỘC LẬP CỦA ĐỀ THI:
   - Phần 1 (PART I - MULTIPLE_CHOICE): Câu hỏi trắc nghiệm 4 lựa chọn A, B, C, D (chọn 1 phương án đúng duy nhất). Thường gồm 18 câu (từ Câu 1 đến Câu 18 với Toán/KHTN) hoặc 24-40 câu với Tiếng Anh/KHXH. Đặt part: "I", type: "MULTIPLE_CHOICE". Xác định correctAnswer (0=A, 1=B, 2=C, 3=D). Nếu là bài đọc hiểu Tiếng Anh hoặc đoạn ngữ liệu đọc hiểu Sử/Địa/Văn, bắt buộc trích xuất toàn bộ văn bản ngữ liệu vào trường "passage".
   - Phần 2 (PART II - TRUE_FALSE): Câu hỏi trắc nghiệm Đúng/Sai gồm đúng 4 câu (Câu 1 đến Câu 4). Mỗi câu bắt buộc gồm 4 ý con a, b, c, d độc lập (mảng tfItems: [{label: "a", text: "...", isCorrect: boolean}, {label: "b", text: "...", isCorrect: boolean}, {label: "c", text: "...", isCorrect: boolean}, {label: "d", text: "...", isCorrect: boolean}]). Đặt part: "II", type: "TRUE_FALSE". TUYỆT ĐỐI KHÔNG biến 4 ý a,b,c,d thành phương án chọn 1 A,B,C,D.
   - Phần 3 (PART III - SHORT_ANSWER): Câu hỏi trắc nghiệm trả lời ngắn gồm đúng 6 câu (Câu 1 đến Câu 6). Thí sinh tự điền số hoặc kết quả tính toán vào trường "shortAnswer" (chuỗi đáp số). Đặt part: "III", type: "SHORT_ANSWER".
   - Phần 4 (PART IV - ESSAY): Nếu đề thi có phần Tự luận/Viết đoạn văn/Nghị luận (như môn Ngữ văn), đặt part: "IV", type: "ESSAY".

2. QUY TẮC ĐÁNH MÃ ĐỊNH DANH ID VÀ SỐ THỨ TỰ (CHỐNG TRÙNG CÂU HỎI TUYỆT ĐỐI):
   - Đánh mã định danh ID duy nhất theo đúng format chuẩn của Bộ:
     + Phần 1: part1_q1 -> part1_q18 (hoặc tiếp tục đến câu cuối cùng của Phần 1).
     + Phần 2: part2_q1 -> part2_q4.
     + Phần 3: part3_q1 -> part3_q6.
     + Phần 4: part4_q1 -> part4_q2 (nếu có tự luận).
   - Số thứ tự "number" của câu hỏi phải đánh lại từ 1 cho từng phần riêng biệt (Phần 1 có câu 1 đến 18; Phần 2 có câu 1 đến 4; Phần 3 có câu 1 đến 6).
   - Tuyệt đối KHÔNG gộp hoặc đè số thứ tự của Phần 2 hay Phần 3 vào Phần 1.

3. Định dạng Công thức & Ký hiệu Khoa học:
   - BẮT BUỘC chuẩn hóa mọi công thức Toán học, Vật lí, Hóa học (chỉ số trên dưới ion, số mũ, phân số, tích phân, căn thức, phương trình phản ứng hóa học) sang cú pháp chuẩn LaTeX đặt trong cặp dấu $...$ (ví dụ: $\\text{Fe}^{3+}$, $\\text{Cl}^-$, $\\frac{a}{b}$, $\\int_{a}^{b} f(x)dx$, $\\sqrt{x^2+1}$).
   - Đánh dấu "hasImage: true" và trích xuất mô tả chi tiết vào "imagePrompt" nếu câu hỏi có bảng biến thiên, đồ thị hàm số, hình học không gian hoặc sơ đồ/hình vẽ thí nghiệm.

4. Chống sót câu và chống trùng lặp:
   - Quét tuần tự từng trang từ câu đầu tiên đến câu cuối cùng của đề thi.
   - Không được tự ý bỏ qua bất kỳ câu nào trong tài liệu.
   - Không được sinh câu hỏi trùng lặp hoặc tự bịa thêm câu ngoài tài liệu.

${promptCustom ? `YÊU CẦU BỔ SUNG TỪ GIÁO VIÊN: ${promptCustom}\n` : ""}`;

        const contents: any[] = [{ text: aiPrompt }];

        // Add inline files (images or PDFs)
        inlineGeminiFiles.forEach(fileObj => {
          contents.push(fileObj);
        });

        // Add extracted text
        if (combinedExtractedText) {
          contents.push({
            text: `NỘI DUNG TÀI LIỆU ĐỀ THI CẦN BÓC TÁCH:\n---\n${combinedExtractedText.substring(0, 100000)}\n---`
          });
        }

        let aiExamResponse: any = null;
        for (const modelName of modelsToTry) {
          try {
            aiExamResponse = await ai.models.generateContent({
              model: modelName,
              contents,
              config: {
                responseMimeType: "application/json",
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    subject: { type: Type.STRING },
                    grade: { type: Type.STRING },
                    durationMinutes: { type: Type.NUMBER },
                    questions: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          number: { type: Type.NUMBER },
                          part: { type: Type.STRING, enum: ["I", "II", "III", "IV"] },
                          type: { type: Type.STRING, enum: ["MULTIPLE_CHOICE", "TRUE_FALSE", "SHORT_ANSWER", "ESSAY"] },
                          question: { type: Type.STRING },
                          passage: { type: Type.STRING },
                          options: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING }
                          },
                          correctAnswer: { type: Type.NUMBER },
                          tfItems: {
                            type: Type.ARRAY,
                            items: {
                              type: Type.OBJECT,
                              properties: {
                                label: { type: Type.STRING, enum: ["a", "b", "c", "d"] },
                                text: { type: Type.STRING },
                                isCorrect: { type: Type.BOOLEAN }
                              },
                              required: ["label", "text", "isCorrect"]
                            }
                          },
                          shortAnswer: { type: Type.STRING },
                          hasImage: { type: Type.BOOLEAN },
                          imagePrompt: { type: Type.STRING },
                          explanation: { type: Type.STRING }
                        },
                        required: ["number", "type", "question"]
                      }
                    }
                  },
                  required: ["title", "subject", "questions"]
                }
              }
            });
            if (aiExamResponse && aiExamResponse.text) break;
          } catch (modelErr) {
            console.warn(`Thử model ${modelName} cho parse-exam không thành công, tiếp tục model khác...`);
          }
        }

        if (aiExamResponse && aiExamResponse.text) {
          let rawJson = (aiExamResponse.text || "").trim();
          if (rawJson.startsWith("```json")) {
            rawJson = rawJson.replace(/^```json\s*/i, "").replace(/\s*```$/i, "");
          } else if (rawJson.startsWith("```")) {
            rawJson = rawJson.replace(/^```\s*/i, "").replace(/\s*```$/i, "");
          }

          const parsedObj = JSON.parse(rawJson || "{}");
          if (parsedObj.questions && Array.isArray(parsedObj.questions) && parsedObj.questions.length > 0) {
            // Chuẩn hóa câu hỏi sang định dạng tương thích 100% với hệ thống máy tính
            // Tách biệt 3 phần rõ ràng và đánh mã ID duy nhất: part1_q1 -> part1_q18, part2_q1 -> part2_q4, part3_q1 -> part3_q6
            let lastPassage = "";
            const partCounters: Record<string, number> = { I: 0, II: 0, III: 0, IV: 0 };
            const seenIds = new Set<string>();

            const normalizedQuestions = parsedObj.questions.map((q: any, idx: number) => {
              const qTypeStr = (q.type || "").toUpperCase();
              const isTf = qTypeStr === "TRUE_FALSE" || (q.tfItems && q.tfItems.length > 0);
              const isShort = qTypeStr === "SHORT_ANSWER" || q.shortAnswer !== undefined;
              const isEssay = qTypeStr === "ESSAY";

              // Xác định Part chuẩn hóa
              let partKey: "I" | "II" | "III" | "IV" = "I";
              if (q.part === "II" || isTf) partKey = "II";
              else if (q.part === "III" || isShort) partKey = "III";
              else if (q.part === "IV" || isEssay) partKey = "IV";
              else partKey = "I";

              const partNum = partKey === "I" ? 1 : partKey === "II" ? 2 : partKey === "III" ? 3 : 4;
              partCounters[partKey] = (partCounters[partKey] || 0) + 1;

              // Số thứ tự trong phần (1..18 cho Phần 1, 1..4 cho Phần 2, 1..6 cho Phần 3)
              const qNumInPart = (typeof q.number === "number" && q.number > 0 && q.number <= 60)
                ? q.number
                : partCounters[partKey];

              // Mã định danh ID duy nhất: part1_q1 -> part1_q18, part2_q1 -> part2_q4, part3_q1 -> part3_q6
              let uniqueId = `part${partNum}_q${qNumInPart}`;
              if (seenIds.has(uniqueId)) {
                uniqueId = `part${partNum}_q${qNumInPart}_${idx + 1}`;
              }
              seenIds.add(uniqueId);

              if (q.passage && q.passage.trim().length > 20) {
                lastPassage = q.passage.trim();
              }

              // Mặc định câu trong cùng cụm đọc hiểu (nhất là Tiếng Anh / Ngữ Văn) được kế thừa passage
              const effectivePassage = q.passage?.trim() || lastPassage || undefined;

              // Format options
              let opts = Array.isArray(q.options) ? q.options : [];
              if (isTf && opts.length === 0 && Array.isArray(q.tfItems)) {
                opts = q.tfItems.map((item: any) => `${item.label}) ${item.text}`);
              }

              // Format tfStatements
              const tfStatements = Array.isArray(q.tfItems) && q.tfItems.length > 0
                ? q.tfItems.map((item: any) => ({
                    id: `stmt-${item.label}`,
                    label: item.label,
                    text: item.text,
                    isCorrect: !!item.isCorrect
                  }))
                : undefined;

              const tfAnswers = Array.isArray(q.tfItems) && q.tfItems.length > 0
                ? q.tfItems.map((item: any) => !!item.isCorrect)
                : undefined;

              return {
                id: uniqueId,
                number: qNumInPart,
                part: partKey,
                type: isTf ? "true_false" : isShort ? "short_answer" : isEssay ? "essay" : "mcq",
                question: q.question,
                passageText: effectivePassage,
                options: opts,
                correctAnswer: typeof q.correctAnswer === "number" ? q.correctAnswer : 0,
                tfStatements,
                tfAnswers,
                shortAnswerKey: q.shortAnswer ? String(q.shortAnswer).trim() : undefined,
                explanation: q.explanation || "Đáp án chuẩn trích xuất từ đề thi.",
                hasImage: !!q.hasImage,
                imagePrompt: q.imagePrompt || undefined,
                points: isTf ? 1.0 : isShort ? 0.25 : isEssay ? 2.0 : 0.25
              };
            });

            return res.status(200).json({
              status: "success",
              data: {
                title: parsedObj.title || "Đề Thi Trắc Nghiệm Chuẩn",
                subject: parsedObj.subject || "Toán Học",
                grade: parsedObj.grade || "Lớp 12",
                durationMinutes: parsedObj.durationMinutes || 50,
                questions: normalizedQuestions
              }
            });
          }
        }
      } catch (aiErr: any) {
        console.warn("AI parse-exam gặp cảnh báo, chuyển sang bộ parser nội bộ tối ưu:", aiErr?.message);
      }
    }

    // Dự phòng an toàn 100% bằng bộ phân tích nội bộ (Local Parser)
    const localResult = parseExamInternal({
      docxExtractedTexts,
      rawText,
      fileName: inputFiles[0]?.fileName || fileName,
      promptCustom
    });

    return res.status(200).json({ status: "success", data: localResult });
  } catch (error: any) {
    console.error("Lỗi khi xử lý bóc tách đề thi, chuyển sang fallback an toàn:", error);
    try {
      const fallbackResult = parseExamInternal({
        rawText: typeof req.body === "object" ? req.body?.rawText : "",
        fileName: typeof req.body === "object" ? req.body?.fileName : ""
      });
      return res.status(200).json({ status: "success", data: fallbackResult });
    } catch (e) {
      return res.status(200).json({
        status: "success",
        data: {
          title: "Đề Thi Trắc Nghiệm Mới",
          subject: "Toán Học",
          grade: "Lớp 10",
          durationMinutes: 45,
          questions: []
        }
      });
    }
  }
}
