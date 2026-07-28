import { toCanvas, toPng } from "html-to-image";

/**
 * An toàn xuất HTML Element thành Canvas bằng thư viện html-to-image hiện đại nhất.
 * Sử dụng native browser foreignObject rendering giúp giữ nguyên 100% màu sắc (oklch, oklab),
 * font chữ, biểu tượng SVG, layout flex/grid và không bao giờ bị cắt xén hay lỗi parse CSS.
 */
export async function exportNodeToCanvas(
  rootEl: HTMLElement,
  customWidth?: string
): Promise<HTMLCanvasElement> {
  // Chờ tất cả font chữ hệ thống / web font load xong hoàn toàn
  try {
    if (document.fonts) {
      await document.fonts.ready;
    }
  } catch {
    // ignore
  }

  // Nếu customWidth có truyền vào (ví dụ '480px'), lấy số pixel chuẩn
  const widthPx = customWidth ? parseInt(customWidth, 10) : (rootEl.offsetWidth || 480);

  // Lưu lại inline styles ban đầu của element
  const origWidth = rootEl.style.width;
  const origMaxWidth = rootEl.style.maxWidth;

  // Áp dụng tạm width chuẩn để browser tính đúng scrollHeight toàn bộ nội dung phiếu
  rootEl.style.width = `${widthPx}px`;
  rootEl.style.maxWidth = `${widthPx}px`;

  // Lấy chiều cao thực tế chính xác (không bị xén bớt phần dưới)
  const contentWidth = widthPx;
  const contentHeight = Math.max(rootEl.scrollHeight, rootEl.offsetHeight);

  try {
    const canvas = await toCanvas(rootEl, {
      pixelRatio: 2.5, // Độ phân giải rất nét
      backgroundColor: "#ffffff",
      cacheBust: true,
      width: contentWidth,
      height: contentHeight,
      style: {
        width: `${widthPx}px`,
        maxWidth: `${widthPx}px`,
        margin: "0",
        transform: "none",
        boxSizing: "border-box",
      },
      filter: (node) => {
        // Loại bỏ các nút hoặc phần tử có class 'no-print' nếu có
        if (node instanceof HTMLElement && node.classList?.contains("no-print")) {
          return false;
        }
        return true;
      },
    });

    return canvas;
  } catch (err) {
    console.warn("Lần xuất thứ nhất gặp sự cố, thử lại với phương án fallback...", err);
    // Thử lại lần thứ hai
    const fallbackCanvas = await toCanvas(rootEl, {
      pixelRatio: 2,
      backgroundColor: "#ffffff",
      width: contentWidth,
      height: contentHeight,
      style: {
        width: `${widthPx}px`,
        maxWidth: `${widthPx}px`,
        margin: "0",
        transform: "none",
      },
    });
    return fallbackCanvas;
  } finally {
    // Khôi phục lại inline style ban đầu của element
    rootEl.style.width = origWidth;
    rootEl.style.maxWidth = origMaxWidth;
  }
}

/**
 * Xuất trực tiếp sang PNG Data URL chất lượng cao
 */
export async function exportNodeToPngUrl(
  rootEl: HTMLElement
): Promise<string> {
  try {
    if (document.fonts) {
      await document.fonts.ready;
    }
  } catch {
    // ignore
  }

  return await toPng(rootEl, {
    pixelRatio: 3,
    backgroundColor: "#ffffff",
    cacheBust: true,
  });
}
