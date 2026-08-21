import { ActionDebugInfo, AppSettings, CustomRoutine, Message, Note, Reminder } from '../types';

const SETTINGS_KEY = 'jarvis_settings_v2';
const NOTES_KEY = 'jarvis_notes_v2';
const REMINDERS_KEY = 'jarvis_reminders_v2';
const ROUTINES_KEY = 'jarvis_routines_v2';
const HISTORY_KEY = 'jarvis_history_v2';
const DEBUG_ACTION_KEY = 'jarvis_debug_action_v2';

export const defaultSettings: AppSettings = {
  voiceOutput: true,
  voicePitch: 0.95,
  voiceRate: 1.0,
  voiceVolume: 1.0,
  preferredVoiceName: '',
  soundEffects: true,
  assistantName: 'JARVIS',
  userTitle: 'Sir',
  haptics: true,
  autoListenAfterSpeech: false,
  autoSubmitVoice: true,
  silenceTimeoutMs: 1200,
  themeGlow: 'cyan',
  notificationsEnabled: true,
};

export const defaultRoutines: CustomRoutine[] = [
  {
    id: 'routine-study',
    name: 'Study Routine',
    icon: 'BookOpen',
    description: 'Activates focus mode, sets a 25-minute Pomodoro study timer, and prepares study notes.',
    steps: [
      'Set 25-minute focus countdown timer',
      'Create or open "Study Session Log" note',
      'Display focus protocol guidance',
    ],
  },
  {
    id: 'routine-morning',
    name: 'Morning Protocol',
    icon: 'Sun',
    description: 'Provides daily briefing, checks active reminders, and reports system status.',
    steps: [
      'Greet user with tailored title',
      'Summarize pending tasks and reminders',
      'Run environmental diagnostics',
    ],
  },
  {
    id: 'routine-system-check',
    name: 'System Diagnostics',
    icon: 'Activity',
    description: 'Performs full hardware, battery, audio link, and latency diagnostics.',
    steps: [
      'Check Web Speech API status',
      'Inspect battery level & power source',
      'Measure server latency & quantum sync',
    ],
  },
];

export const defaultNotes: Note[] = [
  {
    id: 'note-1',
    title: 'Project Ideas & Next Steps',
    content: '1. Neural architecture upgrades\n2. Android native bridge integration\n3. Biometric telemetry sync',
    category: 'Architecture',
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 24).toISOString(),
  },
];

export const defaultReminders: Reminder[] = [
  {
    id: 'rem-1',
    title: 'Review C pointers and memory allocation',
    timeStr: 'Today at 7:00 PM',
    completed: false,
    createdAt: new Date().toISOString(),
  },
];

export const storageService = {
  getSettings(): AppSettings {
    try {
      const data = localStorage.getItem(SETTINGS_KEY);
      return data ? { ...defaultSettings, ...JSON.parse(data) } : defaultSettings;
    } catch {
      return defaultSettings;
    }
  },

  saveSettings(settings: AppSettings) {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (e) {
      console.warn('Storage saveSettings error:', e);
    }
  },

  getNotes(): Note[] {
    try {
      const data = localStorage.getItem(NOTES_KEY);
      return data ? JSON.parse(data) : defaultNotes;
    } catch {
      return defaultNotes;
    }
  },

  saveNotes(notes: Note[]) {
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
    } catch (e) {}
  },

  addNote(note: Note): Note[] {
    const notes = [note, ...this.getNotes()];
    this.saveNotes(notes);
    return notes;
  },

  updateNote(id: string, updates: Partial<Note>): Note[] {
    const notes = this.getNotes().map((n) =>
      n.id === id ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n
    );
    this.saveNotes(notes);
    return notes;
  },

  deleteNote(id: string): Note[] {
    const notes = this.getNotes().filter((n) => n.id !== id);
    this.saveNotes(notes);
    return notes;
  },

  clearAllNotes(): Note[] {
    this.saveNotes([]);
    return [];
  },

  getReminders(): Reminder[] {
    try {
      const data = localStorage.getItem(REMINDERS_KEY);
      return data ? JSON.parse(data) : defaultReminders;
    } catch {
      return defaultReminders;
    }
  },

  saveReminders(reminders: Reminder[]) {
    try {
      localStorage.setItem(REMINDERS_KEY, JSON.stringify(reminders));
    } catch (e) {}
  },

  addReminder(reminder: Reminder): Reminder[] {
    const reminders = [reminder, ...this.getReminders()];
    this.saveReminders(reminders);
    return reminders;
  },

  deleteReminder(id: string): Reminder[] {
    const reminders = this.getReminders().filter((r) => r.id !== id);
    this.saveReminders(reminders);
    return reminders;
  },

  clearAllReminders(): Reminder[] {
    this.saveReminders([]);
    return [];
  },

  getRoutines(): CustomRoutine[] {
    try {
      const data = localStorage.getItem(ROUTINES_KEY);
      return data ? JSON.parse(data) : defaultRoutines;
    } catch {
      return defaultRoutines;
    }
  },

  saveRoutines(routines: CustomRoutine[]) {
    try {
      localStorage.setItem(ROUTINES_KEY, JSON.stringify(routines));
    } catch (e) {}
  },

  getHistory(): Message[] {
    try {
      const data = localStorage.getItem(HISTORY_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  saveHistory(messages: Message[]) {
    try {
      // Keep last 100 messages
      const trimmed = messages.slice(-100);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
    } catch (e) {}
  },

  clearHistory() {
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch (e) {}
  },

  getLastDebugAction(): ActionDebugInfo {
    try {
      const data = localStorage.getItem(DEBUG_ACTION_KEY);
      if (data) return JSON.parse(data);
    } catch {}
    return {
      command: 'Jarvis, system standby',
      action: 'local_action',
      target: 'system_core',
      status: 'nominal',
      timestamp: new Date().toISOString(),
    };
  },

  saveLastDebugAction(debugInfo: ActionDebugInfo) {
    try {
      localStorage.setItem(DEBUG_ACTION_KEY, JSON.stringify(debugInfo));
    } catch (e) {}
  },
};
