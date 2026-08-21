import React from 'react';
import { motion } from 'motion/react';
import { JarvisOrb } from '../JarvisOrb';
import { LatestResponseCard } from '../LatestResponseCard';
import { QuickPrompts } from '../QuickPrompts';
import { CommandInputBar } from '../CommandInputBar';
import { ActionConfirmation, AppSettings, AssistantState, Message, NavScreen } from '../../types';
import { FileText, Bell, Sparkles, Zap, Shield, Activity } from 'lucide-react';
import { soundEffects } from '../../services/soundEffects';

interface HomeScreenProps {
  assistantState: AssistantState;
  onOrbClick: () => void;
  latestMessage: Message | null;
  latestUserMessage: Message | null;
  isSpeaking: boolean;
  onToggleSpeech: () => void;
  onSendMessage: (text: string, isVoice?: boolean) => void;
  isListening: boolean;
  onToggleMic: () => void;
  settings: AppSettings;
  onNavigate: (screen: NavScreen) => void;
  onOpenNotes: () => void;
  onOpenReminders: () => void;
  onConfirmAction?: (conf: ActionConfirmation) => void;
  onCancelAction?: (conf: ActionConfirmation) => void;
  notesCount: number;
  remindersCount: number;
  recognizedSpeech?: string;
  liveTranscript?: string;
  onClearRecognizedSpeech?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  assistantState,
  onOrbClick,
  latestMessage,
  latestUserMessage,
  isSpeaking,
  onToggleSpeech,
  onSendMessage,
  isListening,
  onToggleMic,
  settings,
  onNavigate,
  onOpenNotes,
  onOpenReminders,
  onConfirmAction,
  onCancelAction,
  notesCount,
  remindersCount,
  recognizedSpeech,
  liveTranscript,
  onClearRecognizedSpeech,
}) => {
  return (
    <div className="flex-1 flex flex-col justify-between w-full max-w-lg mx-auto min-h-[calc(100vh-125px)]">
      {/* Top Telemetry & Quick Vault Access */}
      <div className="px-4 pt-2">
        <div className="flex items-center justify-between bg-white/[0.03] border border-white/10 rounded-2xl px-3.5 py-1.5 backdrop-blur-xl">
          <div className="flex items-center gap-3 text-[10px] font-mono tracking-wider text-cyan-300">
            <div className="flex items-center gap-1.5">
              <Shield className="w-3 h-3 text-cyan-400" />
              <span>DEFENSE: ACTIVE</span>
            </div>
            <span className="text-white/20">|</span>
            <div className="flex items-center gap-1.5">
              <Activity className="w-3 h-3 text-emerald-400" />
              <span>QUANTUM: SYNCED</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                soundEffects.playClick(settings.soundEffects);
                onOpenNotes();
              }}
              className="flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-emerald-300 hover:border-emerald-400/40 transition-colors"
            >
              <FileText className="w-3 h-3 text-emerald-400" />
              <span>Notes ({notesCount})</span>
            </button>

            <button
              onClick={() => {
                soundEffects.playClick(settings.soundEffects);
                onOpenReminders();
              }}
              className="flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-rose-300 hover:border-rose-400/40 transition-colors"
            >
              <Bell className="w-3 h-3 text-rose-400" />
              <span>Reminders ({remindersCount})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Center: Glowing AI Orb Reactor */}
      <div className="flex-1 flex flex-col items-center justify-center my-auto">
        <JarvisOrb
          state={assistantState}
          onOrbClick={onOrbClick}
          themeGlow={settings.themeGlow}
        />
      </div>

      {/* Latest Response Card */}
      <div className="w-full my-2">
        <LatestResponseCard
          latestMessage={latestMessage}
          latestUserMessage={latestUserMessage}
          isSpeaking={isSpeaking}
          onToggleSpeech={onToggleSpeech}
          onNavigate={onNavigate}
          onOpenNotes={onOpenNotes}
          onOpenReminders={onOpenReminders}
          onConfirmAction={onConfirmAction}
          onCancelAction={onCancelAction}
          soundEffectsEnabled={settings.soundEffects}
          assistantName={settings.assistantName}
        />
      </div>

      {/* Quick Prompts Carousel */}
      <div className="w-full">
        <QuickPrompts
          onSelectPrompt={(p) => onSendMessage(p)}
          soundEffectsEnabled={settings.soundEffects}
        />
      </div>

      {/* Command Input & Mic */}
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
