/**
 * apiClient.ts
 * Module điều hướng và gọi API backend thông minh, tự động chuyển đổi giữa:
 * 1. Endpoint tương đối cục bộ (/api/...) khi chạy trên dev hoặc server nội bộ.
 * 2. Tự động fallback sang Cloud Run Server Live khi chạy trên Vercel / Custom Domain (phieuhoctap.online)
 *    nếu Vercel trả về lỗi 404 NOT_FOUND hkg1::... hoặc Serverless Function không khả dụng.
 */

// URL máy chủ Cloud Run trực tiếp phục vụ các API AI và OCR nặng
export const PRIMARY_LIVE_API_BASE = "https://ais-dev-5yeg7m6ihmspblck23jucy-115992974384.asia-east1.run.app";
export const BACKUP_LIVE_API_BASE = "https://ais-pre-5yeg7m6ihmspblck23jucy-115992974384.asia-east1.run.app";

function isVercelNotFoundError(status: number, text: string): boolean {
  return (
    status === 404 ||
    status === 405 ||
    status === 413 ||
    status === 502 ||
    status === 504 ||
    text.includes("NOT_FOUND") ||
    text.includes("The page could not be found") ||
    text.includes("hkg1::") ||
    text.includes("404: NOT_FOUND") ||
    text.includes("FUNCTION_INVOCATION_FAILED") ||
    text.includes("<!DOCTYPE html>") ||
    text.includes("<html")
  );
}

export async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;

  // 1. Thử gọi đường dẫn tương đối trước (/api/...)
  try {
    const primaryRes = await fetch(cleanEndpoint, {
      ...options,
      credentials: "same-origin"
    });
    const contentType = primaryRes.headers.get("content-type") || "";

    // Nếu là JSON (kể cả mã 200, 400, 500) -> đây là phản hồi thật từ API backend, trả về ngay
    if (contentType.includes("application/json")) {
      return primaryRes;
    }

    // Nếu trả về HTML hoặc plain text (ví dụ Vercel 404 NOT_FOUND hkg1::... hoặc trang HTML fallback)
    const cloned = primaryRes.clone();
    const text = await cloned.text().catch(() => "");

    // Nếu là phản hồi hợp lệ không phải lỗi 404 Vercel
    if (!isVercelNotFoundError(primaryRes.status, text) && primaryRes.status !== 404) {
      return primaryRes;
    }

    console.warn(`Local endpoint returned ${primaryRes.status} (Vercel Not Found / HTML), attempting live fallback...`);
  } catch (err: any) {
    if (options.signal?.aborted || err?.name === "AbortError") {
      throw err;
    }
    console.warn("Relative API fetch encountered error, attempting live fallback:", err);
  }

  // 2. Thử kết nối live backend dự phòng nếu có
  const fallbackUrls = [
    `${PRIMARY_LIVE_API_BASE}${cleanEndpoint}`,
    `${BACKUP_LIVE_API_BASE}${cleanEndpoint}`
  ];

  for (const fallbackUrl of fallbackUrls) {
    try {
      const fallbackRes = await fetch(fallbackUrl, {
        ...options,
        cache: "no-store"
      });

      const fbContentType = fallbackRes.headers.get("content-type") || "";
      if (fbContentType.includes("application/json") || (fallbackRes.status < 400 && !fbContentType.includes("text/html"))) {
        return fallbackRes;
      }
    } catch {
      // bỏ qua lỗi live preview nếu không khả dụng từ domain bên ngoài
    }
  }

  // 3. Nếu vẫn không thể gọi được API
  throw new Error(
    `Máy chủ tạm thời bận hoặc dịch vụ (${cleanEndpoint}) đang cập nhật. Hệ thống đang tự động xử lý nội bộ.`
  );
}

/**
 * Gọi API trả về JSON trực tiếp kèm xử lý lỗi thân thiện
 */
export async function apiFetchJson<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const response = await apiFetch(endpoint, options);
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    const data = await response.json();
    if (!response.ok || data.error) {
      throw new Error(data.error || `Máy chủ phản hồi mã lỗi ${response.status}`);
    }
    return data;
  }

  const text = await response.text();
  if (response.status === 413 || text.includes("too large") || text.includes("PayloadTooLargeError")) {
    throw new Error("Dung lượng tệp tải lên quá lớn. Hệ thống khuyến nghị gửi tối đa 5 ảnh với dung lượng vừa phải.");
  }
  if (response.status === 504 || text.includes("Gateway Time-out")) {
    throw new Error("Máy chủ AI phản hồi quá thời gian chờ (Timeout). Vui lòng thử lại với ít trang ảnh hơn.");
  }
  if (isVercelNotFoundError(response.status, text)) {
    throw new Error("Không thể kết nối đến dịch vụ AI trên hệ thống. Vui lòng thử lại sau giây lát.");
  }

  throw new Error(text.length > 0 && text.length < 150 ? text : `Máy chủ phản hồi mã ${response.status}`);
}
