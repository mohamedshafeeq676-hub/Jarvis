import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Settings,
  Volume2,
  Mic,
  Sliders,
  User,
  Cpu,
  Palette,
  Shield,
  RotateCcw,
  Sparkles,
  Check,
  Zap,
  Square,
  Wand2,
  Smartphone,
  Terminal,
  Activity,
  Radio,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { ActionDebugInfo, AppSettings } from '../../types';
import { speechService } from '../../services/speechService';
import { soundEffects } from '../../services/soundEffects';
import { androidBridgeService } from '../../services/androidBridge';
import { storageService } from '../../services/storageService';

interface SettingsScreenProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onResetAllData: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  onUpdateSettings,
  onResetAllData,
}) => {
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [testSpeechActive, setTestSpeechActive] = useState(false);
  const [micPermission, setMicPermission] = useState<'granted' | 'denied' | 'prompt' | 'unsupported'>('prompt');
  const [debugInfo, setDebugInfo] = useState<ActionDebugInfo>(() => storageService.getLastDebugAction());
  const [isBridgeConnected, setIsBridgeConnected] = useState<boolean>(false);

  useEffect(() => {
    const updateVoices = () => {
      const voices = speechService.getAvailableVoices();
      setAvailableVoices(voices);
    };

    updateVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }

    const checkMic = async () => {
      const status = await speechService.getMicrophonePermissionState();
      setMicPermission(status);
    };
    checkMic();

    setIsBridgeConnected(androidBridgeService.isConnected());
    setDebugInfo(storageService.getLastDebugAction());

    const interval = setInterval(() => {
      setDebugInfo(storageService.getLastDebugAction());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleRequestMicPermission = () => {
    if (speechService.isSpeechRecognitionSupported()) {
      speechService.startListening({
        onStart: () => {
          setMicPermission('granted');
          setTimeout(() => speechService.stopListening(), 500);
        },
        onFinalResult: () => {},
        onError: (err) => {
          if (err.includes('denied') || err.includes('not-allowed')) {
            setMicPermission('denied');
          }
        },
      });
    }
  };

  const handleTestVoice = () => {
    if (testSpeechActive) {
      speechService.stopSpeaking();
      setTestSpeechActive(false);
      return;
    }

    soundEffects.playActivation(settings.soundEffects);
    setTestSpeechActive(true);
    speechService.speak(
      `Audio calibration sequence initiated, ${settings.userTitle}. ${settings.assistantName} vocal output matrix is operational and configured to optimal cadence.`,
      {
        rate: settings.voiceRate,
        pitch: settings.voicePitch,
        volume: settings.voiceVolume ?? 1.0,
        preferredVoiceName: settings.preferredVoiceName,
        onEnd: () => setTestSpeechActive(false),
        onError: () => setTestSpeechActive(false),
      }
    );
  };

  const handleApplyJarvisPreset = () => {
    soundEffects.playSuccess(settings.soundEffects);
    const recommended = speechService.getRecommendedVoice();
    onUpdateSettings({
      voiceOutput: true,
      voiceRate: 1.0,
      voicePitch: 0.95,
      voiceVolume: 1.0,
      preferredVoiceName: recommended ? recommended.name : '',
    });
  };

  const themeOptions: Array<{ id: 'cyan' | 'blue' | 'emerald' | 'amber' | 'violet'; label: string; color: string }> = [
    { id: 'cyan', label: 'Quantum Cyan', color: 'bg-cyan-400' },
    { id: 'blue', label: 'Cobalt Prime', color: 'bg-blue-500' },
    { id: 'emerald', label: 'Matrix Emerald', color: 'bg-emerald-400' },
    { id: 'amber', label: 'Arc Amber', color: 'bg-amber-400' },
    { id: 'violet', label: 'Nebula Violet', color: 'bg-violet-400' },
  ];

  const silenceTimeoutOptions = [
    { label: 'Fast (800ms)', value: 800 },
    { label: 'Standard (1200ms)', value: 1200 },
    { label: 'Relaxed (1500ms)', value: 1500 },
    { label: 'Long (2000ms)', value: 2000 },
  ];

  const bridgeCapabilities = androidBridgeService.getCapabilities();

  return (
    <div className="flex-1 overflow-y-auto p-4 max-w-2xl mx-auto w-full pb-24 font-sans space-y-5">
      {/* Title */}
      <div>
        <h2 className="font-cyber font-light tracking-[0.2em] text-lg text-cyan-300 flex items-center gap-2">
          <Sliders className="w-5 h-5 text-cyan-400" />
          <span>System & Neural Configuration</span>
        </h2>
        <p className="text-xs text-white/40 mt-0.5">
          Hands-free voice mode, Android bridge telemetry, and neural synthesis parameters.
        </p>
      </div>

      {/* 1. Hands-Free Voice Mode */}
      <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-5 shadow-2xl backdrop-blur-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Mic className="w-4 h-4 text-emerald-400" />
            <h3 className="font-cyber tracking-wider font-semibold text-sm text-emerald-300">
              Voice Mode & Hands-Free Interaction
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-white/50">
              {settings.autoSubmitVoice !== false ? 'HANDS-FREE ON' : 'MANUAL REVIEW'}
            </span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.autoSubmitVoice !== false}
                onChange={(e) => onUpdateSettings({ autoSubmitVoice: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-300 peer-checked:after:bg-slate-950 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-400"></div>
            </label>
          </div>
        </div>

        <p className="text-xs text-white/60">
          When hands-free voice mode is active, commands automatically transmit as soon as you stop speaking without requiring a manual Transmit button press.
        </p>

        {/* Silence Timeout Setting */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-mono text-white/70 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              <span>Silence Timeout (End of Speech Detection)</span>
            </label>
            <span className="text-xs font-mono text-cyan-400 font-semibold">
              {settings.silenceTimeoutMs || 1200} ms
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {silenceTimeoutOptions.map((opt) => {
              const isSelected = (settings.silenceTimeoutMs || 1200) === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    soundEffects.playClick(settings.soundEffects);
                    onUpdateSettings({ silenceTimeoutMs: opt.value });
                  }}
                  className={`py-2 px-2.5 rounded-xl border text-[11px] font-mono transition-all text-center ${
                    isSelected
                      ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300 font-semibold'
                      : 'bg-white/5 border-white/10 text-white/50 hover:border-white/20'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Android Bridge Telemetry */}
      <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-5 shadow-2xl backdrop-blur-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-cyan-400" />
            <h3 className="font-cyber tracking-wider font-semibold text-sm text-cyan-200">
              Android Bridge
            </h3>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono tracking-wider font-semibold bg-amber-500/10 border-amber-500/30 text-amber-300">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            <span>{isBridgeConnected ? 'CONNECTED' : 'NOT CONNECTED'}</span>
          </div>
        </div>

        <p className="text-xs text-white/60 leading-relaxed">
          Browser sandbox mode is active. In this environment, native device actions (such as native app launching, Android system settings, and camera flashlight) safely and honestly report <code className="text-cyan-300 bg-white/5 px-1 py-0.5 rounded">requires_android_bridge</code> rather than falsifying execution.
        </p>

        {/* Capabilities Matrix */}
        <div className="space-y-2">
          <span className="text-[11px] font-mono text-white/40 tracking-wider block">
            BRIDGE CAPABILITIES MATRIX
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {bridgeCapabilities.map((cap) => (
              <div
                key={cap.id}
                className="bg-white/5 border border-white/10 rounded-xl p-2.5 flex items-start justify-between gap-2"
              >
                <div>
                  <span className="text-xs font-semibold text-white/80 block">{cap.name}</span>
                  <span className="text-[10px] text-white/40 block mt-0.5">{cap.description}</span>
                </div>
                <span
                  className={`text-[9px] font-mono px-2 py-0.5 rounded-full border shrink-0 ${
                    cap.available
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                      : 'bg-white/5 text-white/40 border-white/10'
                  }`}
                >
                  {cap.available ? 'AVAILABLE' : 'UNAVAILABLE'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Developer Action Debugger */}
      <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-5 shadow-2xl backdrop-blur-xl space-y-3.5">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-cyan-400" />
            <h3 className="font-cyber tracking-wider font-semibold text-sm text-cyan-200">
              Developer Action Debugger
            </h3>
          </div>
          <span className="text-[10px] font-mono text-white/40">LIVE ROUTER TELEMETRY</span>
        </div>

        <div className="bg-black/60 border border-white/10 rounded-xl p-3.5 font-mono text-xs space-y-2">
          <div className="grid grid-cols-3 gap-1 border-b border-white/10 pb-2">
            <span className="text-white/40 text-[10px]">LAST COMMAND:</span>
            <span className="text-cyan-300 col-span-2 truncate font-semibold">
              {debugInfo.command || 'None'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1 border-b border-white/10 pb-2">
            <span className="text-white/40 text-[10px]">LAST ACTION:</span>
            <span className="text-emerald-400 col-span-2 font-semibold">
              {debugInfo.action || 'None'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1 border-b border-white/10 pb-2">
            <span className="text-white/40 text-[10px]">TARGET:</span>
            <span className="text-amber-300 col-span-2 font-semibold">
              {debugInfo.target || 'None'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1">
            <span className="text-white/40 text-[10px]">STATUS:</span>
            <span
              className={`col-span-2 font-semibold ${
                debugInfo.status === 'requires_android_bridge'
                  ? 'text-amber-400'
                  : debugInfo.status === 'executed'
                  ? 'text-emerald-400'
                  : 'text-cyan-400'
              }`}
            >
              {debugInfo.status || 'STANDBY'}
            </span>
          </div>
        </div>
      </div>

      {/* 4. Vocal Synthesis Settings */}
      <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-5 shadow-2xl backdrop-blur-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-cyan-400" />
            <h3 className="font-cyber tracking-wider font-semibold text-sm text-cyan-200">
              JARVIS Voice Settings
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-white/50">
              {settings.voiceOutput ? 'VOICE ENABLED' : 'MUTED'}
            </span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.voiceOutput}
                onChange={(e) => onUpdateSettings({ voiceOutput: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-300 peer-checked:after:bg-slate-950 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-400"></div>
            </label>
          </div>
        </div>

        {settings.voiceOutput ? (
          <div className="space-y-4">
            {/* Preferred Voice Select */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-mono text-white/70 block">
                  Synthetic Voice Matrix ({availableVoices.length} detected on device)
                </label>
                <button
                  type="button"
                  onClick={handleApplyJarvisPreset}
                  className="flex items-center gap-1 text-[11px] font-mono text-cyan-400 hover:text-cyan-300 underline underline-offset-2 transition-colors"
                >
                  <Wand2 className="w-3 h-3" />
                  <span>Load JARVIS Preset</span>
                </button>
              </div>

              {availableVoices.length > 0 ? (
                <select
                  value={settings.preferredVoiceName}
                  onChange={(e) => onUpdateSettings({ preferredVoiceName: e.target.value })}
                  className="w-full bg-[#050505] border border-white/15 rounded-xl px-3 py-2 text-xs text-white/90 focus:outline-none focus:border-cyan-400 font-sans"
                >
                  <option value="">Auto (Default: Calm / British Accent if available)</option>
                  {availableVoices.map((v, i) => (
                    <option key={i} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              ) : (
                <div className="p-2.5 bg-white/5 border border-white/10 rounded-xl text-xs text-white/40 font-mono">
                  Detecting system voices from device SpeechSynthesis API...
                </div>
              )}
            </div>

            {/* Speech Rate Slider */}
            <div>
              <div className="flex justify-between text-xs font-mono text-white/60 mb-1">
                <span>Speech Rate (Speed)</span>
                <span className="text-cyan-400 font-semibold">{settings.voiceRate}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.05"
                value={settings.voiceRate}
                onChange={(e) => onUpdateSettings({ voiceRate: parseFloat(e.target.value) })}
                className="w-full accent-cyan-400 bg-white/10 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            {/* Speech Pitch Slider */}
            <div>
              <div className="flex justify-between text-xs font-mono text-white/60 mb-1">
                <span>Pitch (Tone Depth)</span>
                <span className="text-cyan-400 font-semibold">{settings.voicePitch}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="1.5"
                step="0.05"
                value={settings.voicePitch}
                onChange={(e) => onUpdateSettings({ voicePitch: parseFloat(e.target.value) })}
                className="w-full accent-cyan-400 bg-white/10 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            {/* Speech Volume Slider */}
            <div>
              <div className="flex justify-between text-xs font-mono text-white/60 mb-1">
                <span>Output Volume</span>
                <span className="text-cyan-400 font-semibold">{Math.round((settings.voiceVolume ?? 1.0) * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="1.0"
                step="0.05"
                value={settings.voiceVolume ?? 1.0}
                onChange={(e) => onUpdateSettings({ voiceVolume: parseFloat(e.target.value) })}
                className="w-full accent-cyan-400 bg-white/10 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            {/* Test Voice Button */}
            <div className="pt-1 flex gap-2">
              <button
                type="button"
                onClick={handleTestVoice}
                className={`flex-1 py-2.5 rounded-full border text-xs font-mono flex items-center justify-center gap-2 transition-all ${
                  testSpeechActive
                    ? 'bg-rose-500/20 border-rose-400/40 text-rose-200'
                    : 'bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-400/30 text-cyan-200'
                }`}
              >
                {testSpeechActive ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-rose-300" />
                    <span>Stop Speech Test</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Test Voice</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-white/40 italic">
            Spoken responses are currently muted. Responses will be displayed in text only.
          </p>
        )}
      </div>

      {/* 5. Identity & Call Signs */}
      <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-5 shadow-2xl backdrop-blur-xl space-y-3.5">
        <div className="flex items-center gap-2 pb-3 border-b border-white/10">
          <User className="w-4 h-4 text-cyan-400" />
          <h3 className="font-cyber tracking-wider font-semibold text-sm text-cyan-200">
            Identity & Persona Call Signs
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-mono text-white/60 block mb-1">
              Assistant Name
            </label>
            <select
              value={settings.assistantName}
              onChange={(e) => onUpdateSettings({ assistantName: e.target.value })}
              className="w-full bg-[#050505] border border-white/15 rounded-xl px-3 py-2 text-xs text-white/90 focus:outline-none focus:border-cyan-400 font-sans"
            >
              <option value="JARVIS">JARVIS</option>
              <option value="FRIDAY">FRIDAY</option>
              <option value="EDITH">EDITH</option>
              <option value="VERONICA">VERONICA</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-mono text-white/60 block mb-1">
              User Salutation / Title
            </label>
            <select
              value={settings.userTitle}
              onChange={(e) => onUpdateSettings({ userTitle: e.target.value })}
              className="w-full bg-[#050505] border border-white/15 rounded-xl px-3 py-2 text-xs text-white/90 focus:outline-none focus:border-cyan-400 font-sans"
            >
              <option value="Sir">Sir</option>
              <option value="Ma'am">Ma'am</option>
              <option value="Boss">Boss</option>
              <option value="Captain">Captain</option>
              <option value="Doctor">Doctor</option>
              <option value="Commander">Commander</option>
            </select>
          </div>
        </div>
      </div>

      {/* 6. Theme & Reactor Glow */}
      <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-5 shadow-2xl backdrop-blur-xl space-y-3">
        <div className="flex items-center gap-2 pb-3 border-b border-white/10">
          <Palette className="w-4 h-4 text-cyan-400" />
          <h3 className="font-cyber tracking-wider font-semibold text-sm text-cyan-200">
            Reactor Core Theme Aura
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {themeOptions.map((th) => {
            const isSelected = settings.themeGlow === th.id;
            return (
              <button
                key={th.id}
                onClick={() => {
                  soundEffects.playClick(settings.soundEffects);
                  onUpdateSettings({ themeGlow: th.id });
                }}
                className={`flex items-center gap-2 p-2.5 rounded-full border text-xs font-mono transition-all ${
                  isSelected
                    ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200'
                    : 'bg-white/5 border-white/10 text-white/50 hover:border-white/20'
                }`}
              >
                <div className={`w-3.5 h-3.5 rounded-full ${th.color} shadow-sm`} />
                <span className="truncate">{th.label}</span>
                {isSelected && <Check className="w-3 h-3 text-cyan-400 ml-auto" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 7. Audio & Haptics */}
      <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-5 shadow-2xl backdrop-blur-xl space-y-3">
        <div className="flex items-center gap-2 pb-3 border-b border-white/10">
          <Zap className="w-4 h-4 text-cyan-400" />
          <h3 className="font-cyber tracking-wider font-semibold text-sm text-cyan-200">
            HUD Audio & Tactile Feedback
          </h3>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-white/90">HUD Synthesizer Sound Effects</p>
            <p className="text-[11px] text-white/40">Futuristic activation chimes and feedback beeps</p>
          </div>
          <input
            type="checkbox"
            checked={settings.soundEffects}
            onChange={(e) => onUpdateSettings({ soundEffects: e.target.checked })}
            className="w-4 h-4 accent-cyan-400"
          />
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/10">
          <div>
            <p className="text-xs font-medium text-white/90">Haptic Vibration Pulses</p>
            <p className="text-[11px] text-white/40">Tactile motor response on mobile interactions</p>
          </div>
          <input
            type="checkbox"
            checked={settings.haptics}
            onChange={(e) => onUpdateSettings({ haptics: e.target.checked })}
            className="w-4 h-4 accent-cyan-400"
          />
        </div>
      </div>

      {/* 8. Diagnostics & System Telemetry */}
      <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-5 shadow-2xl backdrop-blur-xl space-y-3">
        <div className="flex items-center gap-2 pb-3 border-b border-white/10">
          <Shield className="w-4 h-4 text-cyan-400" />
          <h3 className="font-cyber tracking-wider font-semibold text-sm text-cyan-200">
            Technical Subsystem Telemetry & Status
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
          <div className="bg-white/5 p-2.5 rounded-xl border border-white/10 flex items-center justify-between">
            <div>
              <span className="text-white/40 block text-[9px] tracking-wider">VOICE INPUT</span>
              <span className={speechService.isSpeechRecognitionSupported() ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                {speechService.isSpeechRecognitionSupported() ? 'AVAILABLE' : 'UNAVAILABLE'}
              </span>
            </div>
            <span className="text-[10px] text-white/30">Web Speech API</span>
          </div>

          <div className="bg-white/5 p-2.5 rounded-xl border border-white/10 flex items-center justify-between">
            <div>
              <span className="text-white/40 block text-[9px] tracking-wider">SPEECH OUTPUT</span>
              <span className={speechService.isSpeechSynthesisSupported() ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                {speechService.isSpeechSynthesisSupported() ? 'AVAILABLE' : 'UNAVAILABLE'}
              </span>
            </div>
            <span className="text-[10px] text-white/30">SpeechSynthesis</span>
          </div>

          <div className="bg-white/5 p-2.5 rounded-xl border border-white/10 flex items-center justify-between sm:col-span-2">
            <div>
              <span className="text-white/40 block text-[9px] tracking-wider">MICROPHONE ACCESS</span>
              <span
                className={
                  micPermission === 'granted'
                    ? 'text-emerald-400 font-semibold'
                    : micPermission === 'denied'
                    ? 'text-rose-400 font-semibold'
                    : 'text-amber-400 font-semibold'
                }
              >
                {micPermission === 'granted'
                  ? 'PERMISSION GRANTED'
                  : micPermission === 'denied'
                  ? 'PERMISSION DENIED'
                  : 'PROMPT / STANDBY'}
              </span>
            </div>
            {micPermission !== 'granted' && speechService.isSpeechRecognitionSupported() && (
              <button
                type="button"
                onClick={handleRequestMicPermission}
                className="px-2.5 py-1 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-400/30 rounded-lg text-[10px] text-cyan-300 transition-colors"
              >
                Test Permission
              </button>
            )}
          </div>

          <div className="bg-white/5 p-2.5 rounded-xl border border-white/10">
            <span className="text-white/40 block text-[9px] tracking-wider">AI COGNITIVE ENGINE</span>
            <span className="text-cyan-300 font-semibold">Gemini 2.5 Flash</span>
          </div>

          <div className="bg-white/5 p-2.5 rounded-xl border border-white/10">
            <span className="text-white/40 block text-[9px] tracking-wider">LOCAL DATA VAULT</span>
            <span className="text-emerald-400 font-semibold">LOCAL ENCRYPTED</span>
          </div>
        </div>
      </div>

      {/* 9. Factory Reset */}
      <div className="pt-2">
        <button
          onClick={() => {
            if (confirm('Reset all JARVIS settings, notes, reminders, and conversation logs?')) {
              onResetAllData();
            }
          }}
          className="w-full py-3 rounded-full bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-mono flex items-center justify-center gap-2 transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Factory Reset All Local Data</span>
        </button>
      </div>
    </div>
  );
};
