import { CommandCategory, GroundingSource, Message } from '../types';

export interface ChatResponse {
  text: string;
  category: CommandCategory;
  actionData?: any;
  sources?: GroundingSource[];
  timestamp: string;
}

export async function sendJarvisMessage(params: {
  message: string;
  history: Message[];
  userTitle?: string;
  assistantName?: string;
}): Promise<ChatResponse> {
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: params.message,
        history: params.history.map((m) => ({
          role: m.role,
          text: m.text,
        })),
        userTitle: params.userTitle || 'Sir',
        assistantName: params.assistantName || 'JARVIS',
      }),
    });

    if (!res.ok) {
      throw new Error(`Server status ${res.status}`);
    }

    const data = await res.json();
    return data;
  } catch (error: any) {
    console.error('JARVIS API Link internal error:', error?.message || error);
    return {
      text: 'Neural link temporarily unavailable. Please try again.',
      category: 'conversation',
      timestamp: new Date().toISOString(),
    };
  }
}

export async function performGroundedSearch(query: string, userTitle: string = 'Sir'): Promise<{ text: string; sources: GroundingSource[] }> {
  try {
    const res = await fetch('/api/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, userTitle }),
    });

    if (!res.ok) {
      throw new Error(`Search status ${res.status}`);
    }

    return await res.json();
  } catch (error: any) {
    console.error('JARVIS Search Link internal error:', error?.message || error);
    return {
      text: 'Neural link temporarily unavailable. Please try again.',
      sources: [],
    };
  }
}

