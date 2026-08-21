import React from 'react';
import { motion } from 'motion/react';
import { Code, CloudSun, FileText, Bell, Calculator, Youtube, Play, Cpu } from 'lucide-react';
import { soundEffects } from '../services/soundEffects';

interface QuickPromptsProps {
  onSelectPrompt: (prompt: string) => void;
  soundEffectsEnabled: boolean;
}

const prompts = [
  {
    icon: Code,
    label: 'Explain C Pointers',
    prompt: 'Explain pointers in C with memory diagrams and code examples.',
    tag: 'Knowledge',
    color: 'text-cyan-300 border-white/10 bg-white/[0.04]',
  },
  {
    icon: CloudSun,
    label: "Today's Weather",
    prompt: "Search for today's weather forecast and atmospheric conditions.",
    tag: 'Search',
    color: 'text-amber-300 border-white/10 bg-white/[0.04]',
  },
  {
    icon: FileText,
    label: 'Create Note: Ideas',
    prompt: 'Create a note called project ideas with initial roadmap items.',
    tag: 'Notes',
    color: 'text-emerald-300 border-white/10 bg-white/[0.04]',
  },
  {
    icon: Bell,
    label: 'Remind Study @ 7 PM',
    prompt: 'Remind me to study at 7 PM for the engineering exam.',
    tag: 'Reminder',
    color: 'text-rose-300 border-white/10 bg-white/[0.04]',
  },
  {
    icon: Calculator,
    label: 'Calculate 245 * 38',
    prompt: 'Calculate 245 multiplied by 38.',
    tag: 'Math',
    color: 'text-blue-300 border-white/10 bg-white/[0.04]',
  },
  {
    icon: Play,
    label: 'Start Study Routine',
    prompt: 'Start my study routine and set a 25-minute Pomodoro focus clock.',
    tag: 'Routine',
    color: 'text-violet-300 border-white/10 bg-white/[0.04]',
  },
  {
    icon: Youtube,
    label: 'Open YouTube',
    prompt: 'Open YouTube.',
    tag: 'App',
    color: 'text-red-300 border-white/10 bg-white/[0.04]',
  },
  {
    icon: Cpu,
    label: 'Diagnostics Check',
    prompt: 'Run full system telemetry and diagnostics check.',
    tag: 'System',
    color: 'text-cyan-300 border-white/10 bg-white/[0.04]',
  },
];

export const QuickPrompts: React.FC<QuickPromptsProps> = ({
  onSelectPrompt,
  soundEffectsEnabled,
}) => {
  return (
    <div className="w-full overflow-x-auto no-scrollbar py-2 px-4 select-none">
      <div className="flex items-center gap-2 min-w-max">
        {prompts.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={idx}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                soundEffects.playClick(soundEffectsEnabled);
                onSelectPrompt(item.prompt);
              }}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-mono backdrop-blur-md transition-all duration-200 hover:border-cyan-400/60 hover:glow-cyan-sm ${item.color}`}
            >
              <Icon className="w-3.5 h-3.5 opacity-90" />
              <span className="font-sans font-medium text-white/80">{item.label}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
