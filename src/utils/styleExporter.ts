// 🎨 BỘ KHỬ MÀU CSS4 (oklch/oklab/lab/lch/color(...)) -> RGB
// html2canvas KHÔNG hỗ trợ parse các hàm màu CSS hiện đại.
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

// Convert 1 đoạn màu (ví dụ "oklch(0.6 0.1 250)") -> rgb tương đương
export const toRgbColor = (raw: string): string => {
  const ctx = getConversionCtx();
  if (!ctx) return raw;
  try {
    ctx.fillStyle = "#000000";
    ctx.fillStyle = raw;
    return ctx.fillStyle; // Luôn trả về #rrggbb hoặc rgba(...)
  } catch {
    return raw;
  }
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
