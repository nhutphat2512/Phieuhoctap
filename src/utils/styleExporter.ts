// 🎨 BỘ KHỬ MÀU CSS4 (oklch/oklab/lab/lch/color(...)) -> RGB
// html2canvas KHÔNG hỗ trợ parse các hàm màu CSS hiện đại.
import html2canvas from "html2canvas";

const MODERN_COLOR_FN_REGEX = /(oklch|oklab|lch|lab|color)\([^)]*\)/gi;

let _conversionCtx: CanvasRenderingContext2D | null = null;
const getConversionCtx = (): CanvasRenderingContext2D | null => {
  if (_conversionCtx) return _conversionCtx;
  const c = document.createElement("canvas");
  c.width = 1;
  c.height = 1;
  _conversionCtx = c.getContext("2d");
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

  // Fallback regex parsing nếu Canvas Context không parse được hàm màu hiện đại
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

  return "#4f46e5"; // Mặc định an toàn nếu không convert được
};

// Tìm & convert TẤT CẢ hàm màu CSS4 nằm trong 1 chuỗi style
export const sanitizeColorString = (value: string): string => {
  if (!value || value === "none" || value === "transparent") return value;
  if (!/(oklch|oklab|lch|lab|color)\(/i.test(value)) return value;
  return value.replace(MODERN_COLOR_FN_REGEX, (match) => toRgbColor(match));
};

// Đệ quy đi qua cây gốc <-> cây clone, ép inline style từ computed styles của cây gốc
export const applyComputedStylesRecursively = (originalEl: Element, clonedEl: Element, isRoot = false) => {
  const computed = window.getComputedStyle(originalEl);
  const htmlClonedEl = clonedEl as HTMLElement;

  const STYLES_TO_COPY = [
    "display", "flex-direction", "align-items", "justify-content", "flex-wrap", "flex-grow", "flex-shrink", "flex-basis", "gap", "row-gap", "column-gap",
    "width", "height", "min-width", "min-height", "max-width", "max-height", "box-sizing",
    "margin-top", "margin-right", "margin-bottom", "margin-left",
    "padding-top", "padding-right", "padding-bottom", "padding-left",
    "font-family", "font-size", "font-weight", "line-height", "text-align", "text-transform", "letter-spacing", "white-space", "word-break",
    "color", "background-color", "background-image", "background-size", "background-position", "background-repeat",
    "border-top-width", "border-top-style", "border-top-color",
    "border-right-width", "border-right-style", "border-right-color",
    "border-bottom-width", "border-bottom-style", "border-bottom-color",
    "border-left-width", "border-left-style", "border-left-color",
    "border-top-left-radius", "border-top-right-radius", "border-bottom-left-radius", "border-bottom-right-radius",
    "position", "top", "right", "bottom", "left", "z-index",
    "opacity", "box-shadow", "fill", "stroke", "vertical-align"
  ];

  STYLES_TO_COPY.forEach((prop) => {
    try {
      const val = computed.getPropertyValue(prop);
      if (val) {
        const cleaned = sanitizeColorString(val);
        htmlClonedEl.style.setProperty(prop, cleaned, "important");
      }
    } catch {
      // bỏ qua
    }
  });

  // 🌟 XỬ LÝ ĐẶC BIỆT CHO ICON (SVG): Định kích thước tuyệt đối chuẩn mực và căn lê theo chiều dọc
  if (clonedEl.tagName.toLowerCase() === "svg") {
    try {
      const w = computed.getPropertyValue("width");
      const h = computed.getPropertyValue("height");
      const parsedW = parseFloat(w);
      const parsedH = parseFloat(h);
      if (!isNaN(parsedW)) {
        clonedEl.setAttribute("width", parsedW.toString());
      }
      if (!isNaN(parsedH)) {
        clonedEl.setAttribute("height", parsedH.toString());
      }
      htmlClonedEl.style.setProperty("display", "inline-block", "important");
      htmlClonedEl.style.setProperty("vertical-align", "middle", "important");
      htmlClonedEl.style.setProperty("position", "relative", "important");
      htmlClonedEl.style.setProperty("top", "1.5px", "important");
    } catch {
      // bỏ qua
    }
  }

  if (isRoot) {
    htmlClonedEl.style.setProperty("transform", "none", "important");
    htmlClonedEl.style.setProperty("transform-origin", "initial", "important");
    htmlClonedEl.style.setProperty("margin", "0", "important");
    htmlClonedEl.style.setProperty("display", "block", "important");
  }

  const originalChildren = originalEl.children;
  const clonedChildren = clonedEl.children;
  for (let i = 0; i < originalChildren.length; i++) {
    if (clonedChildren[i]) {
      applyComputedStylesRecursively(originalChildren[i], clonedChildren[i], false);
    }
  }
};

/**
 * An toàn xuất HTML Element thành Canvas mà KHÔNG bị lỗi oklch trong html2canvas
 */
export async function exportNodeToCanvas(rootEl: HTMLElement, customWidth: string = "560px"): Promise<HTMLCanvasElement> {
  const hiddenContainer = document.createElement("div");
  hiddenContainer.style.position = "absolute";
  hiddenContainer.style.top = "-9999px";
  hiddenContainer.style.left = "-9999px";
  hiddenContainer.style.width = "1200px";
  document.body.appendChild(hiddenContainer);

  const clonedNode = rootEl.cloneNode(true) as HTMLDivElement;
  clonedNode.style.transform = "none";
  clonedNode.style.margin = "0";
  clonedNode.style.width = customWidth;
  clonedNode.style.display = "block";
  clonedNode.style.backgroundColor = "#ffffff";
  hiddenContainer.appendChild(clonedNode);

  // Ép computed inline styles chuẩn RGB cho tất cả element con
  applyComputedStylesRecursively(rootEl, clonedNode, true);

  await new Promise((r) => setTimeout(r, 150));

  try {
    const canvas = await html2canvas(clonedNode, {
      scale: 3,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
      onclone: (clonedDoc) => {
        // Loại bỏ toàn bộ thẻ <style> và <link rel="stylesheet"> khỏi tài liệu clone
        // Chặn đứng html2canvas tự động parse CSS chứa hàm màu oklch/oklab
        const styleEls = Array.from(clonedDoc.querySelectorAll("style, link[rel='stylesheet']"));
        styleEls.forEach((s) => s.remove());

        // Tiệt trùng tất cả hàm màu CSS4 còn sót lại trong thuộc tính inline style
        const allElements = Array.from(clonedDoc.querySelectorAll("*")) as HTMLElement[];
        allElements.forEach((el) => {
          if (el.style && el.style.cssText && /(oklch|oklab|lch|lab|color)\(/i.test(el.style.cssText)) {
            el.style.cssText = sanitizeColorString(el.style.cssText);
          }
        });

        // Bơm style reset thuần túy
        const safeStyle = clonedDoc.createElement("style");
        safeStyle.innerHTML = `
          * {
            box-sizing: border-box !important;
            text-shadow: none !important;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
          }
          body, html {
            background-color: #ffffff !important;
            color: #0f172a !important;
          }
        `;
        clonedDoc.head.appendChild(safeStyle);
      },
    });

    return canvas;
  } finally {
    if (hiddenContainer.parentNode) {
      document.body.removeChild(hiddenContainer);
    }
  }
}

