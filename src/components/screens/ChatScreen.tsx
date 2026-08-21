import React, { useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { Volume2, VolumeX, Copy, Check, ExternalLink, Trash2, Cpu, User, Sparkles, MessageSquare, AlertTriangle } from 'lucide-react';
import { ActionConfirmation, AppSettings, AssistantState, Message } from '../../types';
import { CommandInputBar } from '../CommandInputBar';
import { speechService } from '../../services/speechService';
import { soundEffects } from '../../services/soundEffects';

interface ChatScreenProps {
  messages: Message[];
  assistantState: AssistantState;
  isListening: boolean;
  onSendMessage: (text: string, isVoice?: boolean) => void;
  onToggleMic: () => void;
  onClearHistory: () => void;
  onConfirmAction?: (conf: ActionConfirmation) => void;
  onCancelAction?: (conf: ActionConfirmation) => void;
  settings: AppSettings;
  recognizedSpeech?: string;
  liveTranscript?: string;
  onClearRecognizedSpeech?: () => void;
}

export const ChatScreen: React.FC<ChatScreenProps> = ({
  messages,
  assistantState,
  isListening,
  onSendMessage,
  onToggleMic,
  onClearHistory,
  onConfirmAction,
  onCancelAction,
  settings,
  recognizedSpeech,
  liveTranscript,
  onClearRecognizedSpeech,
}) => {
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = React.useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, assistantState]);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    soundEffects.playClick(settings.soundEffects);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSpeak = (msg: Message) => {
    if (speakingMsgId === msg.id) {
      speechService.stopSpeaking();
      setSpeakingMsgId(null);
    } else {
      speechService.speak(msg.text, {
        rate: settings.voiceRate,
        pitch: settings.voicePitch,
        preferredVoiceName: settings.preferredVoiceName,
        onStart: () => setSpeakingMsgId(msg.id),
        onEnd: () => setSpeakingMsgId(null),
      });
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between w-full max-w-2xl mx-auto h-[calc(100vh-125px)]">
      {/* Top Chat Bar */}
      <div className="px-4 py-2.5 flex items-center justify-between border-b border-white/10 bg-[#050505]/90 backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-cyan-400" />
          <span className="font-cyber font-light tracking-[0.2em] text-sm text-cyan-300">Neural Dialogue Log</span>
          <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-cyan-300">
            {messages.length} msgs
          </span>
        </div>

        {messages.length > 0 && (
          <button
            onClick={() => {
              if (confirm('Clear all conversation logs?')) {
                onClearHistory();
                soundEffects.playClick(settings.soundEffects);
              }
            }}
            className="flex items-center gap-1.5 text-xs text-rose-300 font-mono px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 hover:border-rose-400/40 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Messages Scroll Area */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 font-sans"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-white/40">
            <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-3 glow-cyan-sm">
              <Cpu className="w-6 h-6 text-cyan-400" />
            </div>
            <p className="font-cyber tracking-widest text-white/80 text-sm font-semibold mb-1">
              Dialogue Terminal Initialized
            </p>
            <p className="text-xs text-white/40 max-w-xs">
              Say or type a command to begin conversation with {settings.assistantName}.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {/* Assistant Avatar */}
                {!isUser && (
                  <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0 glow-cyan-sm mt-0.5">
                    <Cpu className="w-4 h-4 text-cyan-400" />
                  </div>
                )}

                {/* Message Bubble */}
                <div
                  className={`max-w-[85%] rounded-2xl p-4 shadow-xl backdrop-blur-md relative ${
                    isUser
                      ? 'bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 rounded-tr-none'
                      : 'bg-white/5 border border-white/10 text-cyan-100/90 rounded-tl-none glow-cyan-sm'
                  }`}
                >
                  {/* Category Badge & Controls */}
                  <div className="flex items-center justify-between gap-2 mb-1.5 pb-1 border-b border-white/10">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-mono uppercase tracking-widest font-semibold text-cyan-400">
                        {isUser ? `USER [${settings.userTitle}]` : `${settings.assistantName}`}
                      </span>
                      {msg.category && msg.category !== 'conversation' && (
                        <span className="text-[8px] font-mono px-1.5 py-0.2 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-cyan-300">
                          {msg.category.toUpperCase()}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-mono text-white/30">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>

                      {!isUser && (
                        <>
                          <button
                            onClick={() => handleSpeak(msg)}
                            title="Read aloud"
                            className={`p-1 rounded text-white/40 hover:text-cyan-300 transition-colors ${
                              speakingMsgId === msg.id ? 'text-cyan-400 animate-pulse' : ''
                            }`}
                          >
                            {speakingMsgId === msg.id ? (
                              <VolumeX className="w-3.5 h-3.5" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            onClick={() => handleCopy(msg.id, msg.text)}
                            title="Copy message"
                            className="p-1 rounded text-white/40 hover:text-cyan-300 transition-colors"
                          >
                            {copiedId === msg.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Message Content */}
                  <div className="text-xs sm:text-sm leading-relaxed whitespace-pre-line font-sans">
                    {msg.text}
                  </div>

                  {/* High consequence action confirmation */}
                  {msg.confirmation && (
                    <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col gap-2">
                      <div className="flex items-center gap-2 text-amber-300 text-xs font-mono">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>{msg.confirmation.prompt}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <button
                          onClick={() => {
                            soundEffects.playClick(settings.soundEffects);
                            onConfirmAction?.(msg.confirmation!);
                          }}
                          className="flex-1 py-1.5 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-mono text-xs font-bold tracking-wider transition-colors shadow-lg shadow-rose-950/50"
                        >
                          [CONFIRM]
                        </button>
                        <button
                          onClick={() => {
                            soundEffects.playClick(settings.soundEffects);
                            onCancelAction?.(msg.confirmation!);
                          }}
                          className="flex-1 py-1.5 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white font-mono text-xs tracking-wider transition-colors"
                        >
                          [CANCEL]
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Grounding search sources if present */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-white/10">
                      <p className="text-[9px] font-mono text-cyan-400 tracking-wider font-semibold mb-1">
                        SATELLITE GROUNDING INTEL:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.sources.map((src, sIdx) => (
                          <a
                            key={sIdx}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[9px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-400/20 text-cyan-300 hover:border-cyan-400 hover:text-cyan-100 transition-colors"
                          >
                            <ExternalLink className="w-2.5 h-2.5" />
                            <span className="max-w-[150px] truncate">{src.title}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* User Avatar */}
                {isUser && (
                  <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-4 h-4 text-cyan-300" />
                  </div>
                )}
              </motion.div>
            );
          })
        )}

        {/* Thinking Indicator */}
        {assistantState === 'thinking' && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 text-cyan-400 text-xs font-mono p-3 bg-white/5 rounded-2xl border border-white/10 max-w-xs backdrop-blur-xl"
          >
            <Sparkles className="w-4 h-4 animate-spin text-cyan-400" />
            <span>JARVIS cognitive core synthesizing...</span>
          </motion.div>
        )}
      </div>

      {/* Bottom Command Input */}
      <div className="w-full">
        <CommandInputBar
          onSendMessage={onSendMessage}
          assistantState={assistantState}
          isListening={isListening}
          onToggleMic={onToggleMic}
          soundEffectsEnabled={settings.soundEffects}
          userTitle={settings.userTitle}
          recognizedSpeech={recognizedSpeech}
          liveTranscript={liveTranscript}
          onClearRecognizedSpeech={onClearRecognizedSpeech}
        />
      </div>
    </div>
  );
};
