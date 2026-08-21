import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX, Settings, Cpu, ShieldCheck, Battery, Zap } from 'lucide-react';
import { AppSettings, AssistantState, NavScreen } from '../types';
import { soundEffects } from '../services/soundEffects';

interface HeaderProps {
  settings: AppSettings;
  assistantState: AssistantState;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onNavigate: (screen: NavScreen) => void;
  currentScreen: NavScreen;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  assistantState,
  onUpdateSettings,
  onNavigate,
  currentScreen,
}) => {
  const [timeStr, setTimeStr] = useState<string>('');
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [isCharging, setIsCharging] = useState<boolean>(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);

    // Battery API check
    if (typeof navigator !== 'undefined' && 'getBattery' in navigator) {
      (navigator as any).getBattery().then((battery: any) => {
        setBatteryLevel(Math.round(battery.level * 100));
        setIsCharging(battery.charging);

        battery.addEventListener('levelchange', () => {
          setBatteryLevel(Math.round(battery.level * 100));
        });
        battery.addEventListener('chargingchange', () => {
          setIsCharging(battery.charging);
        });
      }).catch(() => {});
    }

    return () => clearInterval(interval);
  }, []);

  const toggleSound = () => {
    const next = !settings.soundEffects;
    onUpdateSettings({ soundEffects: next });
    if (next) {
      soundEffects.playClick(true);
    }
  };

  return (
    <header className="sticky top-0 z-30 w-full bg-[#050505]/90 backdrop-blur-xl border-b border-white/10 px-4 py-3 flex items-center justify-between transition-all">
      {/* Brand & Status */}
      <div className="flex items-center gap-2.5">
        <button
          onClick={() => {
            soundEffects.playClick(settings.soundEffects);
            onNavigate('home');
          }}
          className="flex items-center gap-2.5 group text-left"
        >
          <div className="relative w-8 h-8 rounded-xl bg-white/5 border border-cyan-400/40 flex items-center justify-center glow-cyan-sm overflow-hidden">
            <Cpu className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
            <div className="absolute inset-0 bg-cyan-400/10 animate-pulse pointer-events-none" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-cyber font-light tracking-[0.25em] text-base text-cyan-400 drop-shadow-[0_0_12px_rgba(6,182,212,0.6)]">
                {settings.assistantName}
              </span>
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-cyan-300">
                v2.5
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-mono text-white/40">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
              <span className="text-emerald-400 font-semibold tracking-wider">ONLINE</span>
              <span className="text-white/20">|</span>
              <span className="text-white/60 tracking-wider">{timeStr}</span>
            </div>
          </div>
        </button>
      </div>

      {/* Right Actions & Telemetry */}
      <div className="flex items-center gap-2">
        {batteryLevel !== null && (
          <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-mono tracking-wider text-cyan-300 bg-white/5 border border-white/10 px-2.5 py-1 rounded-full">
            {isCharging ? <Zap className="w-3 h-3 text-amber-400 animate-pulse" /> : <Battery className="w-3 h-3 text-cyan-400" />}
            <span>{batteryLevel}%</span>
          </div>
        )}

        <button
          onClick={toggleSound}
          title={settings.soundEffects ? 'Mute HUD Sound Effects' : 'Unmute HUD Sound Effects'}
          className={`p-2 rounded-xl border transition-all ${
            settings.soundEffects
              ? 'bg-white/5 border-cyan-500/30 text-cyan-300 hover:border-cyan-400/60'
              : 'bg-white/[0.02] border-white/10 text-white/30 hover:text-white/60'
          }`}
        >
          {settings.soundEffects ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        <button
          onClick={() => {
            soundEffects.playClick(settings.soundEffects);
            onNavigate(currentScreen === 'settings' ? 'home' : 'settings');
          }}
          className={`p-2 rounded-xl border transition-all ${
            currentScreen === 'settings'
              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 glow-cyan-sm'
              : 'bg-white/5 border-white/10 text-white/70 hover:border-cyan-500/40 hover:text-cyan-200'
          }`}
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
