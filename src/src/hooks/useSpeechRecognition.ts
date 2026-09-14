import { useState, useEffect, useRef, useCallback } from 'react';

// SpeechRecognition event types for Web Speech API
interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export interface UseSpeechRecognitionOptions {
  lang?: string;
  continuous?: boolean;
  interimResults?: boolean;
  onResult?: (transcript: string, isFinal: boolean) => void;
  onError?: (error: string) => void;
  onEnd?: () => void;
}

/**
 * Clean up Vietnamese voice punctuation helpers
 * (e.g., "dấu phẩy" -> ", ", "dấu chấm" -> ". ", "xuống dòng" -> "\n")
 */
export function formatVietnameseSpeechPunctuation(text: string): string {
  let formatted = text
    .replace(/\s*(dấu phẩy|phẩy)\s*/gi, ', ')
    .replace(/\s*(dấu chấm|chấm)\s*/gi, '. ')
    .replace(/\s*(dấu chấm than|chấm than|dấu cảm)\s*/gi, '! ')
    .replace(/\s*(dấu chấm hỏi|chấm hỏi|dấu hỏi)\s*/gi, '? ')
    .replace(/\s*(dấu hai chấm|hai chấm)\s*/gi, ': ')
    .replace(/\s*(xuống dòng|xuống hàng)\s*/gi, '\n')
    .replace(/\s*(mở ngoặc|mở ngoặc đơn)\s*/gi, ' (')
    .replace(/\s*(đóng ngoặc|đóng ngoặc đơn)\s*/gi, ') ');

  // Auto capitalize first letter after dot or newline
  formatted = formatted.replace(/(?:^|\.\s+|\n\s*)([a-zà-ỹ])/gi, (match) => match.toUpperCase());

  return formatted;
}

export function useSpeechRecognition(options: UseSpeechRecognitionOptions = {}) {
  const {
    lang = 'vi-VN',
    continuous = true,
    interimResults = true,
  } = options;

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(true);

  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef(false);

  useEffect(() => {
    const SpeechRecognition =
      typeof window !== 'undefined'
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : null;

    if (!SpeechRecognition) {
      setIsSupported(false);
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      isListeningRef.current = false;
      try {
        recognitionRef.current.stop();
      } catch (err) {
        console.error('Error stopping speech recognition:', err);
      }
      setIsListening(false);
      setInterimTranscript('');
    }
  }, []);

  const startListening = useCallback(
    (customOnResult?: (transcript: string, isFinal: boolean) => void) => {
      const SpeechRecognition =
        typeof window !== 'undefined'
          ? window.SpeechRecognition || window.webkitSpeechRecognition
          : null;

      if (!SpeechRecognition) {
        setIsSupported(false);
        setError(
          'Trình duyệt này chưa hỗ trợ nhận diện giọng nói Web Speech API. Vui lòng mở trang trên Google Chrome, Microsoft Edge hoặc Safari để sử dụng chức năng đọc nhận xét.'
        );
        return;
      }

      // Stop any existing instance
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }

      setError(null);
      setTranscript('');
      setInterimTranscript('');

      try {
        const recognition = new SpeechRecognition();
        recognition.lang = lang;
        recognition.continuous = continuous;
        recognition.interimResults = interimResults;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
          setIsListening(true);
          isListeningRef.current = true;
          setError(null);
        };

        recognition.onresult = (event: SpeechRecognitionEvent) => {
          let currentInterim = '';
          let currentFinal = '';

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i];
            const text = result[0].transcript;
            if (result.isFinal) {
              currentFinal += text;
            } else {
              currentInterim += text;
            }
          }

          if (currentInterim) {
            setInterimTranscript(currentInterim);
            if (customOnResult) {
              customOnResult(currentInterim, false);
            } else if (options.onResult) {
              options.onResult(currentInterim, false);
            }
          }

          if (currentFinal) {
            const formatted = formatVietnameseSpeechPunctuation(currentFinal);
            setTranscript((prev) => {
              const updated = prev ? `${prev} ${formatted.trim()}` : formatted.trim();
              return updated;
            });
            setInterimTranscript('');
            if (customOnResult) {
              customOnResult(formatted.trim(), true);
            } else if (options.onResult) {
              options.onResult(formatted.trim(), true);
            }
          }
        };

        recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
          console.warn('Speech recognition event error:', event.error);
          let errorMsg = 'Lỗi nhận diện giọng nói.';
          if (event.error === 'not-allowed' || event.error === 'permission-denied') {
            errorMsg = 'Quyền truy cập Microphone bị từ chối. Vui lòng nhấp vào biểu tượng ổ khóa hoặc micro trên thanh địa chỉ của trình duyệt để Cho phép (Allow).';
          } else if (event.error === 'no-speech') {
            errorMsg = 'Chưa nghe rõ giọng nói. Bạn hãy nói gần micro hơn nhé.';
          } else if (event.error === 'network') {
            errorMsg = 'Mất kết nối mạng khi xử lý giọng nói.';
          } else if (event.error === 'audio-capture') {
            errorMsg = 'Không tìm thấy thiết bị Microphone trên máy.';
          }
          setError(errorMsg);
          if (options.onError) {
            options.onError(errorMsg);
          }
          setIsListening(false);
          isListeningRef.current = false;
        };

        recognition.onend = () => {
          setIsListening(false);
          isListeningRef.current = false;
          setInterimTranscript('');
          if (options.onEnd) {
            options.onEnd();
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch (err: any) {
        console.error('Failed to start speech recognition:', err);
        setError('Không thể bật micro: ' + (err.message || 'Lỗi chưa xác định'));
        setIsListening(false);
        isListeningRef.current = false;
      }
    },
    [lang, continuous, interimResults, options]
  );

  const toggleListening = useCallback(
    (customOnResult?: (transcript: string, isFinal: boolean) => void) => {
      if (isListening) {
        stopListening();
      } else {
        startListening(customOnResult);
      }
    },
    [isListening, startListening, stopListening]
  );

  return {
    isListening,
    transcript,
    interimTranscript,
    error,
    isSupported,
    startListening,
    stopListening,
    toggleListening,
    clearError: () => setError(null),
    clearTranscript: () => {
      setTranscript('');
      setInterimTranscript('');
    },
  };
}
