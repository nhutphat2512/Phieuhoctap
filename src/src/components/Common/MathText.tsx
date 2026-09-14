import React from "react";
import katex from "katex";
import DOMPurify from "dompurify";

interface MathTextProps {
  text: string;
  className?: string;
  inline?: boolean;
}

// Clean and normalize Vietnamese and Math strings
export function normalizeMathText(input: string): string {
  if (!input) return "";
  let s = input;

  // Replace common Unicode math symbols or broken sequences if any
  s = s.replace(/\\u00b2/gi, "²")
       .replace(/\\u00b3/gi, "³")
       .replace(/\\u221a/gi, "√")
       .replace(/\\u03c0/gi, "π")
       .replace(/\\u0394/gi, "Δ")
       .replace(/\\u2264/gi, "≤")
       .replace(/\\u2265/gi, "≥")
       .replace(/\\u2260/gi, "≠")
       .replace(/\\u00b1/gi, "±")
       .replace(/\\u2192/gi, "→")
       .replace(/\\u21d2/gi, "⇒");

  return s;
}

// Safe sanitizer helper for KaTeX HTML output
const sanitizeMathHtml = (html: string): string => {
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { mathMl: true, html: true },
    ALLOWED_TAGS: [
      'span', 'math', 'semantics', 'mrow', 'mi', 'mo', 'mn', 'msup', 'msub',
      'msubsup', 'mfrac', 'msqrt', 'mroot', 'mtable', 'mtr', 'mtd', 'annotation',
      'svg', 'path', 'line', 'polygon', 'text'
    ],
    ALLOWED_ATTR: [
      'class', 'style', 'aria-hidden', 'viewBox', 'width', 'height', 'fill',
      'd', 'xmlns', 'encoding', 'accent', 'columnalign', 'rowalign'
    ]
  });
};

/**
 * Component to safely and beautifully render both standard Vietnamese text
 * and Mathematical formulas (LaTeX $...$, $$...$$, fractions, powers, roots, etc.)
 */
export const MathText: React.FC<MathTextProps> = ({ text, className = "", inline = true }) => {
  if (!text) return null;

  const normalized = normalizeMathText(text);

  // Check if text contains LaTeX delimiters ($...$ or $$...$$ or \(...\) or \[...\])
  const hasLatex = /(\$\$[\s\S]+?\$\$|\$[^\$]+?\$|\\\[[\s\S]+?\\\]|\\\([^\)]+?\\\))/g.test(normalized);

  if (!hasLatex) {
    // If no explicit LaTeX delimiters, check if text has recognizable raw math formulas like \sqrt, \frac, ^2, etc.
    const hasRawLatexCmd = /\\(frac|sqrt|Delta|alpha|beta|theta|lambda|pi|sum|int|le|ge|neq|times|pm|cdot|vec)/.test(normalized);
    if (hasRawLatexCmd) {
      try {
        const renderedHtml = katex.renderToString(normalized, {
          throwOnError: false,
          displayMode: !inline,
          trust: false // 🔒 STRICT SECURITY: Block JavaScript / URI protocol injections in LaTeX
        });
        return (
          <span
            className={`math-rendered font-normal max-w-full overflow-x-auto align-middle inline-block ${className}`}
            dangerouslySetInnerHTML={{ __html: sanitizeMathHtml(renderedHtml) }}
          />
        );
      } catch {
        // Fallback to text
      }
    }

    return <span className={`inline-text break-words ${className}`}>{normalized}</span>;
  }

  // Split text by LaTeX patterns and render mixed text + formulas
  const parts: React.ReactNode[] = [];
  const regex = /(\$\$[\s\S]+?\$\$|\$[^\$]+?\$|\\\[[\s\S]+?\\\]|\\\([^\)]+?\\\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(normalized)) !== null) {
    // Text before the match
    if (match.index > lastIndex) {
      parts.push(
        <span key={`txt-${lastIndex}`} className="break-words">
          {normalized.substring(lastIndex, match.index)}
        </span>
      );
    }

    const matchedStr = match[0];
    let formula = "";
    let isBlock = false;

    if (matchedStr.startsWith("$$") && matchedStr.endsWith("$$")) {
      formula = matchedStr.slice(2, -2).trim();
      isBlock = true;
    } else if (matchedStr.startsWith("$") && matchedStr.endsWith("$")) {
      formula = matchedStr.slice(1, -1).trim();
    } else if (matchedStr.startsWith("\\[") && matchedStr.endsWith("\\]")) {
      formula = matchedStr.slice(2, -2).trim();
      isBlock = true;
    } else if (matchedStr.startsWith("\\(") && matchedStr.endsWith("\\)")) {
      formula = matchedStr.slice(2, -2).trim();
    } else {
      formula = matchedStr;
    }

    try {
      const renderedHtml = katex.renderToString(formula, {
        throwOnError: false,
        displayMode: isBlock,
        trust: false // 🔒 STRICT SECURITY: Prevent LaTeX XSS
      });

      parts.push(
        <span
          key={`math-${match.index}`}
          className="math-rendered inline-block align-middle max-w-full overflow-x-auto px-0.5"
          dangerouslySetInnerHTML={{ __html: sanitizeMathHtml(renderedHtml) }}
        />
      );
    } catch {
      parts.push(<span key={`err-${match.index}`} className="break-words">{matchedStr}</span>);
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < normalized.length) {
    parts.push(
      <span key={`txt-${lastIndex}`} className="break-words">
        {normalized.substring(lastIndex)}
      </span>
    );
  }

  return <span className={`math-text-container max-w-full overflow-hidden break-words ${className}`}>{parts}</span>;
};

export default MathText;
