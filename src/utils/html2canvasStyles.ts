let cachedCleanedStyle: string | null = null;

export async function getCleanedStyles(): Promise<string> {
  if (cachedCleanedStyle) return cachedCleanedStyle;

  let combinedStyles = "";

  // 1. Grab all text from <style> blocks
  try {
    const styleElements = Array.from(document.querySelectorAll("style"));
    for (const styleEl of styleElements) {
      combinedStyles += "\n" + styleEl.innerHTML;
    }
  } catch (e) {
    console.error("Error reading style tags:", e);
  }

  // 2. Grab CSS rules from document.styleSheets
  try {
    const sheets = Array.from(document.styleSheets);
    for (const sheet of sheets) {
      try {
        const rules = Array.from(sheet.cssRules || sheet.rules);
        for (const rule of rules) {
          combinedStyles += "\n" + rule.cssText;
        }
      } catch (e) {
        // Fallback to fetching same-origin links if blocked by CORS inside cssRules
        const href = sheet.href;
        if (href && (href.startsWith("/") || href.includes(window.location.hostname))) {
          try {
            const res = await fetch(href);
            if (res.ok) {
              const text = await res.text();
              combinedStyles += "\n" + text;
            }
          } catch (fetchErr) {
            console.warn("Could not fetch stylesheet href:", href, fetchErr);
          }
        }
      }
    }
  } catch (e) {
    console.error("Error iterating document.styleSheets:", e);
  }

  // 3. Clean all 'oklch(...)', 'oklab(...)', 'lab(...)', 'lch(...)', 'color(...)' references with a fallback rgb/rgba format
  if (combinedStyles) {
    combinedStyles = combinedStyles.replace(/(oklch|oklab|lch|lab|color)\([^)]+\)/gi, (match) => {
      try {
        const inner = match.replace(/^(oklch|oklab|lch|lab|color)\(/i, "").slice(0, -1).trim();
        const parts = inner.split(/[\s/]+/);
        const lightness = parseFloat(parts[0]);
        const alpha = parts.length > 3 ? parts[3] : "1";

        if (!isNaN(lightness)) {
          // Convert lightness (0 to 1) linearly to an RGB value (0 to 255)
          const brightness = Math.round(lightness * 255);
          return `rgba(${brightness}, ${brightness}, ${brightness}, ${alpha})`;
        }
      } catch (err) {
        // Ignore map errors and fallback
      }
      return "rgb(255, 255, 255)"; // fallback white
    });
  }

  // Add standard reset parameters for clean downloads
  combinedStyles += `
    * {
      text-shadow: none !important;
      box-shadow: none !important;
    }
    :root {
      background-color: #ffffff !important;
      color: #000000 !important;
    }
  `;

  cachedCleanedStyle = combinedStyles;
  return combinedStyles;
}

export const onCloneForOklch = (clonedDoc: Document, cleanedStylesText: string) => {
  // Remove all original stylesheet <link> tags and <style> blocks to block html2canvas stylesheet parser from breaking on original CSS rules
  const links = Array.from(clonedDoc.querySelectorAll('link[rel="stylesheet"]'));
  links.forEach((l) => l.remove());

  const styles = Array.from(clonedDoc.querySelectorAll("style"));
  styles.forEach((s) => s.remove());

  // Inject our pre-compiled fallback safe clean stylesheet block
  const safeStyle = clonedDoc.createElement("style");
  safeStyle.innerHTML = cleanedStylesText;
  clonedDoc.head.appendChild(safeStyle);

  // Set the canvas containing document background and color parameters 
  const card = clonedDoc.querySelector(".print-target") || clonedDoc.querySelector('[id^="certificate-card"]') || clonedDoc.body;
  if (card) {
    (card as HTMLElement).style.backgroundColor = "#ffffff";
    (card as HTMLElement).style.color = "#000000";
  }
};

export function sanitizeCloneForHtml2Canvas(clone: HTMLElement) {
  // Reset all letter-spacing and text-shadow dynamically to bypass Safari/Chrome mobile character overlap bugs
  const elements = clone.getElementsByTagName("*");
  for (let i = 0; i < elements.length; i++) {
    const el = elements[i] as HTMLElement;
    el.style.letterSpacing = "normal";
    el.style.wordSpacing = "normal";
    el.style.textShadow = "none";
    
    // Convert text-transparent bg-clip-text fonts to solid colors for optimal visibility & rendering stability inside html2canvas
    if (el.className && el.className.includes("text-transparent")) {
      el.style.webkitTextFillColor = "initial";
      el.style.color = "#4f46e5"; // Indigo standard
    }
  }
}

