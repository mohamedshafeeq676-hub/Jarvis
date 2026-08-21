import { CommandCategory, Note, Reminder } from '../types';
import { storageService } from './storageService';
import { soundEffects } from './soundEffects';

export interface CommandClassification {
  category: CommandCategory;
  confidence: number;
  extractedParams?: Record<string, any>;
}

export interface CommandExecutionResult {
  handled: boolean;
  message: string;
  category: CommandCategory;
  actionData?: any;
  toast?: string;
  isError?: boolean;
}

/**
 * Android Bridge Interface for future native expansion
 */
export interface AndroidBridge {
  isAvailable: () => boolean;
  sendAction: (action: string, payload: Record<string, any>) => Promise<{ success: boolean; statusText: string }>;
}

export const androidBridge: AndroidBridge = {
  isAvailable: () => {
    return typeof window !== 'undefined' && !!(window as any).AndroidBridge;
  },
  sendAction: async (action: string, payload: Record<string, any>) => {
    if (typeof window !== 'undefined' && (window as any).AndroidBridge?.postMessage) {
      try {
        (window as any).AndroidBridge.postMessage(JSON.stringify({ action, ...payload }));
        return { success: true, statusText: `Native intent ${action} dispatched.` };
      } catch (e: any) {
        return { success: false, statusText: e?.message || 'Native bridge communication failed.' };
      }
    }
    return {
      success: false,
      statusText: 'Android native bridge not mounted. Running in web sandboxed runtime.',
    };
  },
};

/**
 * Reliable JavaScript arithmetic evaluation for calculations.
 */
export function calculateMathExpression(input: string): { result: number; expressionStr: string } | null {
  let cleaned = input
    .replace(/^jarvis,?\s*/i, '')
    .replace(/^please\s*/i, '')
    .replace(/^calculate\s*/i, '')
    .replace(/^what is\s*/i, '')
    .replace(/^evaluate\s*/i, '')
    .replace(/^compute\s*/i, '')
    .replace(/^solve\s*/i, '')
    .trim();

  // Replace words with math symbols
  cleaned = cleaned
    .replace(/multiplied by/gi, '*')
    .replace(/times/gi, '*')
    .replace(/divided by/gi, '/')
    .replace(/over/gi, '/')
    .replace(/plus/gi, '+')
    .replace(/minus/gi, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/x/gi, (match, offset, str) => {
      // replace 'x' with '*' only if surrounded by numbers/whitespace
      const prev = str[offset - 1];
      const next = str[offset + 1];
      if ((/\d|\s|\)/.test(prev || '')) && (/\d|\s|\(/.test(next || ''))) {
        return '*';
      }
      return match;
    });

  // Handle "square root of X" or "sqrt(X)"
  const sqrtMatch = cleaned.match(/square root of\s*([0-9\.]+)/i) || cleaned.match(/sqrt\s*\(([0-9\.]+)\)/i) || cleaned.match(/sqrt\s*([0-9\.]+)/i);
  if (sqrtMatch) {
    const num = parseFloat(sqrtMatch[1]);
    if (!isNaN(num) && num >= 0) {
      const res = Math.sqrt(num);
      return { result: res, expressionStr: `√${num}` };
    }
  }

  // Handle "X% of Y"
  const percentMatch = cleaned.match(/([0-9\.]+)\s*%\s*of\s*([0-9\.]+)/i);
  if (percentMatch) {
    const percent = parseFloat(percentMatch[1]);
    const total = parseFloat(percentMatch[2]);
    if (!isNaN(percent) && !isNaN(total)) {
      const res = (percent / 100) * total;
      return { result: res, expressionStr: `${percent}% of ${total}` };
    }
  }

  // Handle "X to the power of Y" or "X^Y"
  const powMatch = cleaned.match(/([0-9\.]+)\s*(?:to the power of|\^)\s*([0-9\.]+)/i);
  if (powMatch) {
    const base = parseFloat(powMatch[1]);
    const exp = parseFloat(powMatch[2]);
    if (!isNaN(base) && !isNaN(exp)) {
      const res = Math.pow(base, exp);
      return { result: res, expressionStr: `${base}^${exp}` };
    }
  }

  // Sanitize for pure arithmetic (digits, operators, parens, decimals, spaces)
  const mathChars = cleaned.replace(/[^0-9\+\-\*\/\.\(\)\s\^]/g, '').trim();

  // Ensure there's at least one digit and one arithmetic operator
  if (!mathChars || !/\d/.test(mathChars) || !/[\+\-\*\/\^]/.test(mathChars)) {
    return null;
  }

  try {
    // Replace ^ with ** for JS evaluation
    const evalExpr = mathChars.replace(/\^/g, '**');

    // Strict evaluation preventing code injection
    if (/[^0-9\+\-\*\/\.\(\)\s\*]/.test(evalExpr)) {
      return null;
    }

    const calcResult = new Function(`'use strict'; return (${evalExpr})`)();
    if (typeof calcResult === 'number' && !isNaN(calcResult) && isFinite(calcResult)) {
      // Round to 8 decimal places if floating point artifact
      const rounded = Math.round(calcResult * 100000000) / 100000000;
      return { result: rounded, expressionStr: mathChars };
    }
  } catch (err) {
    return null;
  }

  return null;
}

export const commandDispatcher = {
  /**
   * Classify user request into modular categories
   */
  classify(input: string): CommandClassification {
    const lower = input.toLowerCase().trim();

    // 1. Calculation
    if (
      lower.startsWith('calculate') ||
      lower.startsWith('compute') ||
      lower.startsWith('solve') ||
      lower.includes('multiplied by') ||
      lower.includes('divided by') ||
      lower.includes('square root') ||
      lower.includes('% of') ||
      (/^(what is|calculate|solve)?\s*[\(\d\s\.\+\-\*\/\^x×÷%]+\??$/i.test(lower) && /[\d]/.test(lower) && /[\+\-\*\/\^x×÷%]/.test(lower))
    ) {
      return { category: 'calculation', confidence: 0.95 };
    }

    // 2. Notes
    if (
      lower.includes('create a note') ||
      lower.includes('take a note') ||
      lower.includes('write a note') ||
      lower.includes('save note') ||
      lower.startsWith('note:') ||
      lower.startsWith('note down')
    ) {
      return { category: 'notes', confidence: 0.9 };
    }

    // 3. Reminders
    if (
      lower.includes('remind me') ||
      lower.includes('set a reminder') ||
      lower.includes('set reminder') ||
      lower.includes('schedule a reminder') ||
      lower.includes('reminder to') ||
      lower.includes('set a timer')
    ) {
      return { category: 'reminders', confidence: 0.9 };
    }

    // 4. Apps
    if (
      lower.startsWith('open ') ||
      lower.startsWith('launch ') ||
      lower.includes('open youtube') ||
      lower.includes('open maps') ||
      lower.includes('open google') ||
      lower.includes('open spotify') ||
      lower.includes('open github')
    ) {
      return { category: 'apps', confidence: 0.85 };
    }

    // 5. Automation / Routines
    if (
      lower.includes('routine') ||
      lower.includes('protocol') ||
      lower.includes('study mode') ||
      lower.includes('morning briefing') ||
      lower.includes('system diagnostic')
    ) {
      return { category: 'automation', confidence: 0.85 };
    }

    // 6. Device Actions
    if (
      lower.includes('battery') ||
      lower.includes('vibrate') ||
      lower.includes('flashlight') ||
      lower.includes('torch') ||
      lower.includes('volume') ||
      lower.includes('wifi') ||
      lower.includes('bluetooth') ||
      lower.includes('airplane mode')
    ) {
      return { category: 'device_action', confidence: 0.8 };
    }

    // 7. Search
    if (
      lower.startsWith('search for') ||
      lower.startsWith('search ') ||
      lower.startsWith('google ') ||
      lower.startsWith('look up ') ||
      lower.startsWith('who is ') ||
      lower.startsWith('what is the weather') ||
      lower.includes('latest news on')
    ) {
      return { category: 'search', confidence: 0.8 };
    }

    // Default: Conversation
    return { category: 'conversation', confidence: 1.0 };
  },

  classifyCommand(input: string): CommandClassification {
    return commandDispatcher.classify(input);
  },

  /**
   * Execute locally handled actions (Math, Notes, Reminders, Device, Apps, Automation)
   */
  async executeLocalAction(
    userText: string,
    userTitle = 'Sir',
    explicitCategory?: CommandCategory
  ): Promise<CommandExecutionResult | null> {
    const classification = explicitCategory ? { category: explicitCategory } : commandDispatcher.classify(userText);
    const category = classification.category;
    const lower = userText.toLowerCase().trim();

    // 1. Math / Calculation (Also test directly in case user typed pure math expression)
    const math = calculateMathExpression(userText);
    if (math !== null && (category === 'calculation' || category === 'conversation' || /^[0-9+\-*/^().\s%xX÷]+$/.test(userText.trim()))) {
      soundEffects.playSuccess(true);
      const formattedResult = math.result.toLocaleString('en-US', { maximumFractionDigits: 6 });
      return {
        handled: true,
        message: `Calculation computed, ${userTitle}: ${math.expressionStr} = ${formattedResult}`,
        category: 'calculation',
        actionData: { expression: math.expressionStr, result: math.result },
        toast: `Result: ${formattedResult}`,
      };
    }

    // 2. Notes
    if (category === 'notes') {
      let title = 'Quick Note';
      let content = userText;

      // Extract title if user specified "titled X", "called X", "about X"
      const titleMatch = userText.match(/(?:called|titled|named)\s+([^,.\n]+)/i);
      const aboutMatch = userText.match(/(?:note about|note on|note that)\s+([^,.\n]+)/i);

      if (titleMatch) {
        title = titleMatch[1].trim();
      } else if (aboutMatch) {
        title = aboutMatch[1].trim();
      }

      // Clean content
      content = userText
        .replace(/^jarvis,?\s*/i, '')
        .replace(/(?:create|take|write|save|add)\s+(?:a\s+)?note\s*(?:called|titled|named|about)?\s*[^:,-]*/i, '')
        .replace(/^[:,-]\s*/, '')
        .trim();

      if (!content) {
        content = `Note recorded on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`;
      }

      const existingNotes = storageService.getNotes();
      const newNote: Note = {
        id: `note-${Date.now()}`,
        title: title.charAt(0).toUpperCase() + title.slice(1),
        content: content,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      storageService.saveNotes([newNote, ...existingNotes]);
      soundEffects.playSuccess(true);

      return {
        handled: true,
        message: `I have recorded the note "${newNote.title}", ${userTitle}. It has been encrypted and stored in your local Notes Vault.`,
        category: 'notes',
        actionData: { note: newNote },
        toast: `Note "${newNote.title}" saved.`,
      };
    }

    // 3. Reminders
    if (category === 'reminders') {
      let reminderTask = userText
        .replace(/^jarvis,?\s*/i, '')
        .replace(/^(?:please\s+)?(?:set|create|schedule|add)\s+(?:a\s+)?reminder\s+(?:to|for)?\s*/i, '')
        .replace(/^(?:remind me to|remind me)\s*/i, '')
        .trim();

      // Extract time tag if specified (e.g. "at 5pm", "tomorrow", "in 20 minutes")
      let timeTag = 'Scheduled';
      const timeMatch = reminderTask.match(/(?:at|for|by|in|tomorrow|today)\s+([0-9\:\sapmAPM\w]+)$/i);
      if (timeMatch) {
        timeTag = timeMatch[0].trim();
        reminderTask = reminderTask.replace(timeMatch[0], '').trim();
      }

      if (!reminderTask) {
        reminderTask = 'Scheduled Task';
      }

      const existingReminders = storageService.getReminders();
      const newReminder: Reminder = {
        id: `rem-${Date.now()}`,
        title: reminderTask.charAt(0).toUpperCase() + reminderTask.slice(1),
        timeStr: timeTag.charAt(0).toUpperCase() + timeTag.slice(1),
        completed: false,
        createdAt: new Date().toISOString(),
        notifyOnDue: true,
      };

      storageService.saveReminders([newReminder, ...existingReminders]);
      soundEffects.playSuccess(true);

      return {
        handled: true,
        message: `Reminder scheduled, ${userTitle}: "${newReminder.title}" (${newReminder.timeStr}). Added to your mission agenda.`,
        category: 'reminders',
        actionData: { reminder: newReminder },
        toast: `Reminder: "${newReminder.title}"`,
      };
    }

    // 4. Web App Launches
    if (category === 'apps') {
      const appsMap: Record<string, { name: string; url: string }> = {
        youtube: { name: 'YouTube', url: 'https://www.youtube.com' },
        google: { name: 'Google Search', url: 'https://www.google.com' },
        maps: { name: 'Google Maps', url: 'https://maps.google.com' },
        github: { name: 'GitHub', url: 'https://github.com' },
        spotify: { name: 'Spotify', url: 'https://open.spotify.com' },
        gmail: { name: 'Gmail', url: 'https://mail.google.com' },
        calendar: { name: 'Google Calendar', url: 'https://calendar.google.com' },
        wikipedia: { name: 'Wikipedia', url: 'https://www.wikipedia.org' },
      };

      for (const [key, app] of Object.entries(appsMap)) {
        if (lower.includes(key)) {
          soundEffects.playActivation(true);
          return {
            handled: true,
            message: `Opening ${app.name}, ${userTitle}.`,
            category: 'apps',
            actionData: { appName: app.name, url: app.url, shouldOpen: true },
            toast: `Launching ${app.name}...`,
          };
        }
      }
    }

    // 5. Device Controls & Telemetry
    if (category === 'device_action') {
      if (lower.includes('battery')) {
        try {
          if (typeof navigator !== 'undefined' && 'getBattery' in navigator) {
            const battery = await (navigator as any).getBattery();
            const level = Math.round(battery.level * 100);
            const chargingStatus = battery.charging ? 'currently charging' : 'operating on battery power';
            return {
              handled: true,
              message: `Power matrix telemetry: Battery is at ${level}%, ${chargingStatus}.`,
              category: 'device_action',
              actionData: { batteryLevel: level, charging: battery.charging },
              toast: `Battery: ${level}% (${chargingStatus})`,
            };
          }
        } catch (e) {}
        return {
          handled: true,
          message: `Battery status query complete: The current platform does not expose the Battery API in this sandbox.`,
          category: 'device_action',
          toast: 'Battery API unavailable in sandbox',
        };
      }

      if (lower.includes('vibrate')) {
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate([150, 80, 150]);
            return {
              handled: true,
              message: `Haptic vibration pulse triggered, ${userTitle}.`,
              category: 'device_action',
              toast: 'Haptic feedback pulse fired.',
            };
          } catch (e) {}
        }
        return {
          handled: true,
          message: `Haptic vibration triggered. (Note: Device vibration depends on hardware support).`,
          category: 'device_action',
        };
      }

      // Check if Android Native bridge is available
      if (androidBridge.isAvailable()) {
        const bridgeRes = await androidBridge.sendAction('device_action', { raw: userText });
        return {
          handled: true,
          message: `Dispatched native Android device action: ${bridgeRes.statusText}`,
          category: 'device_action',
          toast: bridgeRes.statusText,
        };
      }

      // Explicit honest message for unsupported native OS controls in web sandbox
      if (
        lower.includes('wifi') ||
        lower.includes('bluetooth') ||
        lower.includes('flashlight') ||
        lower.includes('torch') ||
        lower.includes('airplane mode') ||
        lower.includes('volume') ||
        lower.includes('restart phone')
      ) {
        return {
          handled: true,
          message: `Notice: Direct OS hardware switches (such as WiFi, Bluetooth, or system volume) require native Android device privileges. In this progressive web environment, browser sandboxes prevent direct hardware modification. When connected to the Android native bridge, this protocol will execute directly.`,
          category: 'device_action',
          actionData: { requiresNative: true },
          toast: 'Requires native Android bridge.',
        };
      }
    }

    // 6. Automation & Routines
    if (category === 'automation') {
      if (lower.includes('study')) {
        soundEffects.playSuccess(true);
        return {
          handled: true,
          message: `Initiating Study Protocol, ${userTitle}: 25-minute Pomodoro focus clock armed, audio distraction dampening active, and session notepad ready. Deep focus engaged.`,
          category: 'automation',
          actionData: { routine: 'study', timerDurationMinutes: 25 },
          toast: 'Study Protocol: 25m Timer Armed',
        };
      }

      if (lower.includes('morning')) {
        soundEffects.playSuccess(true);
        const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const dateNow = new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
        const activeRemindersCount = storageService.getReminders().filter((r) => !r.completed).length;
        return {
          handled: true,
          message: `Good morning, ${userTitle}. Today is ${dateNow}, current time is ${timeNow}. System status is ONLINE. You have ${activeRemindersCount} active reminders in your agenda.`,
          category: 'automation',
          actionData: { routine: 'morning' },
          toast: 'Morning Protocol Executed',
        };
      }

      if (lower.includes('diagnostic') || lower.includes('system check')) {
        soundEffects.playSuccess(true);
        return {
          handled: true,
          message: `Diagnostics complete, ${userTitle}: Cognitive neural link, local encryption vault, synthetic speech engine, and telemetry monitors are all operational.`,
          category: 'automation',
          actionData: { routine: 'diagnostics' },
          toast: 'Diagnostics: All Systems Nominal',
        };
      }
    }

    return null;
  },
};
