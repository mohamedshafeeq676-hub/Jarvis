/**
 * Speech Recognition and Synthesis Service for JARVIS.
 * Provides real-time Web Speech recognition, silence detection with configurable timeouts,
 * exact single-utterance submission protection, and speech synthesis.
 */

// Types for Web Speech API
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: ((this: SpeechRecognitionInstance, ev: Event) => any) | null;
  onresult: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEvent) => any) | null;
  onerror: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionErrorEvent) => any) | null;
  onend: ((this: SpeechRecognitionInstance, ev: Event) => any) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: {
      new (): SpeechRecognitionInstance;
    };
    webkitSpeechRecognition?: {
      new (): SpeechRecognitionInstance;
    };
  }
}

class SpeechService {
  private recognition: SpeechRecognitionInstance | null = null;
  private isListening = false;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private activeSpeakEndCallback: (() => void) | null = null;
  private silenceTimer: any = null;
  private hasSubmittedCurrentSession = false;
  private accumulatedTranscript = '';

  constructor() {
    this.initRecognition();
  }

  private initRecognition() {
    if (typeof window === 'undefined') return;

    const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognitionClass) {
      try {
        this.recognition = new SpeechRecognitionClass();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';
      } catch (e) {
        console.warn('SpeechRecognition initialization failed:', e);
        this.recognition = null;
      }
    }
  }

  public isSpeechRecognitionSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  public isSpeechSynthesisSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return 'speechSynthesis' in window;
  }

  /**
   * Query microphone permission status if supported by the browser
   */
  public async getMicrophonePermissionState(): Promise<'granted' | 'denied' | 'prompt' | 'unsupported'> {
    if (typeof navigator === 'undefined' || !navigator.permissions || !navigator.permissions.query) {
      return 'unsupported';
    }
    try {
      const status = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      return status.state as 'granted' | 'denied' | 'prompt';
    } catch {
      return 'prompt';
    }
  }

  /**
   * Retrieves all actual system voices registered in the user's browser/OS
   */
  public getAvailableVoices(): SpeechSynthesisVoice[] {
    if (!this.isSpeechSynthesisSupported()) return [];
    return window.speechSynthesis.getVoices();
  }

  /**
   * Finds the recommended default voice:
   * Calm, professional, British/English male or deep neutral voice
   */
  public getRecommendedVoice(): SpeechSynthesisVoice | null {
    const voices = this.getAvailableVoices();
    if (voices.length === 0) return null;

    // 1. High-fidelity British English voices
    const britishMatch = voices.find(
      (v) =>
        (v.lang.includes('en-GB') || v.lang.includes('en_GB')) &&
        (v.name.toLowerCase().includes('male') ||
          v.name.toLowerCase().includes('daniel') ||
          v.name.toLowerCase().includes('george') ||
          v.name.toLowerCase().includes('arthur') ||
          v.name.toLowerCase().includes('oliver'))
    );
    if (britishMatch) return britishMatch;

    // 2. Any en-GB voice
    const anyBritish = voices.find((v) => v.lang.includes('en-GB') || v.lang.includes('en_GB'));
    if (anyBritish) return anyBritish;

    // 3. High quality natural English voices (Google, Microsoft, Natural, Apple)
    const naturalEnglish = voices.find(
      (v) =>
        v.lang.startsWith('en') &&
        (v.name.toLowerCase().includes('natural') ||
          v.name.toLowerCase().includes('google') ||
          v.name.toLowerCase().includes('guy') ||
          v.name.toLowerCase().includes('samantha'))
    );
    if (naturalEnglish) return naturalEnglish;

    // 4. Any English voice
    const anyEnglish = voices.find((v) => v.lang.startsWith('en'));
    if (anyEnglish) return anyEnglish;

    return voices[0] || null;
  }

  /**
   * Start capturing speech from microphone with live transcription and auto-submit silence detection
   */
  public startListening(callbacks: {
    autoSubmit?: boolean;
    silenceTimeoutMs?: number;
    onStart?: () => void;
    onInterimResult?: (transcript: string) => void;
    onFinalResult: (transcript: string) => void;
    onError?: (error: string) => void;
    onEnd?: () => void;
  }): boolean {
    if (!this.recognition) {
      this.initRecognition();
    }

    if (!this.recognition) {
      callbacks.onError?.('VOICE INPUT UNAVAILABLE ON THIS DEVICE/BROWSER');
      return false;
    }

    // Stop speaking immediately if JARVIS was talking
    this.stopSpeaking();

    // Clear any previous silence timer and reset state
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }

    if (this.isListening) {
      try {
        this.recognition.abort();
      } catch (e) {}
    }

    this.hasSubmittedCurrentSession = false;
    this.accumulatedTranscript = '';
    const autoSubmit = callbacks.autoSubmit !== false;
    const silenceTimeout = callbacks.silenceTimeoutMs || 1200;

    const finalizeAndSubmit = () => {
      if (this.silenceTimer) {
        clearTimeout(this.silenceTimer);
        this.silenceTimer = null;
      }

      const text = this.accumulatedTranscript.trim();
      if (!this.hasSubmittedCurrentSession && text.length > 0) {
        this.hasSubmittedCurrentSession = true;
        this.stopListening();
        callbacks.onFinalResult(text);
      }
    };

    this.recognition.onstart = () => {
      this.isListening = true;
      callbacks.onStart?.();
    };

    this.recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = '';
      let finalized = '';

      for (let i = 0; i < event.results.length; ++i) {
        const item = event.results[i];
        const transcriptPart = item[0].transcript;
        if (item.isFinal) {
          finalized += transcriptPart + ' ';
        } else {
          interim += transcriptPart;
        }
      }

      const currentCombined = (finalized + interim).trim();
      if (currentCombined) {
        this.accumulatedTranscript = currentCombined;
      }

      if (callbacks.onInterimResult) {
        callbacks.onInterimResult(currentCombined);
      }

      // Reset and re-arm silence detection timer
      if (this.silenceTimer) {
        clearTimeout(this.silenceTimer);
        this.silenceTimer = null;
      }

      if (autoSubmit && this.accumulatedTranscript.trim().length > 0) {
        this.silenceTimer = setTimeout(() => {
          finalizeAndSubmit();
        }, silenceTimeout);
      }
    };

    this.recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (this.silenceTimer) {
        clearTimeout(this.silenceTimer);
        this.silenceTimer = null;
      }

      this.isListening = false;
      let errorMsg = event.error;
      if (event.error === 'not-allowed' || event.error === 'permission-denied') {
        errorMsg = 'Microphone access was denied. Please allow microphone permissions in your browser address bar.';
      } else if (event.error === 'no-speech') {
        // If user already spoke something, submit that instead of error
        if (this.accumulatedTranscript.trim() && !this.hasSubmittedCurrentSession) {
          finalizeAndSubmit();
          return;
        }
        errorMsg = 'No speech detected. Ready for your command.';
      } else if (event.error === 'audio-capture') {
        errorMsg = 'No microphone device was detected on your system.';
      } else if (event.error === 'network') {
        errorMsg = 'Network issue with speech recognition service.';
      }
      callbacks.onError?.(errorMsg);
    };

    this.recognition.onend = () => {
      this.isListening = false;
      if (this.silenceTimer) {
        clearTimeout(this.silenceTimer);
        this.silenceTimer = null;
      }

      // If speech was captured and not yet submitted, finalize it now
      if (!this.hasSubmittedCurrentSession && this.accumulatedTranscript.trim()) {
        finalizeAndSubmit();
      } else {
        callbacks.onEnd?.();
      }
    };

    try {
      this.recognition.start();
      return true;
    } catch (e: any) {
      console.warn('Failed to start speech recognition:', e);
      callbacks.onError?.(e.message || 'Unable to access microphone.');
      return false;
    }
  }

  /**
   * Stop listening immediately
   */
  public stopListening() {
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {}
      this.isListening = false;
    }
  }

  /**
   * Clean text for clean TTS playback (strip markdown formatting, code snippets, URLs)
   */
  private cleanTextForSpeech(text: string): string {
    return text
      .replace(/```[\s\S]*?```/g, 'Code block omitted for speech.')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[#*_~>]/g, '')
      .replace(/https?:\/\/\S+/g, 'link')
      .replace(/\n+/g, '. ')
      .trim();
  }

  /**
   * Speak JARVIS response aloud using Text-To-Speech with full parameter controls
   */
  public speak(
    text: string,
    options: {
      rate?: number;
      pitch?: number;
      volume?: number;
      preferredVoiceName?: string;
      onStart?: () => void;
      onEnd?: () => void;
      onError?: (err: any) => void;
    } = {}
  ) {
    if (!this.isSpeechSynthesisSupported()) {
      options.onEnd?.();
      return;
    }

    // Cancel any ongoing speech and trigger previous onEnd if any
    this.stopSpeaking();

    const cleanText = this.cleanTextForSpeech(text);
    if (!cleanText) {
      options.onEnd?.();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(cleanText);
    this.currentUtterance = utterance;
    this.activeSpeakEndCallback = options.onEnd || null;

    utterance.rate = options.rate ?? 1.0;
    utterance.pitch = options.pitch ?? 0.95; // Slightly deeper, calm JARVIS tone
    utterance.volume = typeof options.volume === 'number' ? options.volume : 1.0;

    // Pick specified voice or best calm English voice
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      let selectedVoice: SpeechSynthesisVoice | undefined;

      if (options.preferredVoiceName) {
        selectedVoice = voices.find((v) => v.name === options.preferredVoiceName);
      }

      if (!selectedVoice) {
        selectedVoice = this.getRecommendedVoice() || undefined;
      }

      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }
    }

    utterance.onstart = () => {
      options.onStart?.();
    };

    utterance.onend = () => {
      this.currentUtterance = null;
      this.activeSpeakEndCallback = null;
      options.onEnd?.();
    };

    utterance.onerror = (e) => {
      this.currentUtterance = null;
      this.activeSpeakEndCallback = null;
      options.onError?.(e);
      options.onEnd?.();
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn('Speech synthesis speak error:', e);
      this.currentUtterance = null;
      this.activeSpeakEndCallback = null;
      options.onEnd?.();
    }
  }

  /**
   * Stop any current speech playback immediately
   */
  public stopSpeaking() {
    if (this.isSpeechSynthesisSupported()) {
      window.speechSynthesis.cancel();
      this.currentUtterance = null;
      if (this.activeSpeakEndCallback) {
        const cb = this.activeSpeakEndCallback;
        this.activeSpeakEndCallback = null;
        cb();
      }
    }
  }

  public isSpeaking(): boolean {
    if (!this.isSpeechSynthesisSupported()) return false;
    return window.speechSynthesis.speaking;
  }
}

export const speechService = new SpeechService();
