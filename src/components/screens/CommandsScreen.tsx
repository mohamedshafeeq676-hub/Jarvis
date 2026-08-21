import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  MessageSquare,
  Search,
  FileText,
  Bell,
  Calculator,
  ExternalLink,
  Smartphone,
  Sparkles,
  Play,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Code,
} from 'lucide-react';
import { CommandCategory } from '../../types';
import { soundEffects } from '../../services/soundEffects';

interface CommandsScreenProps {
  onExecuteCommand: (commandText: string) => void;
  soundEffectsEnabled: boolean;
}

interface CommandItem {
  id: string;
  title: string;
  example: string;
  description: string;
  category: CommandCategory;
  supportStatus: 'fully-supported' | 'simulated' | 'native-required';
  categoryLabel: string;
}

export const CommandsScreen: React.FC<CommandsScreenProps> = ({
  onExecuteCommand,
  soundEffectsEnabled,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const commandCategories = [
    { id: 'all', label: 'All Protocols', icon: Sparkles },
    { id: 'conversation', label: 'Intellect & Code', icon: MessageSquare },
    { id: 'calculation', label: 'Math Engine', icon: Calculator },
    { id: 'search', label: 'Live Search', icon: Search },
    { id: 'notes', label: 'Notes Vault', icon: FileText },
    { id: 'reminders', label: 'Reminders & Timers', icon: Bell },
    { id: 'apps', label: 'App Launchers', icon: ExternalLink },
    { id: 'device_action', label: 'Device & Hardware', icon: Smartphone },
    { id: 'automation', label: 'Routines & Automation', icon: Play },
  ];

  const commandList: CommandItem[] = [
    {
      id: 'cmd-c-pointers',
      title: 'Explain Complex Topics',
      example: 'Jarvis, explain pointers in C.',
      description: 'Generates structured technical explanations with diagrams, code blocks, and memory models.',
      category: 'conversation',
      supportStatus: 'fully-supported',
      categoryLabel: 'Conversation',
    },
    {
      id: 'cmd-capabilities',
      title: 'Query Capabilities',
      example: 'What can you do?',
      description: 'Comprehensive overview of all online modules, device hooks, and automation protocols.',
      category: 'conversation',
      supportStatus: 'fully-supported',
      categoryLabel: 'Conversation',
    },
    {
      id: 'cmd-calculate-multiplication',
      title: 'High-Precision Calculation',
      example: 'Calculate 245 multiplied by 38',
      description: 'Evaluates arithmetic expressions, geometry, statistics, and scientific constants instantly.',
      category: 'calculation',
      supportStatus: 'fully-supported',
      categoryLabel: 'Calculation',
    },
    {
      id: 'cmd-search-weather',
      title: 'Real-time Satellite Weather',
      example: "Jarvis, search for today's weather.",
      description: 'Queries live web grounding with real-time temperature, wind, and forecast conditions.',
      category: 'search',
      supportStatus: 'fully-supported',
      categoryLabel: 'Search',
    },
    {
      id: 'cmd-create-note',
      title: 'Create & Save Note',
      example: 'Jarvis, create a note called project ideas.',
      description: 'Extracts title and content, permanently storing in your encrypted local notes vault.',
      category: 'notes',
      supportStatus: 'fully-supported',
      categoryLabel: 'Notes',
    },
    {
      id: 'cmd-remind-study',
      title: 'Schedule Mission Reminder',
      example: 'Jarvis, remind me to study at 7 PM.',
      description: 'Registers reminder with time tag in your local reminders matrix.',
      category: 'reminders',
      supportStatus: 'fully-supported',
      categoryLabel: 'Reminders',
    },
    {
      id: 'cmd-open-youtube',
      title: 'Launch Media Application',
      example: 'Jarvis, open YouTube.',
      description: 'Spawns clean browser tab direct to YouTube, Spotify, Maps, or GitHub.',
      category: 'apps',
      supportStatus: 'fully-supported',
      categoryLabel: 'Apps',
    },
    {
      id: 'cmd-open-maps',
      title: 'Launch Navigation Map',
      example: 'Jarvis, open Google Maps.',
      description: 'Direct satellite navigation trigger for locations and transit routing.',
      category: 'apps',
      supportStatus: 'fully-supported',
      categoryLabel: 'Apps',
    },
    {
      id: 'cmd-study-routine',
      title: 'Execute Study Protocol',
      example: 'Jarvis, start my study routine.',
      description: 'Arms 25-minute Pomodoro focus clock, opens study log note, and sets focus state.',
      category: 'automation',
      supportStatus: 'fully-supported',
      categoryLabel: 'Automation',
    },
    {
      id: 'cmd-morning-routine',
      title: 'Execute Morning Protocol',
      example: 'Jarvis, start morning protocol.',
      description: 'Delivers voice-activated daily briefing, reminder check, and date readout.',
      category: 'automation',
      supportStatus: 'fully-supported',
      categoryLabel: 'Automation',
    },
    {
      id: 'cmd-device-battery',
      title: 'Power Matrix Telemetry',
      example: 'Check battery status.',
      description: 'Inspects real device battery percentage and charging state via Battery API.',
      category: 'device_action',
      supportStatus: 'fully-supported',
      categoryLabel: 'Device',
    },
    {
      id: 'cmd-device-vibrate',
      title: 'Haptic Feedback Pulse',
      example: 'Jarvis, test haptic pulse.',
      description: 'Fires tactile vibration motor sequence on supported mobile devices.',
      category: 'device_action',
      supportStatus: 'fully-supported',
      categoryLabel: 'Device',
    },
    {
      id: 'cmd-device-wifi',
      title: 'OS WiFi Hardware Switch',
      example: 'Jarvis, turn off phone WiFi.',
      description: 'Explains Android native privilege requirements; does not fake hardware execution.',
      category: 'device_action',
      supportStatus: 'native-required',
      categoryLabel: 'Device',
    },
  ];

  const filteredCommands = commandList.filter((cmd) => {
    const matchesCategory = selectedCategory === 'all' || cmd.category === selectedCategory;
    const matchesSearch =
      cmd.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cmd.example.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cmd.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="flex-1 overflow-y-auto p-4 max-w-2xl mx-auto w-full pb-20 font-sans">
      {/* Header */}
      <div className="mb-4">
        <h2 className="font-cyber font-light tracking-[0.2em] text-lg text-cyan-300 flex items-center gap-2">
          <Code className="w-5 h-5 text-cyan-400" />
          <span>Command Protocol Matrix</span>
        </h2>
        <p className="text-xs text-white/40 mt-0.5">
          Explore structured command modules. Tap any command card to test and dispatch to JARVIS.
        </p>
      </div>

      {/* Category Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-3">
        {commandCategories.map((cat) => {
          const Icon = cat.icon;
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => {
                soundEffects.playClick(soundEffectsEnabled);
                setSelectedCategory(cat.id);
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-mono whitespace-nowrap transition-all ${
                isSelected
                  ? 'bg-cyan-500/15 border-cyan-400 text-cyan-300 glow-cyan-sm font-semibold'
                  : 'bg-white/5 border-white/10 text-white/50 hover:border-white/20 hover:text-white/80'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Command Cards Grid */}
      <div className="space-y-3">
        {filteredCommands.map((cmd) => {
          return (
            <motion.div
              key={cmd.id}
              whileHover={{ scale: 1.01 }}
              className="bg-white/[0.04] border border-white/10 hover:border-cyan-400/40 rounded-2xl p-4 shadow-xl backdrop-blur-xl transition-all"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-cyber tracking-wider font-semibold text-sm text-cyan-200">
                      {cmd.title}
                    </span>
                    <span className="text-[8px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-cyan-300">
                      {cmd.categoryLabel}
                    </span>
                  </div>
                  <p className="text-xs text-white/50 mt-1 leading-relaxed">
                    {cmd.description}
                  </p>
                </div>

                {cmd.supportStatus === 'native-required' ? (
                  <span
                    title="Requires Android Native Bridge"
                    className="flex items-center gap-1 text-[9px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 shrink-0"
                  >
                    <AlertTriangle className="w-3 h-3" />
                    <span>Native OS</span>
                  </span>
                ) : (
                  <span
                    title="Fully functional"
                    className="flex items-center gap-1 text-[9px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 shrink-0"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Active</span>
                  </span>
                )}
              </div>

              {/* Example Trigger Button */}
              <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
                <div className="font-mono text-xs text-cyan-300/80 truncate max-w-[220px] sm:max-w-xs">
                  "{cmd.example}"
                </div>

                <button
                  onClick={() => {
                    soundEffects.playActivation(soundEffectsEnabled);
                    onExecuteCommand(cmd.example);
                  }}
                  className="flex items-center gap-1 text-xs font-mono px-3.5 py-1 rounded-full bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-400/30 text-cyan-200 hover:text-cyan-100 glow-cyan-sm transition-all"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Execute</span>
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
