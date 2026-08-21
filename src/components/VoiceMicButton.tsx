import React from 'react';
import { Mic, MicOff, Square } from 'lucide-react';
import { motion } from 'motion/react';
import { AssistantState } from '../types';

interface VoiceMicButtonProps {
  assistantState: AssistantState;
  isListening: boolean;
  onToggleMic: () => void;
  disabled?: boolean;
}

export const VoiceMicButton: React.FC<VoiceMicButtonProps> = ({
  assistantState,
  isListening,
  onToggleMic,
  disabled = false,
}) => {
  const isSpeaking = assistantState === 'speaking';
  const isThinking = assistantState === 'thinking';

  return (
    <div className="relative flex items-center justify-center">
      {/* Dynamic Soundwave Rings when Listening */}
      {isListening && (
        <>
          <motion.div
            animate={{ scale: [1, 1.8, 1], opacity: [0.6, 0, 0.6] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
            className="absolute w-14 h-14 rounded-full bg-emerald-500/30 border border-emerald-400 pointer-events-none"
          />
          <motion.div
            animate={{ scale: [1, 2.3, 1], opacity: [0.4, 0, 0.4] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeOut', delay: 0.3 }}
            className="absolute w-14 h-14 rounded-full bg-emerald-500/20 pointer-events-none"
          />
        </>
      )}

      {/* Main Mic Button */}
      <motion.button
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        onClick={onToggleMic}
        disabled={disabled}
        className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center transition-all duration-300 ${
          isListening
            ? 'bg-[linear-gradient(135deg,#10b981,#059669)] text-slate-950 glow-emerald border border-white/40 shadow-[0_10px_30px_rgba(16,185,129,0.4)]'
            : isSpeaking
            ? 'bg-[linear-gradient(135deg,#06b6d4,#0891b2)] text-slate-950 glow-cyan-artistic border border-white/40 shadow-[0_10px_30px_rgba(6,182,212,0.5)]'
            : isThinking
            ? 'bg-[linear-gradient(135deg,#8b5cf6,#6d28d9)] text-white glow-violet border border-white/30 shadow-[0_10px_30px_rgba(139,92,246,0.4)]'
            : 'bg-[linear-gradient(135deg,#06b6d4,#0891b2)] text-slate-950 shadow-[0_10px_30px_rgba(6,182,212,0.4)] border border-white/20 hover:brightness-110'
        }`}
        title={isListening ? 'Stop Listening' : isSpeaking ? 'Stop Speaking' : 'Activate Voice Input'}
      >
        {isListening ? (
          <Square className="w-5 h-5 fill-current" />
        ) : (
          <Mic className="w-5 h-5 sm:w-6 sm:h-6 text-slate-950" />
        )}
      </motion.button>
    </div>
  );
};
