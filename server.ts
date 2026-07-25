import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { PayOS } from "@payos/node";
import crypto from "crypto";
import { GoogleGenAI, Type } from "@google/genai";
import mammoth from "mammoth";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON and urlencoded body parsers with limits for document uploads
  app.use(express.json({ limit: "20mb" }));
  app.use(express.urlencoded({ extended: true, limit: "20mb" }));

  // API Route: Unified /api/create-payment used by useStore()
  app.post("/api/create-payment", async (req, res) => {
    const { orderPayload, orderCode, payosClientId, payosApiKey, payosChecksumKey, emailPayload } = req.body;

    const clientId = payosClientId || '1fa23c2b-5636-45ef-a2d6-f864b528ccfa';
    const apiKey = payosApiKey || 'e6551c84-5dcf-40ab-b8c4-98f8ddcc7a87';
    const checksumKey = payosChecksumKey || 'e37b9738a0aa61c14a984f272e87174c738f034f80acf990b691d62477977016';

    try {
      // 🚀 Luồng 1: TẠO ĐƠN THANH TOÁN
      if (orderPayload) {
        if (orderPayload.description) {
          orderPayload.description = orderPayload.description
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd').replace(/Đ/g, 'D')
            .replace(/[^a-zA-Z0-9 ]/g, '')
            .slice(0, 25);
        }

        const sortedKeys = Object.keys(orderPayload).sort();
        const signString = sortedKeys.map(key => `${key}=${orderPayload[key]}`).join('&');
        const signature = crypto.createHmac('sha256', checksumKey).update(signString).digest('hex');

        const finalPayload = { ...orderPayload, signature };

        const response = await fetch('https://api-merchant.payos.vn/v2/payment-requests', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-client-id': clientId,
            'x-api-key': apiKey
          },
          body: JSON.stringify(finalPayload)
        });
        const data = await response.json();
        return res.status(response.status).json(data);
      }

      // 🚀 Luồng 2: KIỂM TRA TRẠNG THÁI TRẢ VỀ ĐỂ UP VIP + BẮN MAIL BẢO MẬT TỪ SERVER
      if (orderCode) {
        const response = await fetch(`https://api-merchant.payos.vn/v2/payment-requests/${orderCode}`, {
          method: 'GET',
          headers: {
            'x-client-id': clientId,
            'x-api-key': apiKey
          }
        });
        const data = await response.json();

        // NẾU TRẠNG THÁI LÀ PAID -> KÍCH HOẠT BẮN MAIL QUA REST API TỪ SERVER
        if (data && data.data && data.data.status === 'PAID' && emailPayload) {
          try {
            await fetch('https://api.emailjs.com/api/v1.0/email/send', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                service_id: 'service_5mu2gfm',       // Đã khớp chuẩn Service ID
                template_id: 'template_ed7lam3',     // Giữ nguyên mã template theo code cũ
                user_id: 'O8Ky1P7kGCTgJqN1X',         // Mã Public Key
                accessToken: 'AwrxqFTHC7gv5ntpZ4L56', // Mã Private Key bí mật
                template_params: {
                  user_name: emailPayload.customerName,
                  to_name: emailPayload.customerName,
                  username: emailPayload.customerName,
                  recipient_name: emailPayload.customerName,
                  to_email: emailPayload.customerEmail,
                  email: emailPayload.customerEmail,
                  user_email: emailPayload.customerEmail,
                  message: `Tài khoản của bạn đã được kích hoạt thành công tính năng Premium VIP!`,
                  expiry_date: new Date(emailPayload.expiresAtStr).toLocaleDateString('vi-VN')
                }
              })
            });
            console.log("Backend triggered EmailJS securely.");
          } catch (mailErr) {
            console.error("Lỗi gửi mail từ server nền:", mailErr);
          }
        }

        return res.status(response.status).json(data);
      }

      return res.status(400).json({ error: 'Tham số không hợp lệ' });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  });

  // API Route: Create PayOS payment link (legacy, redundant fallback)
  app.post("/api/create-payment-link", async (req, res) => {
    try {
      const {
        orderCode,
        amount,
        description,
        cancelUrl,
        returnUrl,
        payosClientId,
        payosApiKey,
        payosChecksumKey
      } = req.body;

      if (!payosClientId || !payosApiKey || !payosChecksumKey) {
        return res.status(400).json({ error: "Missing PayOS credentials in request payload" });
      }

      const payOS = new PayOS({
        clientId: payosClientId,
        apiKey: payosApiKey,
        checksumKey: payosChecksumKey
      });

      const paymentLinkRes = await payOS.paymentRequests.create({
        orderCode: Number(orderCode),
        amount: Number(amount),
        description: description,
        cancelUrl: cancelUrl,
        returnUrl: returnUrl
      });

      res.json({ status: "ok", data: paymentLinkRes });
    } catch (error: any) {
      console.error("Error creating payment link on proxy:", error);
      res.status(500).json({ error: error.message || "Failed to create payment request" });
    }
  });

  // API Route: Check PayOS payment status
  app.post("/api/check-payment-status", async (req, res) => {
    try {
      const {
        orderCode,
        payosClientId,
        payosApiKey,
        payosChecksumKey
      } = req.body;

      if (!payosClientId || !payosApiKey || !payosChecksumKey) {
        return res.status(400).json({ error: "Missing PayOS credentials in request payload" });
      }

      const payOS = new PayOS({
        clientId: payosClientId,
        apiKey: payosApiKey,
        checksumKey: payosChecksumKey
      });
      const paymentInfo = await payOS.paymentRequests.get(Number(orderCode));

      res.json({ status: "ok", data: paymentInfo });
    } catch (error: any) {
      console.error("Error checking payment status on proxy:", error);
      res.status(500).json({ error: error.message || "Failed to fetch payment status" });
    }
  });

  // API Route: Parse student list from documents (PDF, Word, TXT, CSV) using Gemini AI
  app.post("/api/parse-student-list", async (req, res) => {
    const { fileBase64, mimeType, fileName, rawText } = req.body;

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({
          error: "Chức năng phân tích tài liệu bằng AI yêu cầu cấu hình GEMINI_API_KEY trong mục Cài đặt hệ thống (Secrets)."
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      let contents: any[] = [];

      // If it is a Word document, extract raw text first using mammoth
      if (fileBase64 && mimeType && mimeType.includes("officedocument.wordprocessingml")) {
        try {
          const buffer = Buffer.from(fileBase64, "base64");
          const extractionResult = await mammoth.extractRawText({ buffer });
          const extractedText = extractionResult.value;
          
          if (!extractedText.trim()) {
            return res.status(400).json({ error: "Không tìm thấy nội dung văn bản nào trong tệp Word này." });
          }

          contents.push({
            text: `Bạn là trợ lý giáo vụ đắc lực. Hãy phân tích nội dung văn bản được trích xuất từ tệp Microsoft Word dưới đây để tìm danh sách lớp và danh sách học sinh. 
Trích xuất toàn bộ tên học sinh (chuẩn hóa viết hoa chuẩn tiếng Việt), số điện thoại phụ huynh liên hệ (nếu có, chỉ lấy các chữ số), và tên lớp học (nếu có, ví dụ "Lớp 9A").

Nội dung tệp Word:
---
${extractedText}
---`
          });
        } catch (docxErr: any) {
          console.error("Lỗi khi đọc tệp Word bằng mammoth:", docxErr);
          return res.status(500).json({ error: `Lỗi xử lý tệp Word: ${docxErr.message || docxErr}` });
        }
      } 
      // If it is a PDF file, send it directly to Gemini as inlineData since Gemini natively parses PDF documents
      else if (fileBase64 && mimeType && mimeType === "application/pdf") {
        contents.push({
          inlineData: {
            mimeType: "application/pdf",
            data: fileBase64
          }
        });
        contents.push({
          text: "Bạn là một trợ lý giáo vụ thông thái. Hãy đọc tài liệu PDF đính kèm (là danh sách lớp, danh sách học sinh) và trích xuất danh sách học sinh. Hãy tìm kiếm toàn bộ tên học sinh có trong tài liệu, số điện thoại phụ huynh liên lạc (nếu có, chỉ lấy số liên tiếp), và tên lớp học chính nếu được đề cập đến."
        });
      } 
      // Fallback for TXT, CSV, or raw input
      else if (rawText) {
        contents.push({
          text: `Bạn là trợ lý giáo vụ thông thái. Hãy phân tích đoạn văn bản chứa danh sách học sinh dưới đây và trích xuất danh sách học sinh. 
Chuẩn hóa viết hoa chuẩn tiếng Việt tên học sinh, trích xuất số điện thoại phụ huynh liên hệ nếu có (chỉ lấy số liên tiếp), và xác định tên lớp học chính nếu đề cập đến.

Nội dung văn bản cần phân tích:
---
${rawText}
---`
        });
      } else {
        return res.status(400).json({ error: "Tham số đầu vào không đầy đủ hoặc định dạng tệp không được hỗ trợ. Vui lòng tải lên tệp PDF, Word (docx), TXT, hoặc CSV." });
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: contents,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              className: {
                type: Type.STRING,
                description: "Tên lớp học được tìm thấy trong tài liệu (ví dụ: 'Toán 9A', 'Lớp Lý 12'). Nếu không tìm thấy hoặc có nhiều lớp khác nhau, hãy để trống hoặc xác định lớp chính."
              },
              students: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: {
                      type: Type.STRING,
                      description: "Họ và tên đầy đủ của học sinh. Viết hoa chuẩn tiếng Việt (ví dụ: 'Nguyễn Văn An')."
                    },
                    phone: {
                      type: Type.STRING,
                      description: "Số điện thoại của phụ huynh học sinh này nếu được tìm thấy trong tài liệu. Chỉ lấy chuỗi số liền nhau (ví dụ: '0912345678'). Nếu không tìm thấy, để trống."
                    }
                  },
                  required: ["name"]
                }
              }
            },
            required: ["students"]
          }
        }
      });

      const parsedResult = JSON.parse(response.text || "{}");
      res.json({ status: "success", data: parsedResult });

    } catch (error: any) {
      console.error("Lỗi khi phân tích danh sách học sinh bằng Gemini:", error);
      res.status(500).json({ error: error.message || "Không thể phân tích tài liệu học tập." });
    }
  });

  // API Route: AI Quét - Soạn & Trích xuất Đề Thi Siêu Tốc (OCR & Exam Parser)
  app.post("/api/parse-exam", async (req, res) => {
    const { fileBase64, mimeType, fileName, rawText, promptCustom } = req.body;

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({
          error: "Chức năng AI Soạn & Quét Đề Thi yêu cầu cấu hình GEMINI_API_KEY trong mục Cài đặt hệ thống (Secrets)."
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      let contents: any[] = [];

      // Image Upload (Camera snapshot or Image upload OCR)
      if (fileBase64 && mimeType && mimeType.startsWith("image/")) {
        contents.push({
          inlineData: {
            mimeType: mimeType,
            data: fileBase64
          }
        });
        contents.push({
          text: `Bạn là Chuyên gia Khảo thí và Trợ lý AI Soạn Đề Thi thông minh. Hãy đọc hình ảnh đề thi/tài liệu này và trích xuất toàn bộ câu hỏi trắc nghiệm hoặc tự luận thành định dạng trắc nghiệm 4 lựa chọn (A, B, C, D). 
          Nếu là bài tự luận hoặc hình ảnh chụp bài tập, hãy chuyển đổi câu hỏi đó thành trắc nghiệm chuẩn kèm đáp án đúng và lời giải chi tiết giải thích rõ ràng.
          Yêu cầu bổ sung: ${promptCustom || "Trích xuất đầy đủ, chính xác toàn bộ câu hỏi trong ảnh."}`
        });
      }
      // PDF File
      else if (fileBase64 && mimeType && mimeType === "application/pdf") {
        contents.push({
          inlineData: {
            mimeType: "application/pdf",
            data: fileBase64
          }
        });
        contents.push({
          text: `Bạn là Chuyên gia Khảo thí và Trợ lý AI Soạn Đề Thi thông minh. Hãy đọc tệp PDF đề thi đính kèm và trích xuất toàn bộ các câu hỏi.
          Xác định tiêu đề đề thi, môn học, lớp, thời gian làm bài, danh sách các câu hỏi trắc nghiệm kèm 4 lựa chọn A, B, C, D, đáp án đúng (chỉ số 0=A, 1=B, 2=C, 3=D), mức độ (Easy/Medium/Hard) và Lời giải chi tiết giải thích vì sao đáp án đó đúng.
          Yêu cầu bổ sung: ${promptCustom || "Giữ nguyên tính chính xác của đề thi."}`
        });
      }
      // Word (.docx) File
      else if (fileBase64 && mimeType && mimeType.includes("officedocument.wordprocessingml")) {
        try {
          const buffer = Buffer.from(fileBase64, "base64");
          const extractionResult = await mammoth.extractRawText({ buffer });
          const extractedText = extractionResult.value;

          if (!extractedText.trim()) {
            return res.status(400).json({ error: "Không tìm thấy nội dung văn bản nào trong tệp Word này." });
          }

          contents.push({
            text: `Bạn là Chuyên gia Khảo thí AI Soạn Đề Thi. Hãy phân tích văn bản đề thi trích xuất từ tệp Word dưới đây:
---
${extractedText}
---
Hãy phân tích thành cấu trúc đề thi gồm tiêu đề, môn học, lớp, thời gian, danh sách câu hỏi trắc nghiệm (với 4 đáp án A, B, C, D), chỉ số đáp án đúng (0 cho A, 1 cho B, 2 cho C, 3 cho D), mức độ khó và lời giải chi tiết.`
          });
        } catch (docxErr: any) {
          return res.status(500).json({ error: `Lỗi đọc tệp Word: ${docxErr.message || docxErr}` });
        }
      }
      // Raw text input or Prompt
      else if (rawText) {
        contents.push({
          text: `Bạn là Chuyên gia Khảo thí AI Soạn Đề Thi. Hãy đọc đoạn văn bản/đề thi thô dưới đây và chuẩn hóa thành danh sách câu hỏi trắc nghiệm hoàn chỉnh:
---
${rawText}
---
Xác định tiêu đề đề thi, môn học, lớp, thời gian làm bài, danh sách câu hỏi kèm 4 lựa chọn A, B, C, D, đáp án đúng (index 0, 1, 2, 3) và Lời giải chi tiết.`
        });
      } else {
        return res.status(400).json({ error: "Vui lòng tải lên ảnh chụp đề thi, tệp PDF, tệp Word hoặc dán văn bản đề thi." });
      }

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: contents,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: "Tiêu đề đề thi (Ví dụ: Đề Kiểm Tra 1 Tiết Môn Toán Lớp 9)" },
              subject: { type: Type.STRING, description: "Tên môn học (Toán, Vật Lý, Hóa Học, Tiếng Anh, Lịch Sử...)" },
              grade: { type: Type.STRING, description: "Khối lớp (Ví dụ: Lớp 9, Lớp 12...)" },
              durationMinutes: { type: Type.NUMBER, description: "Thời gian làm bài tính bằng phút (Ví dụ: 45, 60, 90)" },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING, description: "ID định danh câu hỏi, ví dụ: q1, q2..." },
                    question: { type: Type.STRING, description: "Nội dung câu hỏi đầy đủ" },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: "Mảng 4 phương án trả lời lần lượt tương ứng [A, B, C, D]"
                    },
                    correctAnswer: { type: Type.NUMBER, description: "Chỉ số đáp án đúng: 0 tương ứng A, 1 tương ứng B, 2 tương ứng C, 3 tương ứng D" },
                    explanation: { type: Type.STRING, description: "Lời giải chi tiết từng bước giải thích tại sao chọn đáp án đó" },
                    difficulty: { type: Type.STRING, description: "Mức độ: Easy (Nhận biết), Medium (Thông hiểu), Hard (Vận dụng cao)" }
                  },
                  required: ["id", "question", "options", "correctAnswer", "explanation"]
                }
              }
            },
            required: ["title", "subject", "questions"]
          }
        }
      });

      const parsedResult = JSON.parse(response.text || "{}");
      res.json({ status: "success", data: parsedResult });

    } catch (error: any) {
      console.error("Lỗi khi quét & phân tích đề thi bằng Gemini AI:", error);
      res.status(500).json({ error: error.message || "Không thể phân tích đề thi bằng AI." });
    }
  });

  // API Route: AI Tự Động Sinh Câu Hỏi Thi Theo Yêu Cầu (Instant AI Question Generator)
  app.post("/api/generate-questions", async (req, res) => {
    const { topic, subject, grade, count, difficulty, customInstruction } = req.body;

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({
          error: "Chức năng AI Sinh Đề Thi yêu cầu cấu hình GEMINI_API_KEY trong mục Cài đặt hệ thống (Secrets)."
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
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

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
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

      const parsedResult = JSON.parse(response.text || "{}");
      res.json({ status: "success", data: parsedResult });

    } catch (error: any) {
      console.error("Lỗi khi sinh câu hỏi thi bằng AI:", error);
      res.status(500).json({ error: error.message || "Không thể tự động tạo câu hỏi thi." });
    }
  });

  // Vite development middleware vs Static Production server
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
