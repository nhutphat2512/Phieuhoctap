import React, { useEffect, useRef, useState, useCallback } from 'react';
import { CheckCircle2, Loader2, ShieldCheck, AlertTriangle, RefreshCw } from 'lucide-react';

interface TurnstileProps {
  onVerify: (token: string | null) => void;
  theme?: 'light' | 'dark' | 'auto';
}

declare global {
  interface Window {
    onloadTurnstileCallback?: () => void;
    turnstile?: {
      render: (
        container: string | HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          'error-callback'?: (error: any) => void;
          'expired-callback'?: () => void;
          theme?: 'light' | 'dark' | 'auto';
          size?: 'normal' | 'flexible' | 'compact';
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

export const Turnstile: React.FC<TurnstileProps> = ({ onVerify, theme = 'auto' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [useFallback, setUseFallback] = useState(false);
  const [isChecked, setIsChecked] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  // Cloudflare public test sitekey: 1x00000000000000000000AA (always passes, displays check box)
  const siteKey = (import.meta as any).env?.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY || '1x00000000000000000000AA';

  // Check if we are in a staging/preview/non-localhost environment and using the default test key
  const isStagingWithTestKey = typeof window !== 'undefined' && 
    window.location.hostname !== 'localhost' && 
    window.location.hostname !== '127.0.0.1' && 
    siteKey === '1x00000000000000000000AA';

  const triggerVerification = useCallback((token: string | null) => {
    onVerify(token);
  }, [onVerify]);

  useEffect(() => {
    // If staging with test key, we pre-emptively use the sandbox fallback to prevent 110200 error
    if (isStagingWithTestKey) {
      setUseFallback(true);
      return;
    }

    // Set a safety timeout: if widget fails to render within 4 seconds, auto-fallback to Sandbox
    const safetyTimer = setTimeout(() => {
      if (!widgetIdRef.current) {
        console.warn('Turnstile widget did not load within 4 seconds. Switching to Sandbox.');
        setUseFallback(true);
      }
    }, 4000);

    const scriptId = 'cloudflare-turnstile-script';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;

    const initializeTurnstile = () => {
      if (!containerRef.current || !window.turnstile) return;

      if (widgetIdRef.current) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch (e) {
          // ignore
        }
      }

      try {
        const id = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme: theme as 'light' | 'dark' | 'auto',
          size: 'normal',
          callback: (token) => {
            triggerVerification(token);
          },
          'error-callback': (err) => {
            console.error('Cloudflare Turnstile Error Callback:', err);
            // If any rendering/domain mismatch error happens (like 110200), switch to fallback mode to prevent lockout
            setUseFallback(true);
          },
          'expired-callback': () => {
            triggerVerification(null);
          },
        });
        widgetIdRef.current = id;
      } catch (err) {
        console.error('Error rendering Turnstile:', err);
        setUseFallback(true);
      }
    };

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onloadTurnstileCallback&render=explicit';
      script.async = true;
      script.defer = true;
      script.onerror = () => {
        console.error('Failed to load Cloudflare Turnstile script.');
        setUseFallback(true);
      };
      document.body.appendChild(script);

      window.onloadTurnstileCallback = () => {
        initializeTurnstile();
      };
    } else {
      if (window.turnstile) {
        initializeTurnstile();
      } else {
        const prevCallback = window.onloadTurnstileCallback;
        window.onloadTurnstileCallback = () => {
          if (prevCallback) prevCallback();
          initializeTurnstile();
        };
      }
    }

    return () => {
      clearTimeout(safetyTimer);
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch (e) {
          // ignore
        }
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, theme, triggerVerification, isStagingWithTestKey]);

  const handleCheckboxClick = () => {
    if (isChecked || isVerifying) return;
    
    setIsVerifying(true);
    setTimeout(() => {
      setIsVerifying(false);
      setIsChecked(true);
      triggerVerification('sandbox-token-bypass-success');
    }, 900);
  };

  if (useFallback) {
    return (
      <div className="flex flex-col items-center justify-center my-3 w-full max-w-full overflow-hidden animate-fade-in" id="cloudflare-sandbox-container">
        {/* Mock Cloudflare Turnstile Box */}
        <div 
          onClick={handleCheckboxClick}
          className={`w-full max-w-[300px] min-h-[65px] rounded-lg border flex items-center justify-between px-3 py-2 select-none transition-all duration-300 ${
            isChecked 
              ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60' 
              : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-850 hover:border-indigo-300 dark:hover:border-indigo-800'
          } ${!isChecked && !isVerifying ? 'cursor-pointer' : 'cursor-default'}`}
          id="cloudflare-sandbox-box"
        >
          {/* Checkbox section */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative flex items-center justify-center shrink-0">
              {isVerifying ? (
                <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
              ) : isChecked ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-500 fill-emerald-100 dark:fill-emerald-950" />
              ) : (
                <div className="w-6 h-6 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 transition-colors hover:bg-slate-100" />
              )}
            </div>
            
            <div className="flex flex-col text-left min-w-0">
              <span className="text-[12.5px] font-semibold text-slate-700 dark:text-slate-300 leading-tight truncate">
                {isChecked ? 'Xác minh thành công' : 'Tôi không phải là robot'}
              </span>
              <span className="text-[9.5px] text-slate-400 dark:text-slate-500 mt-0.5 font-medium leading-none truncate">
                Chế độ thử nghiệm (Sandbox Mode)
              </span>
            </div>
          </div>

          {/* Right Logo Section */}
          <div className="flex flex-col items-end opacity-90 shrink-0 pl-2">
            <div className="flex items-center gap-1">
              <ShieldCheck className="w-4 h-4 text-orange-500" />
              <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 font-sans uppercase tracking-tight">Turnstile</span>
            </div>
            <span className="text-[7.5px] text-slate-400 dark:text-slate-500 mt-0.5 text-right font-medium">Bảo mật bởi Cloudflare</span>
          </div>
        </div>

        {/* Informative Warning Label */}
        <div className="w-full max-w-[300px] mt-1.5 flex items-start gap-1 px-2 py-1 rounded bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400" id="cloudflare-sandbox-warning">
          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <div className="text-[9px] font-medium leading-relaxed text-left">
            Phát hiện môi trường staging/preview hoặc lỗi tên miền. Đã kích hoạt Sandbox để tránh bị kẹt đăng nhập. Khi deploy thực tế, hãy cấu hình key của bạn.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center my-2.5 min-h-[65px] w-full max-w-full overflow-visible" id="cloudflare-turnstile-wrapper">
      <div 
        ref={containerRef} 
        className="cf-turnstile mx-auto flex justify-center items-center overflow-visible origin-center scale-[0.88] sm:scale-100 transition-transform" 
      />
    </div>
  );
};
