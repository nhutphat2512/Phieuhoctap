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
      endpoint: "/api/generate-questions",
      hasKey: !!process.env.GEMINI_API_KEY
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    let body = req.body;
    if (typeof body === "string") {
      try {
        body = JSON.parse(body);
      } catch (e) {}
    }

    const { topic, subject, grade, count, difficulty, customInstruction } = body || {};

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({
        error: "Chức năng AI Sinh Đề Thi yêu cầu cấu hình GEMINI_API_KEY trong biến môi trường hệ thống."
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

    const promptText = `Bạn là Chuyên gia Giáo dục & Khảo thí hàng đầu. Hãy tạo ${count || 5} câu hỏi trắc nghiệm chất lượng cao về:
- Môn học: ${subject || "Toán Học"}
- Khối lớp: ${grade || "Lớp 9"}
- Chủ đề/Bài học: ${topic || "Tổng hợp kiến thức"}
- Mức độ khó: ${difficulty || "Trung bình (Thông hiểu)"}
- Yêu cầu đặc biệt: ${customInstruction || "Nội dung câu hỏi chuẩn hóa giáo dục, có bẫy thông minh, 4 phương án A, B, C, D và lời giải chi tiết thuyết phục."}

Mỗi câu hỏi bao gồm 4 phương án trắc nghiệm A, B, C, D, chỉ số đáp án đúng (0=A, 1=B, 2=C, 3=D) và lời giải giải thích cặn kẽ.`;

    const modelsToTry = ["gemini-3.8-flash", "gemini-flash-latest", "gemini-3.1-flash-lite"];
    let response: any = null;
    let lastAiErr: any = null;

    for (const modelName of modelsToTry) {
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents: [{ text: promptText }],
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING, description: "Mã câu hỏi" },
                      question: { type: Type.STRING, description: "Nội dung câu hỏi" },
                      options: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                        description: "Mảng 4 phương án [A, B, C, D]"
                      },
                      correctAnswer: { type: Type.NUMBER, description: "Chỉ số đáp án đúng (0, 1, 2 hoặc 3)" },
                      explanation: { type: Type.STRING, description: "Lời giải chi tiết từng bước" },
                      difficulty: { type: Type.STRING, description: "Easy/Medium/Hard" }
                    },
                    required: ["id", "question", "options", "correctAnswer", "explanation"]
                  }
                }
              },
              required: ["questions"]
            }
          }
        });
        if (response && response.text) {
          break;
        }
      } catch (mErr: any) {
        lastAiErr = mErr;
      }
    }

    if (!response || !response.text) {
      throw lastAiErr || new Error("Không nhận được câu hỏi từ AI.");
    }

    let rawTextResult = (response.text || "").trim();
    if (rawTextResult.startsWith("```json")) {
      rawTextResult = rawTextResult.replace(/^```json\s*/i, "").replace(/\s*```$/i, "");
    } else if (rawTextResult.startsWith("```")) {
      rawTextResult = rawTextResult.replace(/^```\s*/i, "").replace(/\s*```$/i, "");
    }

    const parsedResult = JSON.parse(rawTextResult || "{}");
    return res.status(200).json({ status: "success", data: parsedResult });
  } catch (error: any) {
    console.error("Lỗi khi sinh câu hỏi thi bằng AI:", error);
    return res.status(500).json({ error: error?.message || "Không thể tự động tạo câu hỏi thi." });
  }
}
