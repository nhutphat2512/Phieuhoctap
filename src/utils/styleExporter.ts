// 🎨 BỘ KHỬ MÀU CSS4 (oklch/oklab/lab/lch/color(...)) -> RGB
// html2canvas KHÔNG hỗ trợ parse các hàm màu CSS hiện đại.
import html2canvas from "html2canvas";
import { getCleanedStyles } from "./html2canvasStyles";

const MODERN_COLOR_FN_REGEX = /(oklch|oklab|lch|lab|color)\([^)]*\)/gi;

let _conversionCtx: CanvasRenderingContext2D | null = null;
const getConversionCtx = (): CanvasRenderingContext2D | null => {
  if (_conversionCtx) return _conversionCtx;
  try {
    const c = document.createElement("canvas");
    c.width = 1;
    c.height = 1;
    _conversionCtx = c.getContext("2d");
  } catch {
    // ignore
  }
  return _conversionCtx;
};

// Convert 1 đoạn màu (ví dụ "oklch(0.6 0.1 250)" hoặc "oklab(0.7 -0.1 0.1)") -> rgb tương đương
export const toRgbColor = (raw: string): string => {
  const ctx = getConversionCtx();
  if (ctx) {
    try {
      ctx.fillStyle = "#000000";
      ctx.fillStyle = raw;
      if (
        ctx.fillStyle &&
        ctx.fillStyle !== "#000000" &&
        !/(oklch|oklab|lch|lab|color)\(/i.test(ctx.fillStyle)
      ) {
        return ctx.fillStyle; // Trả về #rrggbb hoặc rgba(...)
      }
    } catch {
      // bỏ qua
    }
  }

  // Fallback regex parsing nếu Canvas Context không parse được
  try {
    const match = raw.match(/(?:oklch|oklab|lch|lab|color)\(([^)]+)\)/i);
    if (match) {
      const parts = match[1].trim().split(/[\s/]+/);
      const val = parseFloat(parts[0]);
      const alpha = parts.length > 3 ? parseFloat(parts[3]) : 1;
      if (!isNaN(val)) {
        const brightness = Math.min(255, Math.max(0, Math.round(val * 255)));
        return alpha < 1
          ? `rgba(${brightness}, ${brightness}, ${brightness}, ${alpha})`
          : `rgb(${brightness}, ${brightness}, ${brightness})`;
      }
    }
  } catch {
    // bỏ qua
  }

  return "#4f46e5"; // Fallback indigo safe
};

// Tìm & convert TẤT CẢ hàm màu CSS4 nằm trong 1 chuỗi style
export const sanitizeColorString = (value: string): string => {
  if (!value || value === "none" || value === "transparent") return value;
  if (!/(oklch|oklab|lch|lab|color)\(/i.test(value)) return value;
  return value.replace(MODERN_COLOR_FN_REGEX, (match) => toRgbColor(match));
};

/**
 * An toàn xuất HTML Element thành Canvas mà KHÔNG bị lỗi oklch/oklab trong html2canvas
 * và KHÔNG bị cắt xén (crop) hình ảnh/PDF.
 */
export async function exportNodeToCanvas(
  rootEl: HTMLElement,
  customWidth: string = "560px"
): Promise<HTMLCanvasElement> {
  // 1. Tạo container tạm thời cố định ở gốc (0, 0) nhưng giấu dưới z-index thấp & opacity
  // Giúp html2canvas đo chính xác vị trí x:0, y:0, width, height mà không bị trôi offscreen (-9999px)
  const hiddenContainer = document.createElement("div");
  hiddenContainer.style.position = "fixed";
  hiddenContainer.style.top = "0px";
  hiddenContainer.style.left = "0px";
  hiddenContainer.style.width = customWidth;
  hiddenContainer.style.zIndex = "-9999";
  hiddenContainer.style.opacity = "0.99"; // opacity gần 1 để browser paint đầy đủ layout
  hiddenContainer.style.pointerEvents = "none";
  hiddenContainer.style.overflow = "visible";
  document.body.appendChild(hiddenContainer);

  // 2. Clone node cần chụp
  const clonedNode = rootEl.cloneNode(true) as HTMLDivElement;
  clonedNode.style.transform = "none";
  clonedNode.style.transformOrigin = "initial";
  clonedNode.style.margin = "0";
  clonedNode.style.width = customWidth;
  clonedNode.style.height = "auto";
  clonedNode.style.display = "block";
  clonedNode.style.backgroundColor = "#ffffff";
  clonedNode.style.boxSizing = "border-box";
  hiddenContainer.appendChild(clonedNode);

  // 3. Chuẩn hóa kích thước SVG icons để Lucide icons giữ đúng kích thước
  clonedNode.querySelectorAll("svg").forEach((svg) => {
    const w = svg.getAttribute("width") || svg.clientWidth;
    if (!w || w === 0) {
      if (svg.classList.contains("w-4") || svg.classList.contains("h-4")) {
        svg.setAttribute("width", "16");
        svg.setAttribute("height", "16");
      } else if (svg.classList.contains("w-3.5") || svg.classList.contains("h-3.5")) {
        svg.setAttribute("width", "14");
        svg.setAttribute("height", "14");
      } else if (svg.classList.contains("w-5") || svg.classList.contains("h-5")) {
        svg.setAttribute("width", "20");
        svg.setAttribute("height", "20");
      } else {
        svg.setAttribute("width", "24");
        svg.setAttribute("height", "24");
      }
    }
    svg.style.display = "inline-block";
    svg.style.verticalAlign = "middle";
  });

  // Chờ browser repaint clone node
  await new Promise((r) => setTimeout(r, 150));

  // Lấy kích thước thực tế sau khi layout
  const targetWidth = clonedNode.offsetWidth || parseInt(customWidth) || 560;
  const targetHeight = clonedNode.offsetHeight || clonedNode.scrollHeight || 800;

  // Lấy toàn bộ CSS của ứng dụng đã được lọc sạch các hàm màu oklch/oklab
  const cleanedStylesText = await getCleanedStyles();

  try {
    const canvas = await html2canvas(clonedNode, {
      scale: 3,
      useCORS: true,
      allowTaint: false,
      backgroundColor: "#ffffff",
      logging: false,
      width: targetWidth,
      height: targetHeight,
      windowWidth: Math.max(1200, targetWidth + 200),
      windowHeight: Math.max(1200, targetHeight + 200),
      scrollX: 0,
      scrollY: 0,
      x: 0,
      y: 0,
      onclone: (clonedDoc) => {
        // Gỡ bỏ toàn bộ stylesheet gốc chứa oklch/oklab
        const links = Array.from(clonedDoc.querySelectorAll("link[rel='stylesheet']"));
        links.forEach((l) => l.remove());
        const styles = Array.from(clonedDoc.querySelectorAll("style"));
        styles.forEach((s) => s.remove());

        // Bơm stylesheet đã qua lọc oklch/oklab vào head
        const safeStyle = clonedDoc.createElement("style");
        safeStyle.innerHTML = cleanedStylesText;
        clonedDoc.head.appendChild(safeStyle);

        // Sanitize inline style chứa oklch/oklab nếu còn
        const allElements = Array.from(clonedDoc.querySelectorAll("*")) as HTMLElement[];
        allElements.forEach((el) => {
          if (el.style && el.style.cssText && /(oklch|oklab|lch|lab|color)\(/i.test(el.style.cssText)) {
            el.style.cssText = sanitizeColorString(el.style.cssText);
          }
          const classNameStr = typeof el.className === "string" ? el.className : (el.className && typeof (el.className as any).baseVal === "string" ? (el.className as any).baseVal : "");
          if (classNameStr && classNameStr.includes("text-transparent")) {
            el.style.webkitTextFillColor = "initial";
            el.style.color = "#4f46e5";
          }
        });
      },
    });

    return canvas;
  } finally {
    if (hiddenContainer.parentNode) {
      document.body.removeChild(hiddenContainer);
    }
  }
}


