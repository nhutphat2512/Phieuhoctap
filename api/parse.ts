import type { VercelRequest, VercelResponse } from "@vercel/node";
import { GoogleGenAI, Type } from "@google/genai";
import mammoth from "mammoth";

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

  const action = (req.query.action as string) || "exam";

  if (req.method === "GET") {
    return res.status(200).json({
      status: "ok",
      endpoint: `/api/parse?action=${action}`,
      hasKey: !!process.env.GEMINI_API_KEY
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({
        error: "Chức năng AI yêu cầu cấu hình GEMINI_API_KEY trong biến môi trường hệ thống."
      });
    }

    let body = req.body;
    if (typeof body === "string") {
      try {
        body = JSON.parse(body);
      } catch (e) {}
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });

    const modelsToTry = ["gemini-3.8-flash", "gemini-flash-latest", "gemini-3.1-flash-lite"];

    // ==========================================
    // LUỒNG 1: TRÍCH XUẤT DANH SÁCH HỌC SINH
    // ==========================================
    if (action === "student-list") {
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

    // ==========================================
    // LUỒNG 2: QUÉT & SOẠN ĐỀ THI
    // ==========================================
    const { files, fileBase64, mimeType, fileName, rawText, promptCustom } = body || {};

    let inputFiles: Array<{ fileBase64: string; mimeType: string; fileName?: string }> = [];
    if (Array.isArray(files) && files.length > 0) {
      inputFiles = files.slice(0, 5);
    } else if (fileBase64 && mimeType) {
      inputFiles = [{ fileBase64, mimeType, fileName }];
    }

    let contents: any[] = [];
    let docxExtractedTexts: string[] = [];

    if (inputFiles.length > 0) {
      for (let i = 0; i < inputFiles.length; i++) {
        const item = inputFiles[i];
        if (!item.fileBase64 || !item.mimeType) continue;

        if (item.mimeType.startsWith("image/")) {
          contents.push({
            inlineData: {
              mimeType: item.mimeType,
              data: item.fileBase64
            }
          });
        } else if (item.mimeType === "application/pdf") {
          contents.push({
            inlineData: {
              mimeType: "application/pdf",
              data: item.fileBase64
            }
          });
        } else if (item.mimeType.includes("officedocument.wordprocessingml")) {
          try {
            const buffer = Buffer.from(item.fileBase64, "base64");
            const extractionResult = await mammoth.extractRawText({ buffer });
            const extractedText = extractionResult.value;
            if (extractedText && extractedText.trim()) {
              docxExtractedTexts.push(`[Nội dung tệp Word ${item.fileName || `Tệp ${i + 1}`}]:\n${extractedText.trim()}`);
            }
          } catch (docxErr: any) {
            console.warn("Lỗi đọc tệp docx:", docxErr);
          }
        } else if (item.mimeType.startsWith("text/") || item.mimeType === "text/plain") {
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

    const promptInstruction = `Bạn là Chuyên gia Khảo thí và Trợ lý AI Soạn Đề Thi thông minh hàng đầu.
Nhiệm vụ của bạn là đọc và phân tích toàn bộ ${inputFiles.length > 0 ? `${inputFiles.length} hình ảnh / tệp tài liệu đề thi đính kèm (theo đúng thứ tự các trang)` : "nội dung văn bản được cung cấp"}.

HÃY THỰC HIỆN CÁC BƯỚC SAU:
1. Nhận diện ký tự quang học (Multimodal OCR) cực kỳ chuẩn xác từ các trang ảnh / tệp đề thi (bao gồm công thức Toán học, Vật Lý, Hóa Học, bảng biểu, hình vẽ mô tả hoặc chữ viết in/viết tay).
2. Trích xuất toàn bộ câu hỏi trắc nghiệm hoặc tự luận từ TẤT CẢ CÁC TRANG/HÌNH ẢNH theo đúng thứ tự logic xuyên suốt toàn bộ đề thi (không bỏ sót bất kỳ câu hỏi nào).
3. Chuẩn hóa mỗi câu hỏi thành cấu trúc trắc nghiệm 4 lựa chọn rõ ràng:
   - options: mảng 4 phương án [A, B, C, D]
   - correctAnswer: chỉ số đáp án đúng (0 = A, 1 = B, 2 = C, 3 = D)
   - explanation: Lời giải ngắn gọn 1-2 câu giải thích đáp án đúng (không viết quá dài dòng để phản hồi nhanh)
   - difficulty: mức độ nhận thức ("Easy" - Nhận biết, "Medium" - Thông hiểu, "Hard" - Vận dụng cao)
4. Xác định tiêu đề đề thi chuẩn, môn học, khối lớp và thời lượng thi dự kiến (phút).
${docxExtractedTexts.length > 0 ? `\n--- VĂN BẢN TRÍCH XUẤT TỪ TỆP ĐÍNH KÈM ---\n${docxExtractedTexts.join("\n\n")}\n--- HẾT VĂN BẢN ĐÍNH KÈM ---` : ""}
${rawText ? `\n--- VĂN BẢN / ĐỀ THI DO NGƯỜI DÙNG CUNG CẤP ---\n${rawText}\n--- HẾT ---` : ""}
${promptCustom ? `\nYêu cầu bổ sung đặc biệt của giáo viên: ${promptCustom}` : ""}`;

    contents.push({ text: promptInstruction });

    if (contents.length === 0 || (inputFiles.length === 0 && !rawText && docxExtractedTexts.length === 0)) {
      return res.status(400).json({ error: "Vui lòng tải lên ít nhất 1 ảnh đề thi, tệp PDF, Word hoặc dán nội dung đề thi." });
    }

    let response: any = null;
    let lastAiErr: any = null;

    for (const modelName of modelsToTry) {
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents: contents,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: "Tiêu đề đề thi" },
                subject: { type: Type.STRING, description: "Tên môn học" },
                grade: { type: Type.STRING, description: "Khối lớp" },
                durationMinutes: { type: Type.NUMBER, description: "Thời gian làm bài tính bằng phút" },
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING, description: "ID định danh câu hỏi" },
                      question: { type: Type.STRING, description: "Nội dung câu hỏi" },
                      options: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                        description: "Mảng 4 phương án [A, B, C, D]"
                      },
                      correctAnswer: { type: Type.NUMBER, description: "Chỉ số đáp án đúng (0, 1, 2, 3)" },
                      explanation: { type: Type.STRING, description: "Lời giải chi tiết" },
                      difficulty: { type: Type.STRING, description: "Easy, Medium, Hard" }
                    },
                    required: ["id", "question", "options", "correctAnswer", "explanation"]
                  }
                }
              },
              required: ["title", "subject", "questions"]
            }
          }
        });
        if (response && response.text) break;
      } catch (mErr: any) {
        lastAiErr = mErr;
      }
    }

    if (!response || !response.text) {
      throw lastAiErr || new Error("Không nhận được phản hồi từ AI.");
    }

    let rawTextResult = (response.text || "").trim();
    if (rawTextResult.startsWith("```json")) {
      rawTextResult = rawTextResult.replace(/^```json\s*/i, "").replace(/\s*```$/i, "");
    } else if (rawTextResult.startsWith("```")) {
      rawTextResult = rawTextResult.replace(/^```\s*/i, "").replace(/\s*```$/i, "");
    }

    return res.status(200).json({ status: "success", data: JSON.parse(rawTextResult || "{}") });
  } catch (error: any) {
    console.error("Lỗi khi phân tích đề thi:", error);
    return res.status(500).json({ error: error?.message || "Không thể phân tích đề thi bằng AI." });
  }
}
