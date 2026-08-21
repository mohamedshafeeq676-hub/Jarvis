export type AssistantState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'executing'
  | 'completed'
  | 'speaking'
  | 'error';

export type CommandCategory =
  | 'conversation'
  | 'calculation'
  | 'search'
  | 'notes'
  | 'reminders'
  | 'device_action'
  | 'automation'
  | 'apps';

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ActionConfirmation {
  actionId: string;
  actionType: 'delete_all_notes' | 'delete_all_reminders' | 'clear_history' | 'delete_note' | 'factory_reset';
  prompt: string;
  itemCount?: number;
  payload?: any;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  category?: CommandCategory;
  actionData?: any;
  sources?: GroundingSource[];
  isVoiceInput?: boolean;
  confirmation?: ActionConfirmation;
  status?: 'executing' | 'completed' | 'error';
}

export interface Note {
  id: string;
  title: string;
  content: string;
  category?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  title: string;
  timeStr: string;
  dateTime?: string;
  completed: boolean;
  createdAt: string;
  notifyOnDue?: boolean;
}

export interface CustomRoutine {
  id: string;
  name: string;
  icon: string;
  description: string;
  steps: string[];
}

export interface AppSettings {
  voiceOutput: boolean;
  voicePitch: number;
  voiceRate: number;
  voiceVolume: number;
  preferredVoiceName: string;
  soundEffects: boolean;
  assistantName: string;
  userTitle: string;
  haptics: boolean;
  autoListenAfterSpeech: boolean;
  autoSubmitVoice: boolean;
  silenceTimeoutMs: number;
  themeGlow: 'cyan' | 'blue' | 'emerald' | 'amber' | 'violet';
  notificationsEnabled: boolean;
}

export interface ActionDebugInfo {
  command: string;
  action: string;
  target: string;
  status: string;
  timestamp: string;
  parameters?: Record<string, any>;
}

export type NavScreen = 'home' | 'chat' | 'commands' | 'history' | 'settings';

export interface SystemTelemetry {
  cpuLoad: number;
  memoryUsage: string;
  batteryLevel: number | null;
  isCharging: boolean | null;
  quantumSync: number;
  pingMs: number;
  status: 'ONLINE' | 'STANDBY' | 'PROCESSING' | 'AUDIO_LINK' | 'ERROR';
}

