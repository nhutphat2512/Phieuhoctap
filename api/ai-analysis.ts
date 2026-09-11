import type { VercelRequest, VercelResponse } from "@vercel/node";
import { GoogleGenAI, Type } from "@google/genai";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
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
    // 4. LUỒNG: BÓC TÁCH & SOẠN ĐỀ THI TỰ ĐỘNG (parse-exam) - 100% LOCAL PARSER
    // =========================================================================
    const { files, fileBase64, mimeType, fileName, rawText, promptCustom } = body || {};

    let inputFiles: Array<{ fileBase64: string; mimeType: string; fileName?: string }> = [];
    if (Array.isArray(files) && files.length > 0) {
      inputFiles = files.slice(0, 100);
    } else if (fileBase64 && mimeType) {
      inputFiles = [{ fileBase64, mimeType, fileName }];
    }

    let docxExtractedTexts: string[] = [];

    if (inputFiles.length > 0) {
      for (let i = 0; i < inputFiles.length; i++) {
        const item = inputFiles[i];
        if (!item.fileBase64) continue;

        const fName = (item.fileName || `Tệp ${i + 1}`).toLowerCase();
        const mType = (item.mimeType || "").toLowerCase();

        if (mType === "application/pdf" || fName.endsWith(".pdf")) {
          try {
            const buffer = Buffer.from(item.fileBase64, "base64");
            const pdfText = await extractTextFromPdfBuffer(buffer);
            if (pdfText && pdfText.trim()) {
              docxExtractedTexts.push(`[Nội dung tệp PDF ${item.fileName || `Tệp ${i + 1}`}]:\n${pdfText.trim()}`);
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
