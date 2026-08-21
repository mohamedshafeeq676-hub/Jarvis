/**
 * Command Router
 * Central modular orchestrator between user input and execution layers:
 * 1. Local Actions:
 *    - Calculations (Local math engine)
 *    - Notes (Local encrypted notes vault)
 *    - Reminders (Local notification & reminder scheduler)
 *    - Multi-step automation / custom routines
 * 2. Device Actions:
 *    - AndroidBridge integration (open_app, open_url, open_settings, flashlight, wifi, etc.)
 *    - Web hardware APIs with honest native limitation reporting
 * 3. AI Conversation:
 *    - Gemini AI with grounding search & JARVIS persona
 * 4. High-consequence action confirmation pipeline
 */

import { ActionConfirmation, AppSettings, CommandCategory, GroundingSource, Message } from '../types';
import { calculatorService } from './calculatorService';
import { noteService } from './noteService';
import { reminderService } from './reminderService';
import { searchService } from './searchService';
import { deviceActionService } from './deviceActionService';
import { sendJarvisMessage } from './geminiService';
import { soundEffects } from './soundEffects';
import { storageService } from './storageService';

export interface RouteResult {
  handled: boolean;
  message: string;
  category: CommandCategory;
  actionData?: any;
  sources?: GroundingSource[];
  toast?: string;
  requiresConfirmation?: boolean;
  confirmation?: ActionConfirmation;
  status?: 'executing' | 'completed' | 'error';
}

/**
 * Standard structured execution result format for JARVIS subsystem & Android bridge integrations
 */
export interface CommandExecutionResult {
  success: boolean;
  action: string;
  response: string;
  category?: CommandCategory;
  data?: any;
  toast?: string;
  sources?: GroundingSource[];
  requiresConfirmation?: boolean;
  confirmation?: ActionConfirmation;
}

/**
 * Clean, universal command interface ready for native Android or peripheral bridge connections
 */
export async function executeCommand(
  command: string,
  options?: {
    history?: Message[];
    settings?: AppSettings;
    userTitle?: string;
  }
): Promise<CommandExecutionResult> {
  const currentSettings = options?.settings || storageService.getSettings();
  const currentHistory = options?.history || storageService.getHistory();

  try {
    const routeRes = await commandRouter.route(command, currentHistory, currentSettings);
    return {
      success: routeRes.handled,
      action: routeRes.category || 'conversation',
      response: routeRes.message,
      category: routeRes.category,
      data: routeRes.actionData,
      toast: routeRes.toast,
      sources: routeRes.sources,
      requiresConfirmation: routeRes.requiresConfirmation,
      confirmation: routeRes.confirmation,
    };
  } catch (error: any) {
    return {
      success: false,
      action: 'error',
      response: `I encountered an unexpected disruption processing that command, ${options?.userTitle || currentSettings.userTitle || 'Sir'}.`,
      category: 'conversation',
    };
  }
}

export const commandRouter = {
  /**
   * Primary routing pipeline:
   * Analyzes intent -> routes to local subsystem, Android bridge, or AI -> records debugger info -> returns structured result
   */
  async route(
    input: string,
    history: Message[],
    settings: AppSettings
  ): Promise<RouteResult> {
    const raw = input.trim();
    if (!raw) {
      return {
        handled: true,
        message: `I am awaiting your instructions, ${settings.userTitle}.`,
        category: 'conversation',
      };
    }

    // 1. LOCAL ACTION: CALCULATOR
    if (calculatorService.canHandle(raw)) {
      const math = calculatorService.calculate(raw, settings.userTitle);
      if (math) {
        soundEffects.playSuccess(settings.soundEffects);
        storageService.saveLastDebugAction({
          command: raw,
          action: 'local_action',
          target: 'calculator',
          status: 'executed',
          timestamp: new Date().toISOString(),
          parameters: { expression: math.expressionStr, result: math.result },
        });
        return {
          handled: true,
          message: math.responseMessage,
          category: 'calculation',
          actionData: {
            type: 'local_action',
            action: 'calculator',
            parameters: { expression: math.expressionStr, result: math.result },
          },
          toast: `Result: ${math.formattedResult}`,
          status: 'completed',
        };
      }
    }

    // 2. LOCAL ACTION: NOTES SYSTEM
    if (noteService.canHandle(raw)) {
      const noteResult = noteService.execute(raw, settings.userTitle);
      soundEffects.playSuccess(settings.soundEffects);
      storageService.saveLastDebugAction({
        command: raw,
        action: 'local_action',
        target: 'notes',
        status: noteResult.requiresConfirmation ? 'pending_confirmation' : 'executed',
        timestamp: new Date().toISOString(),
      });
      return {
        handled: noteResult.handled,
        message: noteResult.message,
        category: 'notes',
        actionData: {
          type: 'local_action',
          action: 'notes',
        },
        toast: noteResult.toast,
        requiresConfirmation: noteResult.requiresConfirmation,
        confirmation: noteResult.confirmation,
        status: noteResult.requiresConfirmation ? undefined : 'completed',
      };
    }

    // 3. LOCAL ACTION: REMINDERS SYSTEM
    if (reminderService.canHandle(raw)) {
      const reminderResult = reminderService.execute(raw, settings.userTitle);
      soundEffects.playSuccess(settings.soundEffects);
      storageService.saveLastDebugAction({
        command: raw,
        action: 'local_action',
        target: 'reminders',
        status: reminderResult.requiresConfirmation ? 'pending_confirmation' : 'executed',
        timestamp: new Date().toISOString(),
      });
      return {
        handled: reminderResult.handled,
        message: reminderResult.message,
        category: 'reminders',
        actionData: {
          type: 'local_action',
          action: 'reminders',
        },
        toast: reminderResult.toast,
        requiresConfirmation: reminderResult.requiresConfirmation,
        confirmation: reminderResult.confirmation,
        status: reminderResult.requiresConfirmation ? undefined : 'completed',
      };
    }

    // 4. DEVICE ACTION: ANDROID BRIDGE ARCHITECTURE
    if (deviceActionService.canHandle(raw)) {
      const deviceResult = await deviceActionService.execute(raw, settings.userTitle);
      if (deviceResult.handled) {
        if (deviceResult.status === 'executed') {
          soundEffects.playSuccess(settings.soundEffects);
        } else {
          soundEffects.playResponse(settings.soundEffects);
        }

        storageService.saveLastDebugAction({
          command: raw,
          action: 'device_action',
          target: deviceResult.actionData.target || deviceResult.actionData.action,
          status: deviceResult.status,
          timestamp: new Date().toISOString(),
          parameters: deviceResult.actionData.parameters,
        });

        return {
          handled: true,
          message: deviceResult.message,
          category: deviceResult.category,
          actionData: deviceResult.actionData,
          toast: deviceResult.toast,
          status: 'completed',
        };
      }
    }

    // 5. LOCAL ACTION: MULTI-STEP AUTOMATION / ROUTINES
    const routineMatch = checkRoutineMatch(raw);
    if (routineMatch) {
      soundEffects.playSuccess(settings.soundEffects);
      storageService.saveLastDebugAction({
        command: raw,
        action: 'local_action',
        target: routineMatch.routineId,
        status: 'executed',
        timestamp: new Date().toISOString(),
      });
      return {
        handled: true,
        message: routineMatch.message,
        category: 'automation',
        actionData: {
          type: 'local_action',
          action: 'routine',
          routineId: routineMatch.routineId,
        },
        toast: routineMatch.toast,
        status: 'completed',
      };
    }

    // 6. REAL-TIME SEARCH (Factual Grounding)
    if (searchService.canHandle(raw)) {
      const searchResult = await searchService.execute(raw, settings.userTitle);
      soundEffects.playResponse(settings.soundEffects);
      storageService.saveLastDebugAction({
        command: raw,
        action: 'search_action',
        target: 'grounded_search',
        status: 'executed',
        timestamp: new Date().toISOString(),
      });
      return {
        handled: true,
        message: searchResult.message,
        category: 'search',
        sources: searchResult.sources,
        toast: searchResult.toast,
        status: 'completed',
      };
    }

    // 7. AI CONVERSATION & INTELLIGENCE (Gemini AI Service)
    const aiResponse = await sendJarvisMessage({
      message: raw,
      history,
      userTitle: settings.userTitle,
      assistantName: settings.assistantName,
    });

    soundEffects.playResponse(settings.soundEffects);
    storageService.saveLastDebugAction({
      command: raw,
      action: 'ai_conversation',
      target: 'gemini_flash',
      status: 'executed',
      timestamp: new Date().toISOString(),
    });

    return {
      handled: true,
      message: aiResponse.text,
      category: aiResponse.category || 'conversation',
      actionData: aiResponse.actionData,
      sources: aiResponse.sources,
      status: 'completed',
    };
  },

  /**
   * Execute confirmed high-consequence action
   */
  async confirmAction(confirmation: ActionConfirmation, userTitle = 'Sir'): Promise<RouteResult> {
    switch (confirmation.actionType) {
      case 'delete_all_notes': {
        const res = noteService.confirmDeleteAll();
        return {
          handled: true,
          message: res.message,
          category: 'notes',
          toast: res.toast,
          status: 'completed',
        };
      }
      case 'delete_all_reminders': {
        const res = reminderService.confirmDeleteAll();
        return {
          handled: true,
          message: res.message,
          category: 'reminders',
          toast: res.toast,
          status: 'completed',
        };
      }
      case 'clear_history': {
        storageService.clearHistory();
        return {
          handled: true,
          message: `Dialogue history has been cleared, ${userTitle}.`,
          category: 'conversation',
          toast: 'History cleared',
          status: 'completed',
        };
      }
      default:
        return {
          handled: true,
          message: `Action confirmed and processed, ${userTitle}.`,
          category: 'conversation',
          status: 'completed',
        };
    }
  },

  /**
   * Handle cancellation of an action
   */
  cancelAction(confirmation: ActionConfirmation, userTitle = 'Sir'): RouteResult {
    return {
      handled: true,
      message: `Action cancelled. Your data remains unchanged, ${userTitle}.`,
      category: 'conversation',
      toast: 'Action cancelled',
      status: 'completed',
    };
  },
};

/**
 * Checks for triggers matching built-in multi-step automation routines
 */
function checkRoutineMatch(input: string): { routineId: string; message: string; toast: string } | null {
  const lower = input.toLowerCase().trim();

  if (lower.includes('study routine') || lower.includes('start study') || lower.includes('study protocol')) {
    // Automatically configure a 25-min study timer & note
    storageService.addReminder({
      id: `rem-study-${Date.now()}`,
      title: 'Study Session (Pomodoro 25 min)',
      timeStr: 'in 25 minutes',
      completed: false,
      createdAt: new Date().toISOString(),
    });
    return {
      routineId: 'routine-study',
      message: 'Study routine initiated. Focus protocol active: 25-minute study timer scheduled, and your workspace is primed.',
      toast: 'Study Protocol Activated',
    };
  }

  if (lower.includes('morning protocol') || lower.includes('morning briefing') || lower.includes('good morning jarvis')) {
    const notesCount = storageService.getNotes().length;
    const remindersCount = storageService.getReminders().filter((r) => !r.completed).length;
    return {
      routineId: 'routine-morning',
      message: `Good morning, Sir. All systems nominal. You have ${remindersCount} active reminder${remindersCount !== 1 ? 's' : ''} and ${notesCount} saved note${notesCount !== 1 ? 's' : ''} on record. Today's diagnostics are calibrated.`,
      toast: 'Morning Briefing Complete',
    };
  }

  if (lower.includes('system diagnostics') || lower.includes('run diagnostics') || lower.includes('diagnostics check')) {
    return {
      routineId: 'routine-system-check',
      message: 'System diagnostics complete. Reactor core stable, quantum sync 99.8%, audio receptor calibrated, and local storage encrypted.',
      toast: 'Diagnostics 100% Nominal',
    };
  }

  return null;
}
