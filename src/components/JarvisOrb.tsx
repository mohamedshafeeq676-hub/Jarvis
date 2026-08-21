import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AssistantState } from '../types';
import { Mic, Volume2, Sparkles, Activity, AlertTriangle, Cpu, CheckCircle2 } from 'lucide-react';

interface JarvisOrbProps {
  state: AssistantState;
  onOrbClick?: () => void;
  audioLevel?: number; // 0 to 1 for reactive speaking/listening pulse
  themeGlow?: 'cyan' | 'blue' | 'emerald' | 'amber' | 'violet';
}

export const JarvisOrb: React.FC<JarvisOrbProps> = ({
  state,
  onOrbClick,
  audioLevel = 0.5,
  themeGlow = 'cyan',
}) => {
  const [pulsePhase, setPulsePhase] = useState<number>(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPulsePhase((prev) => (prev + 1) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  // Theme color mapping
  const colorMap = {
    cyan: {
      primary: '#00f0ff',
      secondary: '#0284c7',
      glowClass: 'glow-cyan',
      textClass: 'text-cyan-400',
      borderClass: 'border-cyan-400',
      bgClass: 'bg-cyan-500/20',
    },
    blue: {
      primary: '#3b82f6',
      secondary: '#1d4ed8',
      glowClass: 'glow-blue',
      textClass: 'text-blue-400',
      borderClass: 'border-blue-400',
      bgClass: 'bg-blue-500/20',
    },
    emerald: {
      primary: '#10b981',
      secondary: '#047857',
      glowClass: 'glow-emerald',
      textClass: 'text-emerald-400',
      borderClass: 'border-emerald-400',
      bgClass: 'bg-emerald-500/20',
    },
    amber: {
      primary: '#f59e0b',
      secondary: '#b45309',
      glowClass: 'glow-amber',
      textClass: 'text-amber-400',
      borderClass: 'border-amber-400',
      bgClass: 'bg-amber-500/20',
    },
    violet: {
      primary: '#a855f7',
      secondary: '#7e22ce',
      glowClass: 'glow-violet',
      textClass: 'text-violet-400',
      borderClass: 'border-violet-400',
      bgClass: 'bg-violet-500/20',
    },
  }[themeGlow];

  // Dynamic state configurations
  const stateConfig = {
    idle: {
      label: 'STANDBY // SYSTEM READY',
      sublabel: 'Tap reactor or mic to activate voice',
      coreColor: colorMap.primary,
      ringSpeed: 20, // seconds per revolution
      pulseScale: [1, 1.05, 1],
      glowIntensity: '0.4',
      badgeIcon: Sparkles,
      statusColor: 'text-cyan-400',
    },
    listening: {
      label: 'LISTENING // SPEAK NOW',
      sublabel: 'Audio receptor active • Speak your command',
      coreColor: '#10b981', // emerald
      ringSpeed: 4,
      pulseScale: [1, 1.25, 1.05, 1.3, 1],
      glowIntensity: '0.8',
      badgeIcon: Mic,
      statusColor: 'text-emerald-400',
    },
    thinking: {
      label: 'PROCESSING // ANALYZING',
      sublabel: 'Synthesizing neural command...',
      coreColor: '#8b5cf6', // purple / violet
      ringSpeed: 1.5,
      pulseScale: [0.95, 1.15, 0.9, 1.2, 0.95],
      glowIntensity: '0.9',
      badgeIcon: Activity,
      statusColor: 'text-violet-400',
    },
    speaking: {
      label: 'RESPONDING // JARVIS ACTIVE',
      sublabel: 'Audio link broadcasting • Tap reactor to mute',
      coreColor: '#00f0ff',
      ringSpeed: 6,
      pulseScale: [1, 1.2, 1.08, 1.28, 1],
      glowIntensity: '0.85',
      badgeIcon: Volume2,
      statusColor: 'text-cyan-300',
    },
    executing: {
      label: 'PROCESSING // ANALYZING',
      sublabel: 'Executing system protocol...',
      coreColor: '#38bdf8', // sky cyan
      ringSpeed: 2,
      pulseScale: [0.95, 1.2, 0.95],
      glowIntensity: '0.85',
      badgeIcon: Cpu,
      statusColor: 'text-sky-300',
    },
    completed: {
      label: 'STANDBY // SYSTEM READY',
      sublabel: 'Command execution completed.',
      coreColor: '#10b981', // emerald
      ringSpeed: 12,
      pulseScale: [1, 1.08, 1],
      glowIntensity: '0.7',
      badgeIcon: CheckCircle2,
      statusColor: 'text-emerald-400',
    },
    error: {
      label: 'ERROR // NEURAL LINK DISRUPTED',
      sublabel: 'Voice link temporarily interrupted. Please try again.',
      coreColor: '#f43f5e', // rose / crimson
      ringSpeed: 1.2,
      pulseScale: [0.92, 1.15, 0.92],
      glowIntensity: '0.95',
      badgeIcon: AlertTriangle,
      statusColor: 'text-rose-400',
    },
  }[state];

  const CurrentIcon = stateConfig.badgeIcon;

  return (
    <div className="flex flex-col items-center justify-center relative py-4 sm:py-6 select-none">
      {/* Outer ambient glow field - Artistic Flair */}
      <div
        className="absolute w-64 h-64 sm:w-72 sm:h-72 rounded-full pointer-events-none transition-all duration-700 blur-[60px] opacity-40"
        style={{
          background: `radial-gradient(circle, ${stateConfig.coreColor} 0%, rgba(5, 5, 5, 0) 70%)`,
        }}
      />

      {/* Interactive Reactor Housing */}
      <motion.div
        onClick={onOrbClick}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.96 }}
        className="relative w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center cursor-pointer group"
      >
        {/* Artistic Flair Concentric Decorative Outer Rings */}
        <div className="absolute inset-0 rounded-full border border-cyan-500/10 scale-125 pointer-events-none" />
        <div className="absolute inset-0 rounded-full border border-cyan-400/20 scale-110 pointer-events-none" />
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 rounded-full border-[0.5px] border-cyan-300/40 pointer-events-none"
        />

        {/* Outer Tech Measurement Ring */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 240 240">
          {/* Segmented HUD notches */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="120"
              y1="6"
              x2="120"
              y2="12"
              stroke={stateConfig.coreColor}
              strokeWidth="1.5"
              opacity="0.5"
              transform={`rotate(${deg} 120 120)`}
            />
          ))}

          {/* Outer Rotating Gear Ring */}
          <motion.circle
            cx="120"
            cy="120"
            r="94"
            fill="none"
            stroke={stateConfig.coreColor}
            strokeWidth="1"
            strokeDasharray="16 32 8 24"
            strokeLinecap="round"
            opacity="0.4"
            animate={{ rotate: 360 }}
            transition={{
              duration: stateConfig.ringSpeed,
              repeat: Infinity,
              ease: 'linear',
            }}
            style={{ transformOrigin: '120px 120px' }}
          />

          {/* Counter-rotating Inner Ring */}
          <motion.circle
            cx="120"
            cy="120"
            r="78"
            fill="none"
            stroke={stateConfig.coreColor}
            strokeWidth="1.5"
            strokeDasharray="10 14 4 14"
            opacity="0.6"
            animate={{ rotate: -360 }}
            transition={{
              duration: stateConfig.ringSpeed * 1.3,
              repeat: Infinity,
              ease: 'linear',
            }}
            style={{ transformOrigin: '120px 120px' }}
          />

          {/* Soundwave / Speaking reactive equalizer nodes */}
          {(state === 'speaking' || state === 'listening') && (
            <motion.circle
              cx="120"
              cy="120"
              r="66"
              fill="none"
              stroke={stateConfig.coreColor}
              strokeWidth="2.5"
              strokeDasharray="4 6"
              animate={{
                scale: [0.95, 1.15, 0.95],
                opacity: [0.3, 0.8, 0.3],
              }}
              transition={{
                duration: 0.8,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              style={{ transformOrigin: '120px 120px' }}
            />
          )}
        </svg>

        {/* Orbiting Quantum Particles */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 pointer-events-none"
        >
          <div
            className="absolute top-2 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full shadow-[0_0_8px_#00f0ff]"
            style={{ backgroundColor: stateConfig.coreColor }}
          />
          <div
            className="absolute bottom-5 left-7 w-1.5 h-1.5 rounded-full opacity-70"
            style={{ backgroundColor: stateConfig.coreColor }}
          />
          <div
            className="absolute top-8 right-5 w-1.5 h-1.5 rounded-full opacity-60"
            style={{ backgroundColor: stateConfig.coreColor }}
          />
        </motion.div>

        {/* Central Glowing Core / Arc Reactor - Artistic Flair */}
        <motion.div
          animate={{
            scale: stateConfig.pulseScale,
          }}
          transition={{
            duration: state === 'thinking' ? 0.6 : state === 'listening' ? 1.2 : 2.5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-center justify-center transition-colors duration-500 border border-white/20"
          style={{
            background: state === 'idle'
              ? 'radial-gradient(circle at center, #22d3ee 0%, #0891b2 100%)'
              : `radial-gradient(circle at center, #ffffff 0%, ${stateConfig.coreColor} 80%)`,
            boxShadow: `0 0 50px rgba(34, 211, 238, 0.6), inset 0 0 15px rgba(255, 255, 255, 0.3)`,
          }}
        >
          {/* Artistic flair delicate inner ring */}
          <div className="w-18 h-18 sm:w-22 sm:h-22 rounded-full border border-white/30 flex items-center justify-center">
            {/* Plasma Pulse Center Icon */}
            <motion.div
              animate={{
                scale: state === 'thinking' ? [0.8, 1.3, 0.8] : [0.95, 1.05, 0.95],
                opacity: [0.85, 1, 0.85],
              }}
              transition={{
                duration: state === 'thinking' ? 0.5 : 1.8,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center bg-black/20 backdrop-blur-xs"
            >
              <CurrentIcon className="w-5 h-5 text-white drop-shadow-[0_0_6px_rgba(255,255,255,0.8)]" />
            </motion.div>
          </div>
        </motion.div>
      </motion.div>

      {/* Status HUD readout underneath */}
      <div className="mt-3 flex flex-col items-center text-center px-4">
        <div className="flex items-center gap-1.5 font-mono text-[11px] tracking-widest font-semibold uppercase">
          <span className={`w-2 h-2 rounded-full ${state === 'idle' ? 'bg-cyan-400 animate-pulse' : state === 'listening' ? 'bg-emerald-400 animate-ping' : state === 'thinking' ? 'bg-violet-400 animate-spin' : 'bg-cyan-300 animate-pulse'}`} />
          <span className={stateConfig.statusColor}>{stateConfig.label}</span>
        </div>
        <p className="text-[11px] text-slate-400 font-sans mt-0.5 max-w-xs">
          {stateConfig.sublabel}
        </p>
      </div>
    </div>
  );
};
