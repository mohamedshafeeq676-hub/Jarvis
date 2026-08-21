import React from 'react';
import { Volume2, VolumeX, Copy, Check, ExternalLink, FileText, Bell, Calculator, Sparkles, MessageSquare, AlertTriangle } from 'lucide-react';
import { ActionConfirmation, Message, NavScreen } from '../types';
import { speechService } from '../services/speechService';
import { soundEffects } from '../services/soundEffects';

interface LatestResponseCardProps {
  latestMessage: Message | null;
  latestUserMessage: Message | null;
  isSpeaking: boolean;
  onToggleSpeech: () => void;
  onNavigate: (screen: NavScreen) => void;
  onOpenNotes?: () => void;
  onOpenReminders?: () => void;
  onConfirmAction?: (conf: ActionConfirmation) => void;
  onCancelAction?: (conf: ActionConfirmation) => void;
  soundEffectsEnabled: boolean;
  assistantName: string;
}

export const LatestResponseCard: React.FC<LatestResponseCardProps> = ({
  latestMessage,
  latestUserMessage,
  isSpeaking,
  onToggleSpeech,
  onNavigate,
  onOpenNotes,
  onOpenReminders,
  onConfirmAction,
  onCancelAction,
  soundEffectsEnabled,
  assistantName,
}) => {
  const [copied, setCopied] = React.useState(false);

  if (!latestMessage) {
    return (
      <div className="w-full max-w-lg mx-auto px-4">
        <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-4 text-center backdrop-blur-xl">
          <div className="flex items-center justify-center gap-2 text-cyan-400 mb-1">
            <Sparkles className="w-4 h-4" />
            <span className="font-mono text-xs uppercase tracking-widest font-semibold">Ready for Instructions</span>
          </div>
          <p className="text-xs text-white/50">
            "Good evening. {assistantName} is online. How may I assist you?"
          </p>
        </div>
      </div>
    );
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(latestMessage.text);
    setCopied(true);
    soundEffects.playClick(soundEffectsEnabled);
    setTimeout(() => setCopied(false), 2000);
  };

  const getCategoryBadge = () => {
    switch (latestMessage.category) {
      case 'notes':
        return { label: 'Note Created', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' };
      case 'reminders':
        return { label: 'Reminder Scheduled', color: 'bg-rose-500/10 text-rose-400 border-rose-500/30' };
      case 'calculation':
        return { label: 'Math Computation', color: 'bg-blue-500/10 text-blue-400 border-blue-500/30' };
      case 'apps':
        return { label: 'App Launch', color: 'bg-amber-500/10 text-amber-400 border-amber-500/30' };
      case 'search':
        return { label: 'Satellite Search', color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30' };
      case 'automation':
        return { label: 'Protocol Triggered', color: 'bg-violet-500/10 text-violet-400 border-violet-500/30' };
      case 'device_action':
        return { label: 'System Action', color: 'bg-teal-500/10 text-teal-400 border-teal-500/30' };
      default:
        return { label: 'Neural Intelligence', color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30' };
    }
  };

  const badge = getCategoryBadge();

  return (
    <div className="w-full max-w-lg mx-auto px-4">
      <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-4 shadow-2xl backdrop-blur-xl glow-cyan-sm relative overflow-hidden">
        {/* Subtle accent top border */}
        <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />

        {/* User query preview if available */}
        {latestUserMessage && (
          <div className="mb-2.5 pb-2 border-b border-white/10 flex items-start gap-2">
            <span className="text-[9px] font-mono text-cyan-400 uppercase tracking-widest bg-cyan-500/10 px-2 py-0.5 rounded-md border border-cyan-500/25 shrink-0">
              USER
            </span>
            <p className="text-xs text-white/70 line-clamp-1 italic font-sans">
              "{latestUserMessage.text}"
            </p>
          </div>
        )}

        {/* Header: JARVIS badge & controls */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-semibold ${badge.color}`}>
              {badge.label}
            </span>
            <span className="text-[10px] font-mono text-white/40">
              {new Date(latestMessage.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={onToggleSpeech}
              title={isSpeaking ? 'Stop Speaking' : 'Read Aloud'}
              className={`p-1.5 rounded-xl border text-xs transition-colors ${
                isSpeaking
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 animate-pulse'
                  : 'bg-white/5 border-white/10 text-white/40 hover:text-cyan-300 hover:border-cyan-500/40'
              }`}
            >
              {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={handleCopy}
              title="Copy Response"
              className="p-1.5 rounded-xl bg-white/5 border border-white/10 text-white/40 hover:text-cyan-300 hover:border-cyan-500/40 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Message body */}
        <div className="text-xs sm:text-sm text-cyan-50/90 font-sans leading-relaxed max-h-36 overflow-y-auto pr-1 whitespace-pre-line">
          {latestMessage.text}
        </div>

        {/* Confirmation buttons if action requires explicit authorization */}
        {latestMessage.confirmation && (
          <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-mono">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{latestMessage.confirmation.prompt}</span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <button
                onClick={() => {
                  soundEffects.playClick(soundEffectsEnabled);
                  onConfirmAction?.(latestMessage.confirmation!);
                }}
                className="flex-1 py-1.5 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-mono text-xs font-bold tracking-wider transition-colors shadow-lg shadow-rose-950/50"
              >
                [CONFIRM]
              </button>
              <button
                onClick={() => {
                  soundEffects.playClick(soundEffectsEnabled);
                  onCancelAction?.(latestMessage.confirmation!);
                }}
                className="flex-1 py-1.5 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white font-mono text-xs tracking-wider transition-colors"
              >
                [CANCEL]
              </button>
            </div>
          </div>
        )}

        {/* Action button triggers */}
        <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {latestMessage.category === 'notes' && onOpenNotes && (
              <button
                onClick={onOpenNotes}
                className="flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 hover:border-emerald-400 transition-colors"
              >
                <FileText className="w-3 h-3 text-emerald-400" />
                <span>View Notes Vault</span>
              </button>
            )}

            {latestMessage.category === 'reminders' && onOpenReminders && (
              <button
                onClick={onOpenReminders}
                className="flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-400/30 text-rose-300 hover:border-rose-400 transition-colors"
              >
                <Bell className="w-3 h-3 text-rose-400" />
                <span>View Reminders</span>
              </button>
            )}

            {latestMessage.actionData?.url && (
              <a
                href={latestMessage.actionData.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 hover:border-cyan-400 transition-colors"
              >
                <ExternalLink className="w-3 h-3 text-cyan-400" />
                <span>Open Link</span>
              </a>
            )}
          </div>

          <button
            onClick={() => {
              soundEffects.playClick(soundEffectsEnabled);
              onNavigate('chat');
            }}
            className="flex items-center gap-1 text-[11px] font-mono text-cyan-400/80 hover:text-cyan-200 transition-colors ml-auto"
          >
            <MessageSquare className="w-3 h-3" />
            <span>Full Chat Log &rarr;</span>
          </button>
        </div>
      </div>
    </div>
  );
};
