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

  // 1. Đo kích thước hiển thị thực tế của card trên màn hình người dùng
  const rect = rootEl.getBoundingClientRect();
  const actualRenderedWidth = Math.ceil(rect.width || rootEl.offsetWidth || rootEl.clientWidth || 0);

  // Kích thước mong muốn khi xuất ảnh (nếu có customWidth)
  const targetWidth = customWidth ? parseInt(customWidth, 10) : 480;

  // Nếu trên màn hình điện thoại / tablet mà thẻ bị giới hạn nhỏ hơn (ví dụ 350px < 480px),
  // ta dùng chính actualRenderedWidth để canvas không bị dư thừa khoảng trắng lớn ở bên phải!
  const widthPx = actualRenderedWidth > 0 && actualRenderedWidth < targetWidth
    ? actualRenderedWidth
    : targetWidth;

  // Lưu lại inline styles ban đầu của element
  const origWidth = rootEl.style.width;
  const origMaxWidth = rootEl.style.maxWidth;
  const origMinWidth = rootEl.style.minWidth;

  // Áp dụng tạm style kích thước chuẩn cho element
  rootEl.style.width = `${widthPx}px`;
  rootEl.style.maxWidth = `${widthPx}px`;
  rootEl.style.minWidth = `${widthPx}px`;

  // Lấy chiều cao thực tế chính xác (không bị cắt xén bớt phần dưới)
  const contentWidth = widthPx;
  const contentHeight = Math.max(
    Math.ceil(rect.height || 0),
    rootEl.scrollHeight,
    rootEl.offsetHeight
  );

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
        minWidth: `${widthPx}px`,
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
        minWidth: `${widthPx}px`,
        margin: "0",
        transform: "none",
        boxSizing: "border-box",
      },
    });
    return fallbackCanvas;
  } finally {
    // Khôi phục lại inline style ban đầu của element
    rootEl.style.width = origWidth;
    rootEl.style.maxWidth = origMaxWidth;
    rootEl.style.minWidth = origMinWidth;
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
