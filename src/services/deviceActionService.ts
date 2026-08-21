/**
 * Device Action Service
 * Bridges structured device intents to the Android Bridge architecture.
 * Enforces strict honesty: if no native bridge is connected, returns status: 'requires_android_bridge'.
 */

import { androidBridgeService, DeviceActionPayload } from './androidBridge';

export interface DeviceActionResult {
  handled: boolean;
  message: string;
  category: 'device_action' | 'apps';
  status: 'executed' | 'requires_android_bridge' | 'unsupported';
  actionData: DeviceActionPayload;
  toast?: string;
}

function cleanCommand(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^(hey\s+|ok\s+|hi\s+|hello\s+)?(jarvis|friday|edith|veronica)[,:\s-]*/i, '')
    .replace(/^(please\s+|could\s+you\s+|can\s+you\s+|would\s+you\s+|i\s+want\s+you\s+to\s+|help\s+me\s+|tell\s+me\s+)/i, '')
    .trim();
}

export const deviceActionService = {
  /**
   * Determine if input is a device or application command
   */
  canHandle(input: string): boolean {
    const lower = cleanCommand(input);

    // App launches
    if (
      lower.startsWith('open youtube') ||
      lower.startsWith('launch youtube') ||
      lower.startsWith('open google') ||
      lower.startsWith('launch google') ||
      lower.startsWith('open maps') ||
      lower.startsWith('open google maps') ||
      lower.startsWith('launch maps') ||
      lower.startsWith('open spotify') ||
      lower.startsWith('launch spotify') ||
      lower.startsWith('open github') ||
      lower.startsWith('open gmail') ||
      lower.startsWith('open calendar') ||
      lower.startsWith('open browser') ||
      lower.startsWith('open chrome')
    ) {
      return true;
    }

    // Android Settings & System Actions
    if (
      lower.includes('android settings') ||
      lower.includes('phone settings') ||
      lower === 'open settings' ||
      lower === 'settings' ||
      lower.includes('reboot phone') ||
      lower.includes('restart phone')
    ) {
      return true;
    }

    // Flashlight & Hardware Controls
    if (
      lower.includes('flashlight') ||
      lower.includes('torch') ||
      lower.startsWith('turn on wifi') ||
      lower.startsWith('turn off wifi') ||
      lower.startsWith('turn on bluetooth') ||
      lower.startsWith('turn off bluetooth') ||
      lower.startsWith('change ringtone') ||
      lower.startsWith('vibrate phone') ||
      lower.startsWith('test haptics') ||
      lower.includes('battery status') ||
      lower.includes('battery level') ||
      lower.includes('check battery')
    ) {
      return true;
    }

    return false;
  },

  /**
   * Parse user command into structured DeviceActionPayload
   */
  parseAction(input: string): DeviceActionPayload | null {
    const lower = cleanCommand(input);

    // 1. OPEN YOUTUBE
    if (lower.includes('youtube')) {
      return {
        type: 'device_action',
        action: 'open_app',
        target: 'youtube',
        parameters: {},
      };
    }

    // 2. OPEN GOOGLE
    if (lower.includes('google') && !lower.includes('maps')) {
      return {
        type: 'device_action',
        action: 'open_url',
        target: 'https://www.google.com',
        parameters: {},
      };
    }

    // 3. OPEN MAPS
    if (lower.includes('maps')) {
      return {
        type: 'device_action',
        action: 'open_app',
        target: 'maps',
        parameters: {},
      };
    }

    // 4. OPEN SPOTIFY
    if (lower.includes('spotify')) {
      return {
        type: 'device_action',
        action: 'open_app',
        target: 'spotify',
        parameters: {},
      };
    }

    // 5. OPEN GITHUB
    if (lower.includes('github')) {
      return {
        type: 'device_action',
        action: 'open_url',
        target: 'https://github.com',
        parameters: {},
      };
    }

    // 6. OPEN GMAIL
    if (lower.includes('gmail')) {
      return {
        type: 'device_action',
        action: 'open_app',
        target: 'gmail',
        parameters: {},
      };
    }

    // 7. ANDROID SETTINGS
    if (
      lower.includes('android settings') ||
      lower.includes('phone settings') ||
      lower === 'open settings' ||
      lower === 'settings'
    ) {
      return {
        type: 'device_action',
        action: 'open_settings',
        target: 'android_settings',
        parameters: {},
      };
    }

    // 8. FLASHLIGHT
    if (lower.includes('flashlight') || lower.includes('torch')) {
      const mode = lower.includes('off') ? 'off' : 'toggle';
      return {
        type: 'device_action',
        action: 'flashlight',
        target: mode,
        parameters: { mode },
      };
    }

    // 9. WIFI
    if (lower.includes('wifi')) {
      const state = lower.includes('off') ? 'disable' : 'enable';
      return {
        type: 'device_action',
        action: 'wifi',
        target: state,
        parameters: { state },
      };
    }

    // 10. BLUETOOTH
    if (lower.includes('bluetooth')) {
      const state = lower.includes('off') ? 'disable' : 'enable';
      return {
        type: 'device_action',
        action: 'bluetooth',
        target: state,
        parameters: { state },
      };
    }

    // 11. BATTERY
    if (lower.includes('battery')) {
      return {
        type: 'device_action',
        action: 'battery',
        target: 'status',
        parameters: {},
      };
    }

    // 12. HAPTICS
    if (lower.includes('vibrate') || lower.includes('haptics')) {
      return {
        type: 'device_action',
        action: 'haptics',
        target: 'pulse',
        parameters: {},
      };
    }

    // Generic Open App/URL
    const matchOpen = lower.match(/^open\s+([a-z0-9_.-]+)/i);
    if (matchOpen) {
      return {
        type: 'device_action',
        action: 'open_app',
        target: matchOpen[1],
        parameters: {},
      };
    }

    return null;
  },

  /**
   * Execute the requested device action via Android Bridge or report honest requirement
   */
  async execute(input: string, userTitle = 'Sir'): Promise<DeviceActionResult> {
    const actionPayload = this.parseAction(input);

    if (!actionPayload) {
      return {
        handled: false,
        message: `Unknown device action.`,
        category: 'device_action',
        status: 'unsupported',
        actionData: { type: 'device_action', action: 'unknown' },
      };
    }

    // Check if real Android Bridge is connected
    const bridgeResponse = await androidBridgeService.execute(actionPayload, userTitle);

    if (bridgeResponse.status === 'executed') {
      return {
        handled: true,
        message: bridgeResponse.message,
        category: 'device_action',
        status: 'executed',
        actionData: bridgeResponse.action,
        toast: `Executed: ${actionPayload.action}`,
      };
    }

    // Honest reporting when in browser sandbox
    return {
      handled: true,
      message: `That action requires the Android bridge, ${userTitle}.`,
      category: 'device_action',
      status: 'requires_android_bridge',
      actionData: {
        ...actionPayload,
        status: 'requires_android_bridge',
      },
      toast: 'Requires Android Bridge',
    };
  },
};
