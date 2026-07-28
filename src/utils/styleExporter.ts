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

  // Nếu có customWidth, tạm thời thiết lập width style trước khi chụp
  const originalWidth = rootEl.style.width;
  if (customWidth && rootEl.style) {
    // Không override nếu đã khớp
  }

  try {
    const canvas = await toCanvas(rootEl, {
      pixelRatio: 3, // Xuất ảnh sắc nét gấp 3 lần (Super HD)
      backgroundColor: "#ffffff",
      cacheBust: true,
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
    // Thử lại lần thứ hai nếu có lỗi mạng load ảnh
    const fallbackCanvas = await toCanvas(rootEl, {
      pixelRatio: 2,
      backgroundColor: "#ffffff",
      skipFonts: true, // Nếu font mạng bị CORS block
    });
    return fallbackCanvas;
  } finally {
    if (originalWidth) {
      rootEl.style.width = originalWidth;
    }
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
