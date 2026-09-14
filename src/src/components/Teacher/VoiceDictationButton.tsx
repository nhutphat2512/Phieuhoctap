import React, { useState } from 'react';
import { Mic, MicOff, AlertCircle, Sparkles, Volume2 } from 'lucide-react';
import { useSpeechRecognition, formatVietnameseSpeechPunctuation } from '../../hooks/useSpeechRecognition';

interface VoiceDictationButtonProps {
  onTextChange: (newText: string) => void;
  currentText: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  mode?: 'append' | 'replace';
  placeholderHint?: string;
}

export function VoiceDictationButton({
  onTextChange,
  currentText,
  className = '',
  size = 'md',
  label = 'Đọc bằng giọng nói (Micro)',
  mode = 'append',
}: VoiceDictationButtonProps) {
  const [liveInterim, setLiveInterim] = useState('');

  const { isListening, error, isSupported, toggleListening, stopListening } =
    useSpeechRecognition({
      lang: 'vi-VN',
      continuous: true,
      interimResults: true,
      onResult: (textChunk, isFinal) => {
        if (isFinal) {
          setLiveInterim('');
          const cleaned = formatVietnameseSpeechPunctuation(textChunk);
          if (mode === 'append') {
            const separator = currentText && currentText.trim().length > 0 ? (currentText.endsWith('\n') || currentText.endsWith(' ') ? '' : ' ') : '';
            onTextChange(`${currentText}${separator}${cleaned}`);
          } else {
            onTextChange(cleaned);
          }
        } else {
          setLiveInterim(textChunk);
        }
      },
    });

  const sizeClasses = {
    sm: 'px-2.5 py-1 text-xs gap-1.5 rounded-lg',
    md: 'px-3 py-1.5 text-xs sm:text-sm gap-2 rounded-xl',
    lg: 'px-4 py-2 text-sm sm:text-base gap-2.5 rounded-2xl',
  };

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => toggleListening()}
          className={`flex items-center justify-center font-bold transition-all shadow-xs active:scale-95 cursor-pointer border ${sizeClasses[size]} ${
            isListening
              ? 'bg-rose-500 hover:bg-rose-600 text-white border-rose-600 animate-pulse shadow-rose-500/30'
              : 'bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/80'
          }`}
          title={
            isListening
              ? 'Đang lắng nghe... Bấm để dừng ghi âm'
              : 'Bấm để đọc nhận xét bằng giọng nói tiếng Việt'
          }
        >
          {isListening ? (
            <>
              <MicOff className="w-4 h-4 shrink-0 text-white animate-bounce" />
              <span>Dừng đọc</span>
              {/* Sound waves animation */}
              <span className="flex items-center gap-0.5 ml-1">
                <span className="w-1 h-3 bg-white rounded-full animate-ping" />
                <span className="w-1 h-4 bg-white rounded-full animate-pulse" />
                <span className="w-1 h-2 bg-white rounded-full" />
              </span>
            </>
          ) : (
            <>
              <Mic className="w-4 h-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
              <span>{label}</span>
              <span className="text-[10px] uppercase font-black px-1.5 py-0.5 bg-indigo-200/60 dark:bg-indigo-900/60 rounded text-indigo-800 dark:text-indigo-300 ml-1">
                Web Speech
              </span>
            </>
          )}
        </button>

        {isListening && (
          <span className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            Đang nghe bạn nói... (tiếng Việt)
          </span>
        )}
      </div>

      {/* Live Interim Transcript Badge */}
      {isListening && liveInterim && (
        <div className="bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 rounded-xl p-2 text-xs text-indigo-800 dark:text-indigo-200 italic flex items-center gap-1.5 animate-fade-in">
          <Volume2 className="w-3.5 h-3.5 shrink-0 text-indigo-500 animate-spin" />
          <span>&quot;{liveInterim}&quot;</span>
        </div>
      )}

      {/* Error message if microphone is blocked or unsupported */}
      {error && (
        <div className="bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-xl p-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
          <div className="flex-1">
            <p className="font-semibold">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => stopListening()}
            className="text-slate-400 hover:text-slate-600 text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {!isSupported && !error && (
        <div className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
          <AlertCircle className="w-3 h-3 shrink-0" />
          <span>Trình duyệt hiện tại không hỗ trợ Web Speech API (khuyên dùng Chrome / Edge / Safari).</span>
        </div>
      )}
    </div>
  );
}

/**
 * Compact inline mic icon button for individual session notes
 */
export function InlineVoiceInputButton({
  onTextAppend,
  title = 'Đọc ghi chú cho buổi này',
}: {
  onTextAppend: (spokenText: string) => void;
  title?: string;
}) {
  const { isListening, toggleListening, error } = useSpeechRecognition({
    lang: 'vi-VN',
    continuous: false,
    interimResults: false,
    onResult: (textChunk, isFinal) => {
      if (isFinal && textChunk.trim()) {
        const cleaned = formatVietnameseSpeechPunctuation(textChunk);
        onTextAppend(cleaned);
      }
    },
  });

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => toggleListening()}
        className={`p-1.5 rounded-lg border transition-all active:scale-95 cursor-pointer flex items-center justify-center ${
          isListening
            ? 'bg-rose-500 text-white border-rose-600 animate-pulse shadow-sm shadow-rose-500/40'
            : 'bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 border-slate-200 dark:border-slate-700'
        }`}
        title={isListening ? 'Đang lắng nghe... Bấm để dừng' : title}
      >
        <Mic className={`w-3.5 h-3.5 ${isListening ? 'animate-bounce' : ''}`} />
      </button>

      {error && (
        <span
          className="absolute z-20 bottom-full mb-1 right-0 bg-rose-600 text-white text-[10px] p-1.5 rounded-lg whitespace-nowrap shadow-md max-w-xs"
          title={error}
        >
          Lỗi Mic
        </span>
      )}
    </div>
  );
}
