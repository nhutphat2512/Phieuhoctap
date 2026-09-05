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
      endpoint: "/api/parse-student-list",
      hasKey: !!process.env.GEMINI_API_KEY
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { fileBase64, mimeType, rawText, fileName } = req.body || {};

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({
        error: "Chức năng AI Trích Xuất Danh Sách yêu cầu cấu hình GEMINI_API_KEY trong biến môi trường hệ thống."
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

    const parsedResult = JSON.parse(rawTextResult || "{}");
    return res.status(200).json({ status: "success", data: parsedResult });
  } catch (err: any) {
    console.error("Error in parse-student-list:", err);
    return res.status(500).json({ error: err?.message || "Không thể phân tích danh sách học sinh." });
  }
}
