/**
 * Safe JSON Serialization and Global Circular Protection
 * Prevents "Uncaught TypeError: Converting circular structure to JSON" across the entire application,
 * including third-party libraries, Firebase internal WebChannel instances (Y2/Ka), and DOM nodes.
 */

// Save original JSON methods
const originalStringify = JSON.stringify;

/**
 * Enhanced cycle-safe JSON stringifier
 */
export function safeStringify(
  value: any,
  replacer?: ((this: any, key: string, value: any) => any) | (number | string)[] | null,
  space?: string | number
): string {
  if (value === null || typeof value !== 'object') {
    return originalStringify.call(JSON, value, replacer as any, space);
  }

  try {
    return originalStringify.call(JSON, value, replacer as any, space);
  } catch (err: any) {
    if (
      err instanceof TypeError &&
      (err.message.includes('circular') || err.message.includes('cyclic') || err.message.includes('circle'))
    ) {
      const seen = new WeakSet<object>();

      const cycleReplacer = function (this: any, key: string, val: any) {
        if (typeof val === 'object' && val !== null) {
          // Detect and drop Firestore internal WebChannel / EventTarget constructors
          if (
            (val.constructor && (val.constructor.name === 'Y2' || val.constructor.name === 'Ka' || val.constructor.name === 'hd')) ||
            (typeof Node !== 'undefined' && val instanceof Node) ||
            (typeof Event !== 'undefined' && val instanceof Event) ||
            (typeof Window !== 'undefined' && val instanceof Window) ||
            (typeof Document !== 'undefined' && val instanceof Document)
          ) {
            return undefined;
          }

          if (seen.has(val)) {
            return undefined;
          }
          seen.add(val);
        }

        if (typeof replacer === 'function') {
          return replacer.call(this, key, val);
        }
        if (Array.isArray(replacer) && !replacer.includes(key) && key !== '') {
          return undefined;
        }
        return val;
      };

      try {
        return originalStringify.call(JSON, value, cycleReplacer, space);
      } catch {
        return "{}";
      }
    }
    throw err;
  }
}

/**
 * Initialize global JSON.stringify patch to protect against unexpected runtime crashes
 */
export function installGlobalSafeJson(): void {
  if (typeof window === 'undefined') return;

  try {
    JSON.stringify = function (
      value: any,
      replacer?: ((this: any, key: string, value: any) => any) | (number | string)[] | null,
      space?: string | number
    ): string {
      return safeStringify(value, replacer, space);
    };
  } catch (e) {
    console.warn("Failed to patch global JSON.stringify:", e);
  }
}
