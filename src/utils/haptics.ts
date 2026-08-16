/**
 * Web Haptic Feedback Utility for mobile and touch interactions.
 * Uses navigator.vibrate when supported.
 */

export type HapticType = 
  | 'light' 
  | 'medium' 
  | 'heavy' 
  | 'selection' 
  | 'success' 
  | 'warning' 
  | 'error' 
  | 'tick';

const HAPTIC_PATTERNS: Record<HapticType, number | number[]> = {
  tick: 8,
  light: 12,
  selection: 10,
  medium: 25,
  heavy: 45,
  success: [12, 40, 24],
  warning: [25, 50, 25],
  error: [35, 60, 35, 60, 40],
};

let lastHapticTime = 0;
const HAPTIC_THROTTLE_MS = 40;

/**
 * Triggers a haptic vibration feedback pattern.
 */
export function triggerHaptic(type: HapticType = 'light'): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;

  const now = Date.now();
  if (now - lastHapticTime < HAPTIC_THROTTLE_MS && type !== 'tick') {
    return;
  }
  lastHapticTime = now;

  try {
    if ('vibrate' in navigator && typeof navigator.vibrate === 'function') {
      const pattern = HAPTIC_PATTERNS[type] ?? 12;
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported browser errors
  }
}

/**
 * Global listener setup to automatically add subtle haptic clicks
 * to interactive elements across the application on mobile touch devices.
 */
export function setupGlobalHaptics(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // We listen on pointerdown for immediate tactile responsiveness
  const handleInteraction = (e: Event) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    // Check if target or any parent matches an interactive element
    const interactiveEl = target.closest(
      'button, [role="button"], a, input[type="checkbox"], input[type="radio"], input[type="range"], select, .cursor-pointer, [data-haptic], [tabindex="0"]'
    );

    if (interactiveEl) {
      // If disabled or aria-disabled, skip
      if (
        (interactiveEl as HTMLButtonElement).disabled ||
        interactiveEl.getAttribute('aria-disabled') === 'true'
      ) {
        return;
      }

      // Check if custom haptic intensity is requested
      const customHaptic = interactiveEl.getAttribute('data-haptic') as HapticType | null;
      triggerHaptic(customHaptic || 'light');
    }
  };

  // Attach passive touch/pointer listener
  window.addEventListener('pointerdown', handleInteraction, { passive: true, capture: true });
}
