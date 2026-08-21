import React, { useState } from 'react';
import { motion } from 'motion/react';
import { History, Play, Trash2, Clock, Search, Filter, Copy, Check, MessageSquare } from 'lucide-react';
import { Message } from '../../types';
import { soundEffects } from '../../services/soundEffects';

interface HistoryScreenProps {
  messages: Message[];
  onExecuteCommand: (cmdText: string) => void;
  onClearHistory: () => void;
  soundEffectsEnabled: boolean;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  messages,
  onExecuteCommand,
  onClearHistory,
  soundEffectsEnabled,
}) => {
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Group pairs of user questions + assistant answers or individual user queries
  const userQueries = messages.filter((m) => m.role === 'user').reverse();

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    soundEffects.playClick(soundEffectsEnabled);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 max-w-2xl mx-auto w-full pb-20 font-sans">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-cyber font-light tracking-[0.2em] text-lg text-cyan-300 flex items-center gap-2">
            <History className="w-5 h-5 text-cyan-400" />
            <span>Command Audit Log</span>
          </h2>
          <p className="text-xs text-white/40 mt-0.5">
            Record of recent instructions, voice commands, and cognitive responses.
          </p>
        </div>

        {userQueries.length > 0 && (
          <button
            onClick={() => {
              if (confirm('Erase all command history?')) {
                onClearHistory();
                soundEffects.playClick(soundEffectsEnabled);
              }
            }}
            className="flex items-center gap-1.5 text-xs text-rose-300 font-mono px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 hover:border-rose-400/40 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* History Items */}
      {userQueries.length === 0 ? (
        <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-8 text-center backdrop-blur-xl">
          <Clock className="w-8 h-8 text-cyan-400/50 mx-auto mb-2" />
          <p className="font-cyber tracking-wider text-sm font-semibold text-white/80">
            No Previous Commands Recorded
          </p>
          <p className="text-xs text-white/40 mt-1">
            Issued commands from voice or text will be indexed here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {userQueries.map((item) => {
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/[0.04] border border-white/10 rounded-2xl p-4 shadow-xl backdrop-blur-xl relative"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-mono uppercase px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-cyan-300 font-semibold">
                      {item.isVoiceInput ? 'VOICE COMMAND' : 'TEXT INPUT'}
                    </span>
                    <span className="text-[9px] font-mono text-white/40">
                      {new Date(item.timestamp).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <button
                    onClick={() => handleCopy(item.id, item.text)}
                    className="text-white/40 hover:text-cyan-300 p-1 transition-colors"
                  >
                    {copiedId === item.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                <p className="text-xs sm:text-sm font-medium text-cyan-50/90 mb-2 font-sans">
                  "{item.text}"
                </p>

                <div className="pt-2 border-t border-white/10 flex items-center justify-end">
                  <button
                    onClick={() => {
                      soundEffects.playActivation(soundEffectsEnabled);
                      onExecuteCommand(item.text);
                    }}
                    className="flex items-center gap-1.5 text-xs font-mono px-3.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-200 hover:text-cyan-100 hover:border-cyan-400 transition-all"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Re-Run</span>
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
