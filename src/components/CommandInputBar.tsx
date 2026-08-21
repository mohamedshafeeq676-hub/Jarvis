import React, { useState, useRef, useEffect } from 'react';
import { Send, X, Terminal, Mic, CheckCircle2, RotateCcw, Radio } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AssistantState } from '../types';
import { VoiceMicButton } from './VoiceMicButton';
import { soundEffects } from '../services/soundEffects';

interface CommandInputBarProps {
  onSendMessage: (text: string, isVoice?: boolean) => void;
  assistantState: AssistantState;
  isListening: boolean;
  onToggleMic: () => void;
  soundEffectsEnabled: boolean;
  userTitle: string;
  recognizedSpeech?: string;
  liveTranscript?: string;
  onClearRecognizedSpeech?: () => void;
}

export const CommandInputBar: React.FC<CommandInputBarProps> = ({
  onSendMessage,
  assistantState,
  isListening,
  onToggleMic,
  soundEffectsEnabled,
  userTitle,
  recognizedSpeech,
  liveTranscript,
  onClearRecognizedSpeech,
}) => {
  const [inputText, setInputText] = useState('');
  const [isVoiceReview, setIsVoiceReview] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync recognized speech into input field for review & editing
  useEffect(() => {
    if (recognizedSpeech) {
      setInputText(recognizedSpeech);
      setIsVoiceReview(true);
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }
  }, [recognizedSpeech]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || assistantState === 'thinking') return;
    soundEffects.playClick(soundEffectsEnabled);
    onSendMessage(inputText.trim(), isVoiceReview);
    setInputText('');
    setIsVoiceReview(false);
    onClearRecognizedSpeech?.();
  };

  const handleCancelReview = () => {
    setInputText('');
    setIsVoiceReview(false);
    onClearRecognizedSpeech?.();
    soundEffects.playClick(soundEffectsEnabled);
  };

  return (
    <div className="w-full max-w-lg mx-auto px-4 pb-3 pt-1 relative">
      {/* Listening Indicator with Audio Waves */}
      <AnimatePresence>
        {isListening && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="mb-2 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-mono flex items-center justify-between shadow-lg shadow-emerald-950/30 backdrop-blur-md"
          >
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="font-cyber font-semibold tracking-wider text-[11px]">
                LISTENING // SPEAK NOW
              </span>
            </div>

            {/* Audio Waveform Simulator */}
            <div className="flex items-center gap-0.5 h-3">
              {[0.4, 0.9, 0.6, 1.0, 0.5, 0.8, 0.3].map((h, i) => (
                <motion.div
                  key={i}
                  animate={{ scaleY: [0.3, h, 0.3] }}
                  transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.1 }}
                  className="w-0.5 h-full bg-emerald-400 rounded-full origin-bottom"
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Voice Recognition Review Bar */}
      <AnimatePresence>
        {isVoiceReview && !isListening && inputText.trim() && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="mb-2 px-3 py-1.5 rounded-2xl bg-cyan-500/10 border border-cyan-400/30 text-cyan-200 text-xs font-mono flex items-center justify-between shadow-lg backdrop-blur-md"
          >
            <div className="flex items-center gap-1.5 truncate pr-2">
              <Radio className="w-3.5 h-3.5 text-cyan-400 shrink-0 animate-pulse" />
              <span className="text-[11px] text-white/70 truncate">
                Voice Input Captured. Review/edit or transmit:
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleCancelReview}
                className="px-2 py-0.5 rounded-md text-[10px] text-white/50 hover:text-white hover:bg-white/10 transition-colors"
                title="Discard transcript"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSubmit()}
                className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-400 text-slate-950 font-bold text-[10px] font-mono hover:bg-cyan-300 transition-all shadow-sm"
              >
                <CheckCircle2 className="w-3 h-3" />
                <span>Transmit</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Input Field Form */}
      <form
        onSubmit={handleSubmit}
        className="relative flex items-center gap-2 bg-white/5 backdrop-blur-xl border border-white/10 rounded-full px-3 py-1.5 shadow-2xl focus-within:border-cyan-400/60 focus-within:shadow-[0_0_25px_rgba(6,182,212,0.25)] transition-all"
      >
        {/* Terminal Indicator */}
        <div className="pl-2 text-cyan-400/80 flex items-center">
          <Terminal className="w-4 h-4" />
        </div>

        {/* Input Field */}
        <input
          ref={inputRef}
          type="text"
          value={isListening && liveTranscript ? liveTranscript : inputText}
          onChange={(e) => {
            setInputText(e.target.value);
            if (isVoiceReview) setIsVoiceReview(false);
          }}
          placeholder={
            isListening
              ? 'Listening to speech...'
              : `Type a command or ask anything, ${userTitle}...`
          }
          disabled={assistantState === 'thinking'}
          className="flex-1 bg-transparent py-2 px-2 text-xs sm:text-sm text-slate-100 placeholder-white/30 focus:outline-none font-sans"
        />

        {/* Clear Button if input has text */}
        {inputText && !isListening && (
          <button
            type="button"
            onClick={handleCancelReview}
            className="p-1 rounded-full text-white/40 hover:text-white/80 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Send Button or Mic Trigger */}
        {inputText.trim() && !isListening ? (
          <button
            type="submit"
            disabled={assistantState === 'thinking'}
            className="p-2.5 rounded-full bg-[linear-gradient(135deg,#06b6d4,#0891b2)] text-slate-950 font-bold hover:brightness-110 active:scale-95 transition-all flex items-center justify-center shadow-[0_4px_15px_rgba(6,182,212,0.4)]"
            title="Execute Command"
          >
            <Send className="w-4 h-4" />
          </button>
        ) : (
          <VoiceMicButton
            assistantState={assistantState}
            isListening={isListening}
            onToggleMic={onToggleMic}
            disabled={assistantState === 'thinking'}
          />
        )}
      </form>
    </div>
  );
};
