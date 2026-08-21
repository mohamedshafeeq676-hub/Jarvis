/**
 * Reminder Service
 * Dedicated modular service for managing time-based reminders, alerts, and notifications.
 */
import { ActionConfirmation, Reminder } from '../types';
import { storageService } from './storageService';

export interface ReminderOperationResult {
  handled: boolean;
  message: string;
  category: 'reminders';
  toast?: string;
  remindersList?: Reminder[];
  requiresConfirmation?: boolean;
  confirmation?: ActionConfirmation;
}

function cleanCommandPrefix(input: string): string {
  return input
    .trim()
    .replace(/^(hey\s+|ok\s+|hi\s+|hello\s+)?(jarvis|friday|edith|veronica)[,:\s-]*/i, '')
    .replace(/^(please\s+|could\s+you\s+|can\s+you\s+|would\s+you\s+|i\s+want\s+you\s+to\s+|help\s+me\s+|tell\s+me\s+)/i, '')
    .trim();
}

export const reminderService = {
  /**
   * Determine if user input is intended for the reminder service
   */
  canHandle(input: string): boolean {
    const clean = cleanCommandPrefix(input);
    const lower = clean.toLowerCase().trim().replace(/[.!?]+$/, '');

    if (
      lower.startsWith('remind me') ||
      lower.startsWith('set a reminder') ||
      lower.startsWith('set reminder') ||
      lower.startsWith('create a reminder') ||
      lower.startsWith('create reminder') ||
      lower.startsWith('add a reminder') ||
      lower.startsWith('add reminder') ||
      lower.startsWith('set a timer') ||
      lower.startsWith('set timer') ||
      lower.startsWith('set an alarm') ||
      lower.startsWith('set alarm') ||
      lower.startsWith('schedule a reminder') ||
      lower.startsWith('schedule reminder')
    ) {
      return true;
    }

    if (
      lower === 'show my reminders' ||
      lower === 'show reminders' ||
      lower === 'list reminders' ||
      lower === 'list my reminders' ||
      lower === 'view reminders' ||
      lower === 'view my reminders' ||
      lower === 'what are my reminders' ||
      lower === 'open reminders' ||
      lower === 'open my reminders'
    ) {
      return true;
    }

    if (
      lower.startsWith('delete reminder') ||
      lower.startsWith('delete my reminder') ||
      lower.startsWith('remove reminder') ||
      lower.startsWith('remove my reminder') ||
      lower.startsWith('clear reminder') ||
      lower.startsWith('clear all reminders') ||
      lower.startsWith('clear my reminders') ||
      lower.startsWith('delete all reminders') ||
      lower.startsWith('delete all my reminders')
    ) {
      return true;
    }

    return false;
  },

  /**
   * Execute reminder operations
   */
  execute(input: string, userTitle = 'Sir'): ReminderOperationResult {
    const clean = cleanCommandPrefix(input);
    const lower = clean.toLowerCase().trim().replace(/[.!?]+$/, '');

    // 1. SHOW REMINDERS
    if (
      lower === 'show my reminders' ||
      lower === 'show reminders' ||
      lower === 'list reminders' ||
      lower === 'list my reminders' ||
      lower === 'view reminders' ||
      lower === 'view my reminders' ||
      lower === 'what are my reminders' ||
      lower === 'open reminders' ||
      lower === 'open my reminders'
    ) {
      const reminders = storageService.getReminders();
      const active = reminders.filter((r) => !r.completed);

      if (reminders.length === 0) {
        return {
          handled: true,
          message: `You have no scheduled reminders, ${userTitle}.`,
          category: 'reminders',
          remindersList: [],
          toast: 'No scheduled reminders',
        };
      }

      const formatted = reminders
        .map(
          (r, idx) =>
            `${idx + 1}. [${r.completed ? 'COMPLETED' : 'PENDING'}] ${r.title} — ${r.timeStr}`
        )
        .join('\n');

      return {
        handled: true,
        message: `I found ${reminders.length} reminder${reminders.length > 1 ? 's' : ''} (${active.length} active):\n\n${formatted}`,
        category: 'reminders',
        remindersList: reminders,
        toast: `Loaded ${reminders.length} reminders`,
      };
    }

    // 2. DELETE ALL REMINDERS (Requires confirmation)
    if (
      lower === 'delete my reminders' ||
      lower === 'delete all reminders' ||
      lower === 'delete reminders' ||
      lower === 'clear all reminders' ||
      lower === 'clear reminders' ||
      lower === 'clear my reminders' ||
      lower === 'delete all my reminders'
    ) {
      const reminders = storageService.getReminders();
      if (reminders.length === 0) {
        return {
          handled: true,
          message: `You have no reminders to delete, ${userTitle}.`,
          category: 'reminders',
          remindersList: [],
        };
      }

      return {
        handled: true,
        message: `I found ${reminders.length} reminder${reminders.length > 1 ? 's' : ''}. Do you want me to delete all of them?`,
        category: 'reminders',
        requiresConfirmation: true,
        confirmation: {
          actionId: `confirm-del-reminders-${Date.now()}`,
          actionType: 'delete_all_reminders',
          prompt: `Delete all ${reminders.length} reminders?`,
          itemCount: reminders.length,
        },
      };
    }

    // 3. DELETE SPECIFIC REMINDER
    if (
      lower.startsWith('delete reminder') ||
      lower.startsWith('delete my reminder') ||
      lower.startsWith('remove reminder') ||
      lower.startsWith('remove my reminder')
    ) {
      const reminders = storageService.getReminders();
      const query = clean
        .replace(/^(delete|remove)\s+(my\s+|the\s+)?reminder\s*(for|about|to|called)?\s*/i, '')
        .replace(/[.!?]+$/, '')
        .trim();

      if (!query) {
        return {
          handled: true,
          message: `Which reminder should I remove, ${userTitle}? Or you can say "delete all reminders".`,
          category: 'reminders',
        };
      }

      const match = reminders.find((r) =>
        r.title.toLowerCase().includes(query.toLowerCase())
      );

      if (match) {
        storageService.deleteReminder(match.id);
        return {
          handled: true,
          message: `Done. I've removed the reminder for "${match.title}".`,
          category: 'reminders',
          toast: `Reminder removed: "${match.title}"`,
        };
      } else {
        return {
          handled: true,
          message: `I couldn't find a reminder matching "${query}".`,
          category: 'reminders',
        };
      }
    }

    // 4. CREATE REMINDER / TIMER
    const parsed = parseReminderInput(clean);

    const newReminder: Reminder = {
      id: `rem-${Date.now()}`,
      title: parsed.title,
      timeStr: parsed.timeStr,
      completed: false,
      createdAt: new Date().toISOString(),
      notifyOnDue: true,
    };

    storageService.addReminder(newReminder);

    const feedback = `Done. I've scheduled a reminder: "${parsed.title}" for ${parsed.timeStr}.`;

    return {
      handled: true,
      message: feedback,
      category: 'reminders',
      toast: `Reminder set: ${parsed.title} (${parsed.timeStr})`,
    };
  },

  /**
   * Execute confirmed deletion
   */
  confirmDeleteAll(): ReminderOperationResult {
    storageService.clearAllReminders();
    return {
      handled: true,
      message: 'Done. All reminders have been cleared.',
      category: 'reminders',
      toast: 'All reminders cleared',
    };
  },
};

/**
 * Parses user speech into a clean Title and Time string
 */
function parseReminderInput(input: string): { title: string; timeStr: string } {
  let text = input.trim().replace(/[.!?]+$/, '');
  text = text.replace(/^(please\s+)?(remind\s+me|set\s+(a\s+)?reminder|schedule\s+(a\s+)?reminder|create\s+(a\s+)?reminder|set\s+(a\s+)?timer|set\s+(an\s+)?alarm)\s*/i, '');

  let title = 'Reminder';
  let timeStr = 'Tomorrow at 7:00 AM';

  // Pattern: "for [date/day] at [time] to [action]" e.g. "for tomorrow at 7 AM to call Mom"
  const fullMatch = text.match(/^for\s+(tomorrow|today|tonight|next\s+\w+|\w+day)\s+at\s+([0-9:apmAPM\s]+)\s+(?:to\s+|that\s+)?(.+)$/i);
  if (fullMatch) {
    const day = fullMatch[1].trim();
    const time = fullMatch[2].trim();
    title = cleanTitle(fullMatch[3]);
    timeStr = `${capitalize(day)} at ${cleanTime(time)}`;
    return { title, timeStr };
  }

  // Pattern: "for [date/day] at [time]" e.g. "for tomorrow at 7 AM"
  const forDayAtTime = text.match(/^(?:for\s+)?(tomorrow|today|tonight|next\s+\w+|\w+day)\s+at\s+([0-9:apmAPM\s]+)$/i);
  if (forDayAtTime) {
    const day = forDayAtTime[1].trim();
    const time = forDayAtTime[2].trim();
    title = 'Scheduled reminder';
    timeStr = `${capitalize(day)} at ${cleanTime(time)}`;
    return { title, timeStr };
  }

  // Pattern: "[date/day] at [time] to [action]" e.g. "tomorrow at 7 to call Dad"
  const dayAtTimeTo = text.match(/^(?:for\s+)?(tomorrow|today|tonight|next\s+\w+|\w+day)\s+at\s+([0-9:apmAPM\s]+)\s+(?:to\s+|that\s+)?(.+)$/i);
  if (dayAtTimeTo) {
    const day = dayAtTimeTo[1].trim();
    const time = dayAtTimeTo[2].trim();
    title = cleanTitle(dayAtTimeTo[3]);
    timeStr = `${capitalize(day)} at ${cleanTime(time)}`;
    return { title, timeStr };
  }

  // Pattern: "at [time] to [action]" e.g. "at 7 PM to study"
  const atTimeFirst = text.match(/^at\s+([0-9:apmAPM\s]+)\s+(?:to\s+|that\s+)?(.+)$/i);
  if (atTimeFirst) {
    timeStr = cleanTime(atTimeFirst[1].trim());
    title = cleanTitle(atTimeFirst[2].trim());
    return { title, timeStr };
  }

  // Pattern: "to [action] at [time]" or "[action] at [time]" e.g. "study at 7 PM" or "call John at 4:30 pm"
  const atMatch = text.match(/(?:to\s+)?(.+?)\s+at\s+([0-9:apmAPM\s]+)$/i);
  if (atMatch) {
    title = cleanTitle(atMatch[1]);
    timeStr = cleanTime(atMatch[2]);
    return { title, timeStr };
  }

  // Pattern: "[action] in [duration]" e.g. "take a break in 20 minutes"
  const inMatch = text.match(/(?:to\s+)?(.+?)\s+(in\s+[0-9]+\s+(?:minutes?|hours?|seconds?|days?))/i);
  if (inMatch) {
    title = cleanTitle(inMatch[1]);
    timeStr = inMatch[2].trim();
    return { title, timeStr };
  }

  // Timer pattern: "for [duration]" e.g. "timer for 15 minutes"
  const timerMatch = text.match(/(?:timer\s+)?for\s+([0-9]+\s+(?:minutes?|hours?|seconds?))/i);
  if (timerMatch) {
    title = `${timerMatch[1]} Timer`;
    timeStr = `in ${timerMatch[1]}`;
    return { title, timeStr };
  }

  // If text starts with "to ..."
  if (/^to\s+/i.test(text)) {
    title = cleanTitle(text.replace(/^to\s+/i, ''));
    return { title, timeStr: 'Today' };
  }

  title = cleanTitle(text);
  return { title, timeStr };
}

function cleanTitle(s: string): string {
  let clean = s.replace(/^to\s+/i, '').replace(/[.!?]+$/, '').trim();
  if (clean.length > 60) {
    clean = clean.slice(0, 58) + '...';
  }
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function cleanTime(s: string): string {
  let t = s.trim().toUpperCase();
  if (!/am|pm/i.test(t) && /^[0-9]{1,2}(:[0-9]{2})?$/.test(t)) {
    const hour = parseInt(t.split(':')[0]);
    if (hour >= 1 && hour <= 7) {
      t += ' PM';
    } else {
      t += ' AM';
    }
  }
  return t;
}

function capitalize(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}
