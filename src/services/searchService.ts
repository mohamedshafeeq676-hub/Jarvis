/**
 * Search Service
 * Dedicated modular service for executing web searches and factual data queries.
 */
import { GroundingSource } from '../types';

export interface SearchResult {
  handled: boolean;
  message: string;
  category: 'search';
  sources?: GroundingSource[];
  toast?: string;
}

export const searchService = {
  /**
   * Determine if input is a search request
   */
  canHandle(input: string): boolean {
    const lower = input.toLowerCase().trim();
    if (
      lower.startsWith('search for') ||
      lower.startsWith('search the web for') ||
      lower.startsWith('search google for') ||
      lower.startsWith('google ') ||
      lower.startsWith('web search ') ||
      lower.startsWith('find information on') ||
      lower.startsWith('look up ') ||
      lower.startsWith('what is the weather') ||
      lower.startsWith('what is the news') ||
      lower.startsWith('latest news about') ||
      lower.startsWith('current price of')
    ) {
      return true;
    }
    return false;
  },

  /**
   * Execute real web search query via server API
   */
  async execute(input: string, userTitle = 'Sir'): Promise<SearchResult> {
    let query = input.trim();
    query = query.replace(/^(jarvis,?\s*)/i, '');
    query = query.replace(/^(please\s+)?(search\s+(the\s+web\s+|google\s+)?for|google|web\s+search|find\s+information\s+on|look\s+up)\s*/i, '');
    query = query.trim();

    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query || input, userTitle }),
      });

      if (!response.ok) {
        throw new Error(`Search HTTP ${response.status}`);
      }

      const data = await response.json();
      return {
        handled: true,
        message: data.text || `Search completed for "${query}".`,
        category: 'search',
        sources: data.sources || [],
        toast: `Search completed: "${query.slice(0, 24)}"`,
      };
    } catch (err) {
      console.warn('[SearchService] Web search failed:', err);
      return {
        handled: true,
        message: `External search is currently unavailable. Please verify your network connection.`,
        category: 'search',
        toast: 'Search uplink unavailable',
      };
    }
  },
};
