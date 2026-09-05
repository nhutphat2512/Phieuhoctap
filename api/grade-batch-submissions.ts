import type { VercelRequest, VercelResponse } from "@vercel/node";
import { GoogleGenAI, Type } from "@google/genai";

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
      endpoint: "/api/grade-batch-submissions",
      hasKey: !!process.env.GEMINI_API_KEY
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { submissions, answerKey, subject, grade, maxScore } = req.body || {};

  if (!Array.isArray(submissions) || submissions.length === 0) {
    return res.status(400).json({ error: "Danh sách bài làm trống." });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({
        error: "Chức năng AI Chấm Bài yêu cầu cấu hình GEMINI_API_KEY trong biến môi trường hệ thống."
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });

    const results = await Promise.all(
      submissions.slice(0, 5).map(async (item: any, index: number) => {
        const studentName = item.studentName || `Học sinh ${index + 1}`;
        let contents: any[] = [];

        const systemInstructionPrompt = `Bạn là Giám Khảo AI Chấm Bài Thông Minh & Giáo Viên Chuyên Nghiệp.
Nhiệm vụ của bạn là đọc/phân tích bài làm của học sinh (được gửi dưới dạng ảnh chụp, PDF, Word hoặc văn bản) và chấm điểm chính xác, tỉ mỉ, công bằng.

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

        const modelsToTry = ["gemini-3.8-flash", "gemini-flash-latest", "gemini-3.1-flash-lite"];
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
  } catch (err: any) {
    console.error("Error in grade-batch-submissions:", err);
    return res.status(500).json({ error: err?.message || "Lỗi khi chấm hàng loạt bằng AI." });
  }
}
