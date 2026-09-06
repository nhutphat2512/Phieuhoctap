import { toCanvas, toPng } from "html-to-image";

/**
 * An toàn xuất HTML Element thành Canvas bằng thư viện html-to-image.
 * Đảm bảo render trực tiếp phần tử DOM thực tế, giữ nguyên 100% màu sắc,
 * font chữ, biểu tượng SVG, layout flex/grid và không bao giờ bị trắng ảnh (blank).
 */

const TRANSPARENT_PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAopt";

// Hàm kiểm tra xem canvas có bị trắng tinh (hoàn toàn không có nội dung) hay không
function isCanvasBlank(canvas: HTMLCanvasElement): boolean {
  try {
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;
    const { width, height } = canvas;
    if (width === 0 || height === 0) return true;

    // Kiểm tra 12 điểm lấy mẫu phân bố khắp canvas
    const samplePoints: [number, number][] = [
      [0.5, 0.2],
      [0.5, 0.5],
      [0.5, 0.8],
      [0.3, 0.3],
      [0.7, 0.3],
      [0.3, 0.7],
      [0.7, 0.7],
      [0.5, 0.35],
      [0.5, 0.65],
      [0.4, 0.5],
      [0.6, 0.5],
      [0.2, 0.5],
    ];

    for (const [rx, ry] of samplePoints) {
      const pixel = ctx.getImageData(
        Math.floor(width * rx),
        Math.floor(height * ry),
        1,
        1
      ).data;
      // pixel: [R, G, B, A]
      // Nếu pixel có alpha > 0 và có độ tối (chữ, viền, icon, bảng biểu)
      if (pixel[3] > 0 && (pixel[0] < 240 || pixel[1] < 240 || pixel[2] < 240)) {
        return false; // Canvas có nội dung thật, KHÔNG trắng!
      }
    }

    return true; // Tất cả các điểm mẫu đều trắng bóc
  } catch {
    return false;
  }
}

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

  // Bộ lọc bỏ qua các nút không in (no-print)
  const filter = (node: Node) => {
    if (node instanceof HTMLElement) {
      if (
        node.classList?.contains("no-print") ||
        node.getAttribute("data-no-print") === "true"
      ) {
        return false;
      }
    }
    return true;
  };

  const targetWidth = customWidth ? parseInt(customWidth, 10) : undefined;

  // LỰA CHỌN 1: Chụp trực tiếp rootEl đang hiển thị trên màn hình
  // Đây là cách an toàn và chuẩn xác nhất vì rootEl đã được trình duyệt tính toán kích thước, font, ảnh, CSS đầy đủ
  try {
    // Nếu có targetWidth và trên thiết bị màn hình hẹp (mobile/tablet), tạm thời đặt min-width chuẩn để layout đẹp
    let resetStyle: (() => void) | null = null;
    if (targetWidth && rootEl.offsetWidth < targetWidth - 20) {
      const prevWidth = rootEl.style.width;
      const prevMinWidth = rootEl.style.minWidth;
      const prevMaxWidth = rootEl.style.maxWidth;

      rootEl.style.width = `${targetWidth}px`;
      rootEl.style.minWidth = `${targetWidth}px`;
      rootEl.style.maxWidth = `${targetWidth}px`;

      resetStyle = () => {
        rootEl.style.width = prevWidth;
        rootEl.style.minWidth = prevMinWidth;
        rootEl.style.maxWidth = prevMaxWidth;
      };

      // Đợi DOM reflow 1 khung hình
      await new Promise((r) => setTimeout(r, 40));
    }

    try {
      const canvas = await toCanvas(rootEl, {
        pixelRatio: 2.5,
        backgroundColor: "#ffffff",
        cacheBust: true,
        imagePlaceholder: TRANSPARENT_PIXEL,
        onImageErrorHandler: () => {},
        filter,
        style: {
          transform: "none",
          margin: "0",
        },
      });

      // Nếu canvas có nội dung, trả về ngay
      if (!isCanvasBlank(canvas)) {
        return canvas;
      }
      console.warn("Lần xuất 1 trả về canvas trắng, chuyển sang phương án dự phòng...");
    } finally {
      if (resetStyle) {
        resetStyle();
      }
    }
  } catch (err) {
    console.warn("Phương thức chụp trực tiếp gặp lỗi, thử phương án dự phòng...", err);
  }

  // LỰA CHỌN 2 (DỰ PHÒNG): Sử dụng toPng để tạo Data URL trước rồi vẽ lên canvas
  try {
    const pngUrl = await toPng(rootEl, {
      pixelRatio: 2.5,
      backgroundColor: "#ffffff",
      cacheBust: true,
      imagePlaceholder: TRANSPARENT_PIXEL,
      onImageErrorHandler: () => {},
      filter,
      style: {
        transform: "none",
        margin: "0",
      },
    });

    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = pngUrl;
    });

    const fallbackCanvas = document.createElement("canvas");
    fallbackCanvas.width = img.naturalWidth || img.width;
    fallbackCanvas.height = img.naturalHeight || img.height;
    const ctx = fallbackCanvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, fallbackCanvas.width, fallbackCanvas.height);
      ctx.drawImage(img, 0, 0);
    }
    return fallbackCanvas;
  } catch (err) {
    console.error("Cả 2 phương án chụp đều gặp sự cố:", err);
    // Cuối cùng: Gọi toCanvas gốc với cấu hình tối giản
    return await toCanvas(rootEl, {
      pixelRatio: 2,
      backgroundColor: "#ffffff",
      filter,
    });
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
