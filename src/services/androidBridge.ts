/**
 * Android Bridge Interface for JARVIS Native Companion
 * Handles abstract device action execution and native Android bridge detection.
 */

export interface DeviceActionPayload {
  type: 'device_action';
  action: 'open_app' | 'open_url' | 'open_settings' | 'flashlight' | 'wifi' | 'bluetooth' | 'battery' | 'haptics' | string;
  target?: string;
  parameters?: Record<string, any>;
  status?: 'requires_android_bridge' | 'executed' | 'unsupported';
}

export interface AndroidBridgeResponse {
  success: boolean;
  status: 'executed' | 'requires_android_bridge' | 'unsupported' | 'error';
  message: string;
  action: DeviceActionPayload;
}

export interface NativeAndroidBridge {
  execute?(actionJson: string): string;
  isAvailable?(): boolean;
}

declare global {
  interface Window {
    AndroidBridge?: NativeAndroidBridge;
    Android?: NativeAndroidBridge;
  }
}

export const androidBridgeService = {
  /**
   * Check if a real native Android bridge interface is injected by WebView / APK
   */
  isConnected(): boolean {
    if (typeof window === 'undefined') return false;
    return !!(window.AndroidBridge || window.Android);
  },

  /**
   * Return capability matrix
   */
  getCapabilities(): Array<{ id: string; name: string; description: string; available: boolean }> {
    const connected = this.isConnected();
    return [
      { id: 'app_launching', name: 'App launching', description: 'Deep link & launch native Android applications', available: connected },
      { id: 'android_settings', name: 'Android settings', description: 'System configuration & preferences panel', available: connected },
      { id: 'flashlight', name: 'Flashlight', description: 'Hardware camera LED torch activation', available: connected },
      { id: 'device_automation', name: 'Future device automation', description: 'Background device telemetry & actions', available: connected },
    ];
  },

  /**
   * Execute device action through native bridge if present, or return structured requires_android_bridge status
   */
  async execute(action: DeviceActionPayload, userTitle = 'Sir'): Promise<AndroidBridgeResponse> {
    if (this.isConnected()) {
      try {
        const bridge = window.AndroidBridge || window.Android;
        if (bridge?.execute) {
          const res = bridge.execute(JSON.stringify(action));
          const parsed = typeof res === 'string' ? JSON.parse(res) : res;
          return {
            success: true,
            status: 'executed',
            message: parsed.message || `Device action completed on Android subsystem, ${userTitle}.`,
            action: { ...action, status: 'executed' },
          };
        }
      } catch (e) {
        console.warn('Native Android bridge execution error:', e);
      }
    }

    // Browser limitation: Web version cannot control native Android directly
    return {
      success: false,
      status: 'requires_android_bridge',
      message: `That action requires the Android bridge, ${userTitle}.`,
      action: { ...action, status: 'requires_android_bridge' },
    };
  },
};
