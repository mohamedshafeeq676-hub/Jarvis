import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Plus, Trash2, Bell, CheckCircle2, Circle, Clock, ShieldCheck, ShieldAlert, BellRing } from 'lucide-react';
import { Reminder } from '../../types';
import { soundEffects } from '../../services/soundEffects';

interface RemindersModalProps {
  isOpen: boolean;
  onClose: () => void;
  reminders: Reminder[];
  onSaveReminders: (reminders: Reminder[]) => void;
  soundEffectsEnabled: boolean;
}

export const RemindersModal: React.FC<RemindersModalProps> = ({
  isOpen,
  onClose,
  reminders,
  onSaveReminders,
  soundEffectsEnabled,
}) => {
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<string>('default');

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotificationPermission(Notification.permission);
    } else {
      setNotificationPermission('unsupported');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const requestNotificationAccess = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const perm = await Notification.requestPermission();
        setNotificationPermission(perm);
        soundEffects.playClick(soundEffectsEnabled);
        if (perm === 'granted') {
          new Notification('JARVIS Neural Matrix', {
            body: 'Mission notification link established.',
            icon: '/favicon.ico',
          });
        }
      } catch (e) {
        console.warn('Notification permission request failed:', e);
      }
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const rem: Reminder = {
      id: `rem-${Date.now()}`,
      title: newTitle.trim(),
      timeStr: newTime.trim() || 'Scheduled',
      completed: false,
      createdAt: new Date().toISOString(),
      notifyOnDue: true,
    };

    onSaveReminders([rem, ...reminders]);
    setNewTitle('');
    setNewTime('');
    setIsCreating(false);
    soundEffects.playSuccess(soundEffectsEnabled);

    // If notification permission is granted, notify user
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('JARVIS Reminder Scheduled', {
        body: `${rem.title} — ${rem.timeStr}`,
      });
    }
  };

  const handleToggle = (id: string) => {
    onSaveReminders(
      reminders.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r))
    );
    soundEffects.playClick(soundEffectsEnabled);
  };

  const handleDelete = (id: string) => {
    onSaveReminders(reminders.filter((r) => r.id !== id));
    soundEffects.playClick(soundEffectsEnabled);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="w-full max-w-lg bg-[#050505]/95 border border-white/10 rounded-3xl p-5 shadow-2xl glow-cyan-artistic flex flex-col max-h-[85vh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-2xl bg-white/5 border border-white/10 text-rose-400">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-cyber font-light tracking-[0.2em] text-base text-cyan-200">
                  Mission Reminders & Agenda
                </h3>
                <p className="text-xs text-white/40">
                  {reminders.filter((r) => !r.completed).length} active items
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                soundEffects.playClick(soundEffectsEnabled);
                onClose();
              }}
              className="p-2 rounded-full bg-white/5 border border-white/10 text-white/40 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Notification Permission Indicator */}
          <div className="pt-3 pb-1 flex items-center justify-between bg-white/[0.02] border border-white/5 rounded-2xl p-2.5 my-2">
            <div className="flex items-center gap-2 text-xs font-mono">
              <BellRing className="w-4 h-4 text-rose-400" />
              <span className="text-white/60">Browser Push Alerts:</span>
              <span
                className={`font-semibold ${
                  notificationPermission === 'granted'
                    ? 'text-emerald-400'
                    : notificationPermission === 'denied'
                    ? 'text-rose-400'
                    : 'text-amber-400'
                }`}
              >
                {notificationPermission === 'granted'
                  ? 'ENABLED'
                  : notificationPermission === 'denied'
                  ? 'MUTED / DENIED'
                  : notificationPermission === 'unsupported'
                  ? 'UNSUPPORTED IN IFRAME'
                  : 'PROMPT READY'}
              </span>
            </div>

            {notificationPermission === 'default' && (
              <button
                onClick={requestNotificationAccess}
                className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/30 text-rose-300 transition-colors"
              >
                Enable
              </button>
            )}
          </div>

          {/* New Reminder Button */}
          <div className="py-2 flex justify-end">
            <button
              onClick={() => {
                soundEffects.playClick(soundEffectsEnabled);
                setIsCreating(!isCreating);
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/30 text-rose-300 text-xs font-mono transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isCreating ? 'Cancel' : 'New Reminder'}</span>
            </button>
          </div>

          {/* New Reminder Form */}
          {isCreating && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleCreate}
              className="mb-3 p-3.5 bg-white/5 border border-white/10 rounded-2xl space-y-2.5"
            >
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Reminder task (e.g. Study C pointers)..."
                required
                className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-cyan-200 focus:outline-none focus:border-cyan-400 font-sans"
              />
              <input
                type="text"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                placeholder="Time tag (e.g. Today at 7 PM)..."
                className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white/90 focus:outline-none font-sans"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-full bg-rose-500 text-slate-950 font-bold text-xs font-mono hover:bg-rose-400 transition-colors"
              >
                Arm Reminder
              </button>
            </motion.form>
          )}

          {/* Reminders List */}
          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 font-sans">
            {reminders.length === 0 ? (
              <div className="p-6 text-center text-white/40">
                <Clock className="w-8 h-8 text-white/20 mx-auto mb-1.5" />
                <p className="text-xs">No reminders scheduled.</p>
              </div>
            ) : (
              reminders.map((rem) => (
                <div
                  key={rem.id}
                  className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition-all ${
                    rem.completed
                      ? 'bg-black/30 border-white/5 opacity-50'
                      : 'bg-white/[0.03] border-white/10 hover:border-cyan-400/30 shadow'
                  }`}
                >
                  <button
                    onClick={() => handleToggle(rem.id)}
                    className="flex items-center gap-3 text-left flex-1"
                  >
                    {rem.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-white/40 hover:text-cyan-400 shrink-0" />
                    )}
                    <div>
                      <p
                        className={`text-xs font-semibold ${
                          rem.completed ? 'line-through text-white/40' : 'text-cyan-100'
                        }`}
                      >
                        {rem.title}
                      </p>
                      <p className="text-[10px] font-mono text-cyan-400/80 mt-0.5 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        <span>{rem.timeStr}</span>
                      </p>
                    </div>
                  </button>

                  <button
                    onClick={() => handleDelete(rem.id)}
                    className="p-1.5 text-white/40 hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
