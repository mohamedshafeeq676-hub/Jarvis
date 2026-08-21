/**
 * Note Service
 * Dedicated modular service for managing user notes in persistent local browser storage.
 * Directly handles CRUD operations without relying on AI simulation.
 */
import { ActionConfirmation, Note } from '../types';
import { storageService } from './storageService';

export interface NoteOperationResult {
  handled: boolean;
  message: string;
  category: 'notes';
  toast?: string;
  notesList?: Note[];
  requiresConfirmation?: boolean;
  confirmation?: ActionConfirmation;
}

/**
 * Strips conversation filler words, bot call signs, and politeness markers
 */
function cleanCommandPrefix(input: string): string {
  return input
    .trim()
    .replace(/^(hey\s+|ok\s+|hi\s+|hello\s+)?(jarvis|friday|edith|veronica)[,:\s-]*/i, '')
    .replace(/^(please\s+|could\s+you\s+|can\s+you\s+|would\s+you\s+|i\s+want\s+you\s+to\s+|help\s+me\s+|tell\s+me\s+)/i, '')
    .trim();
}

export const noteService = {
  /**
   * Determine if user input is intended for the note service
   */
  canHandle(input: string): boolean {
    const clean = cleanCommandPrefix(input);
    const lower = clean.toLowerCase().trim().replace(/[.!?]+$/, '');

    // 1. Show / List notes / What's in my notes
    if (
      lower === 'show my notes' ||
      lower === 'show notes' ||
      lower === 'list notes' ||
      lower === 'list my notes' ||
      lower === 'view notes' ||
      lower === 'view my notes' ||
      lower === 'what are my notes' ||
      lower === "what's in my notes" ||
      lower === 'what is in my notes' ||
      lower === 'whats in my notes' ||
      lower === 'read my notes' ||
      lower === 'open notes' ||
      lower === 'open my notes' ||
      lower === 'display notes' ||
      lower === 'display my notes' ||
      lower === 'check my notes' ||
      lower === 'check notes' ||
      lower === 'my notes'
    ) {
      return true;
    }

    // 2. Clear / Delete all notes
    if (
      lower === 'clear all my notes' ||
      lower === 'clear all notes' ||
      lower === 'clear my notes' ||
      lower === 'clear notes' ||
      lower === 'delete all my notes' ||
      lower === 'delete all notes' ||
      lower === 'delete my notes' ||
      lower === 'delete notes' ||
      lower === 'erase all notes' ||
      lower === 'remove all notes' ||
      lower === 'wipe all notes'
    ) {
      return true;
    }

    // 3. Delete specific note
    if (
      lower.startsWith('delete note') ||
      lower.startsWith('delete my note') ||
      lower.startsWith('delete the note') ||
      lower.startsWith('remove note') ||
      lower.startsWith('remove my note') ||
      lower.startsWith('remove the note') ||
      lower.startsWith('erase note') ||
      lower.startsWith('erase my note')
    ) {
      return true;
    }

    // 4. Create / Add / Remember note
    if (
      lower.startsWith('create a note') ||
      lower.startsWith('create note') ||
      lower.startsWith('add this to my notes') ||
      lower.startsWith('add to my notes') ||
      lower.startsWith('add to notes') ||
      lower.startsWith('add this note') ||
      lower.startsWith('add a note') ||
      lower.startsWith('add note') ||
      lower.startsWith('new note') ||
      lower.startsWith('take a note') ||
      lower.startsWith('take note') ||
      lower.startsWith('remember this') ||
      lower.startsWith('remember that') ||
      lower.startsWith('remember ') ||
      lower.startsWith('make a note') ||
      lower.startsWith('make note') ||
      lower.startsWith('write a note') ||
      lower.startsWith('write note') ||
      lower.startsWith('save a note') ||
      lower.startsWith('save note')
    ) {
      return true;
    }

    return false;
  },

  /**
   * Execute Note operations locally and synchronously against storage
   */
  execute(input: string, userTitle = 'Sir'): NoteOperationResult {
    const clean = cleanCommandPrefix(input);
    const lower = clean.toLowerCase().trim().replace(/[.!?]+$/, '');

    // 1. SHOW NOTES
    if (
      lower === 'show my notes' ||
      lower === 'show notes' ||
      lower === 'list notes' ||
      lower === 'list my notes' ||
      lower === 'view notes' ||
      lower === 'view my notes' ||
      lower === 'what are my notes' ||
      lower === 'read my notes' ||
      lower === 'open notes' ||
      lower === 'open my notes' ||
      lower === 'display notes' ||
      lower === 'display my notes' ||
      lower === 'check my notes' ||
      lower === 'check notes' ||
      lower === 'my notes'
    ) {
      const notes = storageService.getNotes();
      if (notes.length === 0) {
        return {
          handled: true,
          message: `You have no saved notes in your vault, ${userTitle}.`,
          category: 'notes',
          notesList: [],
          toast: 'Notes Vault is empty',
        };
      }

      const formatted = notes
        .map(
          (n, idx) =>
            `${idx + 1}. ${n.title}${n.content && n.content !== n.title ? ` — ${n.content}` : ''}`
        )
        .join('\n');

      return {
        handled: true,
        message: `I found ${notes.length} saved note${notes.length > 1 ? 's' : ''} in your vault:\n\n${formatted}`,
        category: 'notes',
        notesList: notes,
        toast: `Loaded ${notes.length} notes`,
      };
    }

    // 2. DELETE ALL NOTES (Requires confirmation)
    if (
      lower === 'clear all my notes' ||
      lower === 'clear all notes' ||
      lower === 'clear my notes' ||
      lower === 'clear notes' ||
      lower === 'delete all my notes' ||
      lower === 'delete all notes' ||
      lower === 'delete my notes' ||
      lower === 'delete notes' ||
      lower === 'erase all notes' ||
      lower === 'remove all notes' ||
      lower === 'wipe all notes'
    ) {
      const notes = storageService.getNotes();
      if (notes.length === 0) {
        return {
          handled: true,
          message: `You have no saved notes to delete, ${userTitle}.`,
          category: 'notes',
          notesList: [],
        };
      }

      return {
        handled: true,
        message: `I found ${notes.length} note${notes.length > 1 ? 's' : ''}. Do you want me to delete all of them?`,
        category: 'notes',
        requiresConfirmation: true,
        confirmation: {
          actionId: `confirm-del-notes-${Date.now()}`,
          actionType: 'delete_all_notes',
          prompt: `Delete all ${notes.length} notes from your vault?`,
          itemCount: notes.length,
        },
      };
    }

    // 3. DELETE SPECIFIC NOTE
    if (
      lower.startsWith('delete note') ||
      lower.startsWith('delete my note') ||
      lower.startsWith('delete the note') ||
      lower.startsWith('remove note') ||
      lower.startsWith('remove my note') ||
      lower.startsWith('remove the note') ||
      lower.startsWith('erase note') ||
      lower.startsWith('erase my note')
    ) {
      const notes = storageService.getNotes();
      // Extract target query
      let query = clean
        .replace(/^(delete|remove|erase)\s+(my\s+|the\s+)?note\s*(about|saying|for|regarding|called|titled)?\s*/i, '')
        .replace(/[.!?]+$/, '')
        .trim();

      if (!query) {
        return {
          handled: true,
          message: `Which note would you like me to delete, ${userTitle}? Or you can say "clear all notes".`,
          category: 'notes',
        };
      }

      const match = notes.find(
        (n) =>
          n.title.toLowerCase().includes(query.toLowerCase()) ||
          n.content.toLowerCase().includes(query.toLowerCase())
      );

      if (match) {
        storageService.deleteNote(match.id);
        return {
          handled: true,
          message: `Done. I've deleted the note: "${match.title}".`,
          category: 'notes',
          toast: `Note "${match.title}" deleted`,
        };
      } else {
        return {
          handled: true,
          message: `I couldn't find a note matching "${query}" in your vault, ${userTitle}.`,
          category: 'notes',
        };
      }
    }

    // 4. CREATE / ADD / REMEMBER NOTE
    let text = clean;

    // Pattern A: "Add this to my notes: ..." or "Add to my notes: ..."
    if (/^add\s+(this\s+)?to\s+(my\s+)?notes?\s*[:\-]?\s*/i.test(text)) {
      text = text.replace(/^add\s+(this\s+)?to\s+(my\s+)?notes?\s*[:\-]?\s*/i, '');
    }
    // Pattern B: "Remember this: ..." or "Remember that: ..."
    else if (/^remember\s+(this|that)\s*[:\-]?\s*/i.test(text)) {
      text = text.replace(/^remember\s+(this|that)\s*[:\-]?\s*/i, '');
    }
    // Pattern C: "Create a note saying ..." / "Take a note saying ..." / "Make a note: ..."
    else {
      text = text.replace(
        /^(create|add|take|make|write|save)\s+(a\s+|this\s+)?note\s*(:|saying|that|for|about)?\s*/i,
        ''
      );
    }

    // Clean leading/trailing quotes or punctuation if present
    text = text.trim();
    if (text.startsWith('"') && text.endsWith('"') && text.length > 2) {
      text = text.slice(1, -1).trim();
    } else if (text.startsWith("'") && text.endsWith("'") && text.length > 2) {
      text = text.slice(1, -1).trim();
    }

    // Strip trailing period if it was just sentence punctuation
    if (text.endsWith('.') && !text.endsWith('..') && !text.includes('\n')) {
      text = text.slice(0, -1).trim();
    }

    if (!text) {
      return {
        handled: true,
        message: `What would you like me to record in the note, ${userTitle}?`,
        category: 'notes',
      };
    }

    // Set Title and Content
    // For single-line or direct statements: Title = text, Content = text
    let title = text;
    let content = text;

    // If explicit "Title: X\nContent: Y"
    const explicitMatch = text.match(/title\s*:\s*(.+?)(?:\n|content\s*:)([\s\S]*)/i);
    if (explicitMatch) {
      title = explicitMatch[1].trim();
      content = explicitMatch[2].replace(/^content\s*:\s*/i, '').trim() || title;
    } else if (text.includes('\n')) {
      const lines = text.split('\n');
      title = lines[0].trim();
      content = text.trim();
    }

    // Capitalize first character of title cleanly
    if (title.length > 0) {
      title = title.charAt(0).toUpperCase() + title.slice(1);
    }
    if (content.length > 0) {
      content = content.charAt(0).toUpperCase() + content.slice(1);
    }

    const newNote: Note = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      content,
      category: 'General',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Save directly to localStorage
    storageService.addNote(newNote);

    return {
      handled: true,
      message: `Done. I've saved that note: "${title}".`,
      category: 'notes',
      toast: `Note saved: "${title}"`,
    };
  },

  /**
   * Execute confirmed deletion of all notes
   */
  confirmDeleteAll(): NoteOperationResult {
    storageService.clearAllNotes();
    return {
      handled: true,
      message: 'Done. All notes have been deleted from your vault.',
      category: 'notes',
      toast: 'All notes deleted',
    };
  },
};
