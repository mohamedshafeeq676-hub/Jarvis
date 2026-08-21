import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { HomeScreen } from './components/screens/HomeScreen';
import { ChatScreen } from './components/screens/ChatScreen';
import { CommandsScreen } from './components/screens/CommandsScreen';
import { HistoryScreen } from './components/screens/HistoryScreen';
import { SettingsScreen } from './components/screens/SettingsScreen';
import { NotesModal } from './components/modals/NotesModal';
import { RemindersModal } from './components/modals/RemindersModal';
import {
  ActionConfirmation,
  AppSettings,
  AssistantState,
  Message,
  NavScreen,
  Note,
  Reminder,
} from './types';
import { storageService, defaultSettings } from './services/storageService';
import { speechService } from './services/speechService';
import { soundEffects } from './services/soundEffects';
import { commandRouter } from './services/commandRouter';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => storageService.getSettings());
  const [assistantState, setAssistantState] = useState<AssistantState>('idle');
  const [currentScreen, setCurrentScreen] = useState<NavScreen>('home');
  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = storageService.getHistory();
    if (saved.length > 0) return saved;
    // Initial welcome greeting
    return [
      {
        id: 'welcome-1',
        role: 'assistant',
        text: `Good day, ${defaultSettings.userTitle}. ${defaultSettings.assistantName} cognitive mainframe is online and calibrated. All systems nominal. How may I assist you?`,
        timestamp: new Date().toISOString(),
        category: 'conversation',
      },
    ];
  });
  const [notes, setNotes] = useState<Note[]>(() => storageService.getNotes());
  const [reminders, setReminders] = useState<Reminder[]>(() => storageService.getReminders());

  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [isRemindersOpen, setIsRemindersOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [recognizedSpeech, setRecognizedSpeech] = useState<string>('');
  const [liveTranscript, setLiveTranscript] = useState<string>('');

  // Show temporary HUD toast
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  // Persist settings
  const handleUpdateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      storageService.saveSettings(updated);
      return updated;
    });
  };

  // Persist notes
  const handleSaveNotes = (updatedNotes: Note[]) => {
    setNotes(updatedNotes);
    storageService.saveNotes(updatedNotes);
  };

  // Persist reminders
  const handleSaveReminders = (updatedReminders: Reminder[]) => {
    setReminders(updatedReminders);
    storageService.saveReminders(updatedReminders);
  };

  // Find latest messages for HomeScreen display
  const latestMessage = useMemo(() => {
    const assistantMsgs = messages.filter((m) => m.role === 'assistant');
    return assistantMsgs.length > 0 ? assistantMsgs[assistantMsgs.length - 1] : null;
  }, [messages]);

  const latestUserMessage = useMemo(() => {
    const userMsgs = messages.filter((m) => m.role === 'user');
    return userMsgs.length > 0 ? userMsgs[userMsgs.length - 1] : null;
  }, [messages]);

  // Main command processing pipeline using modular commandRouter
  const handleSendMessage = useCallback(
    async (text: string, isVoice = false) => {
      if (!text.trim()) return;

      // Stop any existing speech playback
      speechService.stopSpeaking();

      const userMsg: Message = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        text: text.trim(),
        timestamp: new Date().toISOString(),
        isVoiceInput: isVoice,
      };

      // Append user message immediately
      setMessages((prev) => {
        const updated = [...prev, userMsg];
        storageService.saveHistory(updated);
        return updated;
      });

      setAssistantState('thinking');
      soundEffects.playProcessing(settings.soundEffects);

      try {
        // Route through modular command router (local math, notes, reminders, search, device, or AI)
        const result = await commandRouter.route(text, messages, settings);

        // Sync local storage state (notes & reminders)
        setNotes(storageService.getNotes());
        setReminders(storageService.getReminders());

        const assistantMsg: Message = {
          id: `msg-a-${Date.now()}`,
          role: 'assistant',
          text: result.message,
          timestamp: new Date().toISOString(),
          category: result.category,
          actionData: result.actionData,
          sources: result.sources,
          confirmation: result.confirmation,
          status: result.status,
        };

        setMessages((prev) => {
          const updated = [...prev, assistantMsg];
          storageService.saveHistory(updated);
          return updated;
        });

        if (result.toast) {
          showToast(result.toast);
        }

        // Handle action side effects (e.g. open URL)
        if (result.actionData?.shouldOpen && result.actionData?.url) {
          try {
            window.open(result.actionData.url, '_blank');
          } catch (e) {}
        }

        // Vocal synthesis
        if (settings.voiceOutput && !result.requiresConfirmation) {
          setAssistantState('speaking');
          speechService.speak(assistantMsg.text, {
            rate: settings.voiceRate,
            pitch: settings.voicePitch,
            volume: settings.voiceVolume ?? 1.0,
            preferredVoiceName: settings.preferredVoiceName,
            onStart: () => setAssistantState('speaking'),
            onEnd: () => setAssistantState('idle'),
            onError: () => setAssistantState('idle'),
          });
        } else {
          setAssistantState('completed');
          setTimeout(() => {
            setAssistantState((curr) => (curr === 'completed' ? 'idle' : curr));
          }, 1200);
        }
      } catch (err: any) {
        console.error('Command processing error:', err);
        const fallbackMessage = 'Neural link temporarily unavailable. Please try again.';
        const errorMsg: Message = {
          id: `msg-err-${Date.now()}`,
          role: 'assistant',
          text: fallbackMessage,
          timestamp: new Date().toISOString(),
          category: 'conversation',
        };
        setMessages((prev) => {
          const updated = [...prev, errorMsg];
          storageService.saveHistory(updated);
          return updated;
        });
        setAssistantState('error');
        setTimeout(() => {
          setAssistantState((curr) => (curr === 'error' ? 'idle' : curr));
        }, 3000);
      }
    },
    [messages, settings]
  );

  // Handle explicit user confirmation of high-consequence actions (e.g. Delete all notes)
  const handleConfirmAction = useCallback(
    async (confirmation: ActionConfirmation) => {
      setAssistantState('executing');
      soundEffects.playProcessing(settings.soundEffects);

      const result = await commandRouter.confirmAction(confirmation, settings.userTitle);

      // Sync data state
      setNotes(storageService.getNotes());
      setReminders(storageService.getReminders());

      const assistantMsg: Message = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        text: result.message,
        timestamp: new Date().toISOString(),
        category: result.category,
        status: 'completed',
      };

      setMessages((prev) => {
        const updated = [...prev, assistantMsg];
        storageService.saveHistory(updated);
        return updated;
      });

      if (result.toast) {
        showToast(result.toast);
      }

      if (settings.voiceOutput) {
        setAssistantState('speaking');
        speechService.speak(assistantMsg.text, {
          rate: settings.voiceRate,
          pitch: settings.voicePitch,
          volume: settings.voiceVolume ?? 1.0,
          preferredVoiceName: settings.preferredVoiceName,
          onStart: () => setAssistantState('speaking'),
          onEnd: () => setAssistantState('idle'),
          onError: () => setAssistantState('idle'),
        });
      } else {
        setAssistantState('completed');
        setTimeout(() => {
          setAssistantState((curr) => (curr === 'completed' ? 'idle' : curr));
        }, 1200);
      }
    },
    [settings]
  );

  // Handle action cancellation
  const handleCancelAction = useCallback(
    (confirmation: ActionConfirmation) => {
      const result = commandRouter.cancelAction(confirmation, settings.userTitle);
      const assistantMsg: Message = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        text: result.message,
        timestamp: new Date().toISOString(),
        category: 'conversation',
      };

      setMessages((prev) => {
        const updated = [...prev, assistantMsg];
        storageService.saveHistory(updated);
        return updated;
      });

      if (result.toast) {
        showToast(result.toast);
      }
    },
    [settings.userTitle]
  );

  // Toggle Microphone / Speech Recognition
  const handleToggleMic = useCallback(() => {
    if (assistantState === 'speaking') {
      // User interrupt
      speechService.stopSpeaking();
      setAssistantState('idle');
      soundEffects.playClick(settings.soundEffects);
      return;
    }

    if (assistantState === 'listening') {
      speechService.stopListening();
      setAssistantState('idle');
      setLiveTranscript('');
      soundEffects.playClick(settings.soundEffects);
      return;
    }

    if (assistantState === 'thinking') {
      return;
    }

    // Start listening
    soundEffects.playListening(settings.soundEffects);
    setLiveTranscript('');
    setRecognizedSpeech('');

    const started = speechService.startListening({
      autoSubmit: settings.autoSubmitVoice !== false,
      silenceTimeoutMs: settings.silenceTimeoutMs || 1200,
      onStart: () => {
        setAssistantState('listening');
      },
      onInterimResult: (interim) => {
        setLiveTranscript(interim);
      },
      onFinalResult: (transcript) => {
        setAssistantState('idle');
        setLiveTranscript('');
        if (transcript.trim()) {
          if (settings.autoSubmitVoice !== false) {
            // Hands-Free Auto-Submit
            handleSendMessage(transcript.trim(), true);
          } else {
            // Manual Review Mode
            setRecognizedSpeech(transcript.trim());
          }
        }
      },
      onError: (errMsg) => {
        setAssistantState('idle');
        setLiveTranscript('');
        showToast(errMsg);
      },
      onEnd: () => {
        setAssistantState((prev) => (prev === 'listening' ? 'idle' : prev));
        setLiveTranscript('');
      },
    });

    if (!started) {
      showToast('Speech Recognition unavailable in this browser. Please type commands below.');
    }
  }, [assistantState, handleSendMessage, settings.autoSubmitVoice, settings.silenceTimeoutMs, settings.soundEffects]);

  // Orb click handler
  const handleOrbClick = useCallback(() => {
    if (assistantState === 'speaking') {
      speechService.stopSpeaking();
      setAssistantState('idle');
      soundEffects.playClick(settings.soundEffects);
    } else if (assistantState === 'listening') {
      speechService.stopListening();
      setAssistantState('idle');
      soundEffects.playClick(settings.soundEffects);
    } else {
      handleToggleMic();
    }
  }, [assistantState, handleToggleMic, settings.soundEffects]);

  // Toggle speech for latest message
  const handleToggleSpeechLatest = useCallback(() => {
    if (speechService.isSpeaking()) {
      speechService.stopSpeaking();
      setAssistantState('idle');
    } else if (latestMessage) {
      setAssistantState('speaking');
      speechService.speak(latestMessage.text, {
        rate: settings.voiceRate,
        pitch: settings.voicePitch,
        volume: settings.voiceVolume ?? 1.0,
        preferredVoiceName: settings.preferredVoiceName,
        onStart: () => setAssistantState('speaking'),
        onEnd: () => setAssistantState('idle'),
      });
    }
  }, [latestMessage, settings]);

  // Clear all history
  const handleClearHistory = () => {
    storageService.clearHistory();
    setMessages([]);
    showToast('Dialogue history cleared.');
  };

  // Factory reset
  const handleResetAllData = () => {
    storageService.clearHistory();
    localStorage.clear();
    setSettings(defaultSettings);
    setNotes([]);
    setReminders([]);
    setMessages([
      {
        id: 'reset-1',
        role: 'assistant',
        text: `Factory reset complete. ${defaultSettings.assistantName} initialized to baseline defaults.`,
        timestamp: new Date().toISOString(),
        category: 'conversation',
      },
    ]);
    showToast('Factory reset complete.');
    setCurrentScreen('home');
  };

  return (
    <div className="min-h-screen bg-[#070a12] text-slate-100 flex flex-col justify-between bg-cyber-grid relative overflow-x-hidden font-sans">
      {/* Ambient background glow and scanline */}
      <div className="absolute inset-0 bg-cyber-radial pointer-events-none" />

      {/* Top HUD Header */}
      <Header
        settings={settings}
        assistantState={assistantState}
        onUpdateSettings={handleUpdateSettings}
        onNavigate={setCurrentScreen}
        currentScreen={currentScreen}
      />

      {/* HUD Toast notification banner */}
      {toastMessage && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[90%] bg-cyan-950/90 border border-cyan-400/50 text-cyan-200 text-xs font-mono py-2 px-4 rounded-xl shadow-2xl backdrop-blur-md glow-cyan-sm flex items-center justify-between animate-fade-in">
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-slate-100 ml-2"
          >
            &times;
          </button>
        </div>
      )}

      {/* Main Screen Content */}
      <main className="flex-1 flex flex-col justify-start relative z-10">
        {currentScreen === 'home' && (
           <HomeScreen
            assistantState={assistantState}
            onOrbClick={handleOrbClick}
            latestMessage={latestMessage}
            latestUserMessage={latestUserMessage}
            isSpeaking={assistantState === 'speaking'}
            onToggleSpeech={handleToggleSpeechLatest}
            onSendMessage={handleSendMessage}
            isListening={assistantState === 'listening'}
            onToggleMic={handleToggleMic}
            settings={settings}
            onNavigate={setCurrentScreen}
            onOpenNotes={() => setIsNotesOpen(true)}
            onOpenReminders={() => setIsRemindersOpen(true)}
            onConfirmAction={handleConfirmAction}
            onCancelAction={handleCancelAction}
            notesCount={notes.length}
            remindersCount={reminders.filter((r) => !r.completed).length}
            recognizedSpeech={recognizedSpeech}
            liveTranscript={liveTranscript}
            onClearRecognizedSpeech={() => setRecognizedSpeech('')}
          />
        )}

        {currentScreen === 'chat' && (
          <ChatScreen
            messages={messages}
            assistantState={assistantState}
            isListening={assistantState === 'listening'}
            onSendMessage={handleSendMessage}
            onToggleMic={handleToggleMic}
            onClearHistory={handleClearHistory}
            onConfirmAction={handleConfirmAction}
            onCancelAction={handleCancelAction}
            settings={settings}
            recognizedSpeech={recognizedSpeech}
            liveTranscript={liveTranscript}
            onClearRecognizedSpeech={() => setRecognizedSpeech('')}
          />
        )}

        {currentScreen === 'commands' && (
          <CommandsScreen
            onExecuteCommand={(cmd) => {
              setCurrentScreen('home');
              handleSendMessage(cmd);
            }}
            soundEffectsEnabled={settings.soundEffects}
          />
        )}

        {currentScreen === 'history' && (
          <HistoryScreen
            messages={messages}
            onExecuteCommand={(cmd) => {
              setCurrentScreen('home');
              handleSendMessage(cmd);
            }}
            onClearHistory={handleClearHistory}
            soundEffectsEnabled={settings.soundEffects}
          />
        )}

        {currentScreen === 'settings' && (
          <SettingsScreen
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onResetAllData={handleResetAllData}
          />
        )}
      </main>

      {/* Modals for Notes and Reminders */}
      <NotesModal
        isOpen={isNotesOpen}
        onClose={() => setIsNotesOpen(false)}
        notes={notes}
        onSaveNotes={handleSaveNotes}
        soundEffectsEnabled={settings.soundEffects}
      />

      <RemindersModal
        isOpen={isRemindersOpen}
        onClose={() => setIsRemindersOpen(false)}
        reminders={reminders}
        onSaveReminders={handleSaveReminders}
        soundEffectsEnabled={settings.soundEffects}
      />

      {/* Bottom Navigation Bar */}
      <BottomNav
        currentScreen={currentScreen}
        onNavigate={setCurrentScreen}
        soundEffectsEnabled={settings.soundEffects}
      />
    </div>
  );
}
