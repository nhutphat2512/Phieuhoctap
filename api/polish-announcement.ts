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
      endpoint: "/api/polish-announcement",
      hasKey: !!process.env.GEMINI_API_KEY
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { title, content, tone, type, target, instructions } = req.body || {};

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({
        error: "Yêu cầu cấu hình GEMINI_API_KEY trong biến môi trường hệ thống."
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

    const promptText = `Bạn là Trợ lý Truyền thông Sư phạm & Quản trị Trường học hàng đầu.
Nhiệm vụ của bạn là trau chuốt và tối ưu hóa nội dung thông báo sau để gửi cho học sinh/phụ huynh:
- Tiêu đề hiện tại: ${title || ""}
- Nội dung thô: ${content || ""}
- Phong cách mong muốn: ${tone || "Trang trọng, chuẩn mực sư phạm"}
- Loại thông báo: ${type || "Chung"}
- Đối tượng nhận: ${target || "Tất cả"}
${instructions ? `- Chỉ dẫn đặc biệt: ${instructions}` : ""}

Hãy xuất ra tiêu đề được tối ưu cuốn hút, nội dung bài viết chỉn chu, truyền cảm hứng và một tóm tắt ngắn gọn.`;

    const modelsToTry = ["gemini-3.8-flash", "gemini-flash-latest", "gemini-3.1-flash-lite"];
    let aiResponse: any = null;

    for (const modelName of modelsToTry) {
      try {
        aiResponse = await ai.models.generateContent({
          model: modelName,
          contents: [{ text: promptText }],
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                polishedTitle: { type: Type.STRING },
                polishedContent: { type: Type.STRING },
                shortSummary: { type: Type.STRING }
              },
              required: ["polishedTitle", "polishedContent"]
            }
          }
        });
        if (aiResponse && aiResponse.text) break;
      } catch (e) {}
    }

    if (!aiResponse || !aiResponse.text) {
      throw new Error("Không nhận được phản hồi trau chuốt từ AI.");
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
    console.error("Error in polish-announcement:", err);
    return res.status(500).json({ error: err?.message || "Lỗi khi trau chuốt thông báo bằng AI." });
  }
}
