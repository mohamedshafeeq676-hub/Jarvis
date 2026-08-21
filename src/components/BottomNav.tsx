import React from 'react';
import { Home, MessageSquare, Terminal, History, Settings } from 'lucide-react';
import { NavScreen } from '../types';
import { soundEffects } from '../services/soundEffects';

interface BottomNavProps {
  currentScreen: NavScreen;
  onNavigate: (screen: NavScreen) => void;
  soundEffectsEnabled: boolean;
  unreadCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentScreen,
  onNavigate,
  soundEffectsEnabled,
}) => {
  const tabs: Array<{ id: NavScreen; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'home', label: 'Reactor', icon: Home },
    { id: 'chat', label: 'Dialogue', icon: MessageSquare },
    { id: 'commands', label: 'Matrix', icon: Terminal },
    { id: 'history', label: 'Logs', icon: History },
    { id: 'settings', label: 'Config', icon: Settings },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#050505]/90 backdrop-blur-2xl border-t border-white/10 px-2 py-2 flex items-center justify-around max-w-lg mx-auto select-none">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = currentScreen === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => {
              soundEffects.playClick(soundEffectsEnabled);
              onNavigate(tab.id);
            }}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-2xl transition-all duration-200 min-w-[56px] relative ${
              isActive
                ? 'text-cyan-400'
                : 'text-white/40 hover:text-white/70'
            }`}
          >
            {/* Active Glow Pill Indicator */}
            {isActive && (
              <div className="absolute -top-2 w-8 h-[2px] bg-cyan-400 rounded-full glow-cyan-artistic shadow-[0_0_10px_#22d3ee]" />
            )}

            <div
              className={`p-1 rounded-xl transition-transform ${
                isActive ? 'scale-110 bg-cyan-500/15 glow-cyan-sm' : ''
              }`}
            >
              <Icon className="w-4 h-4" />
            </div>

            <span className={`text-[10px] font-mono tracking-widest mt-0.5 ${isActive ? 'font-bold text-cyan-400' : 'font-medium'}`}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
