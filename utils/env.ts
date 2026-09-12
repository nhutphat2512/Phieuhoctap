/**
 * Environment detection helper
 * Differentiate between Google AI Studio Development preview and Deployed Production Web
 */

export function isDevEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  
  // URL override or localStorage dev mode
  try {
    if (window.location.search.includes('dev=true') || window.location.search.includes('mode=dev')) {
      return true;
    }
    if (localStorage.getItem('studio_dev_mode') === 'true') {
      return true;
    }
  } catch {
    // Ignore storage / url parsing errors
  }

  // Vite dev mode check with safe type assertion
  const meta = import.meta as unknown as { env?: { DEV?: boolean; MODE?: string } };
  if (meta.env?.DEV) return true;
  
  const host = window.location.hostname;
  
  // Local development or AI Studio dev sandbox
  if (
    host.includes('localhost') ||
    host.includes('127.0.0.1') ||
    host.includes('ais-dev') ||
    host.includes('webcontainer')
  ) {
    return true;
  }
  
  return false;
}

export function isProductionDeployed(): boolean {
  return !isDevEnvironment();
}
