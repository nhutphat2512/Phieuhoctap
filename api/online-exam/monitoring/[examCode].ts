import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getExamSession } from "../../_store.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  try {
    const { examCode } = req.query;
    const codeStr = Array.isArray(examCode) ? examCode[0] : examCode;

    if (!codeStr) {
      return res.status(400).json({ error: "Mã phòng thi không hợp lệ." });
    }

    const session = await getExamSession(codeStr);
    if (!session) {
      return res.status(404).json({ error: `Không tìm thấy phòng thi với mã: ${codeStr}` });
    }

    return res.status(200).json({
      status: "ok",
      examCode: session.examCode,
      title: session.title,
      totalSubmissions: session.submissions ? session.submissions.length : 0,
      submissions: session.submissions || []
    });
  } catch (err: any) {
    console.error("Error fetching monitoring data:", err);
    return res.status(500).json({ error: err?.message || "Lỗi máy chủ khi lấy dữ liệu giám sát." });
  }
}
