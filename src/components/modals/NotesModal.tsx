import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Plus, Trash2, FileText, Search, Edit3, Save, Calendar, Check } from 'lucide-react';
import { Note } from '../../types';
import { soundEffects } from '../../services/soundEffects';

interface NotesModalProps {
  isOpen: boolean;
  onClose: () => void;
  notes: Note[];
  onSaveNotes: (notes: Note[]) => void;
  soundEffectsEnabled: boolean;
}

export const NotesModal: React.FC<NotesModalProps> = ({
  isOpen,
  onClose,
  notes,
  onSaveNotes,
  soundEffectsEnabled,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  if (!isOpen) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const contentVal = newContent.trim() || newTitle.trim();
    const note: Note = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: newTitle.trim(),
      content: contentVal,
      category: 'General',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSaveNotes([note, ...notes]);
    setNewTitle('');
    setNewContent('');
    setIsCreating(false);
    soundEffects.playSuccess(soundEffectsEnabled);
  };

  const handleDelete = (id: string) => {
    onSaveNotes(notes.filter((n) => n.id !== id));
    soundEffects.playClick(soundEffectsEnabled);
  };

  const handleStartEdit = (note: Note) => {
    setEditingId(note.id);
    setEditTitle(note.title);
    setEditContent(note.content);
  };

  const handleSaveEdit = (id: string) => {
    if (!editTitle.trim()) return;
    onSaveNotes(
      notes.map((n) =>
        n.id === id
          ? {
              ...n,
              title: editTitle.trim(),
              content: editContent.trim() || editTitle.trim(),
              updatedAt: new Date().toISOString(),
            }
          : n
      )
    );
    setEditingId(null);
    soundEffects.playSuccess(soundEffectsEnabled);
  };

  const filteredNotes = notes.filter(
    (n) =>
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatCreationDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="w-full max-w-lg bg-[#050811]/95 border border-cyan-500/20 rounded-3xl p-5 shadow-2xl glow-cyan-artistic flex flex-col max-h-[85vh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 text-emerald-400">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-cyber font-light tracking-[0.2em] text-base text-cyan-200">
                  Notes & Memory Vault
                </h3>
                <p className="text-xs text-white/40">
                  Encrypted local memory ({notes.length} note{notes.length === 1 ? '' : 's'} stored)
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

          {/* Search & New Note Toggle */}
          <div className="py-3 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes vault..."
                className="w-full bg-white/5 border border-white/10 rounded-full pl-9 pr-3 py-1.5 text-xs text-white/90 placeholder-white/30 focus:outline-none focus:border-cyan-400 font-sans"
              />
            </div>

            <button
              onClick={() => {
                soundEffects.playClick(soundEffectsEnabled);
                setIsCreating(!isCreating);
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-mono transition-all shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isCreating ? 'Cancel' : 'New Note'}</span>
            </button>
          </div>

          {/* New Note Form */}
          {isCreating && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleCreate}
              className="mb-3 p-3.5 bg-white/5 border border-cyan-500/30 rounded-2xl space-y-2.5"
            >
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Note Title (e.g. JARVIS development started today)..."
                required
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-1.5 text-xs text-cyan-200 focus:outline-none focus:border-cyan-400 font-medium"
              />
              <textarea
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="Note contents (optional if same as title)..."
                rows={3}
                className="w-full bg-black/50 border border-white/15 rounded-xl p-2.5 text-xs text-white/90 focus:outline-none focus:border-cyan-400 resize-none font-sans"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs font-mono tracking-wider transition-colors shadow-lg shadow-emerald-950/40"
              >
                SAVE NOTE TO VAULT
              </button>
            </motion.form>
          )}

          {/* Notes List */}
          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 font-sans">
            {filteredNotes.length === 0 ? (
              <div className="p-8 text-center text-white/40">
                <FileText className="w-9 h-9 text-white/20 mx-auto mb-2" />
                <p className="text-xs font-mono">No notes found in local vault.</p>
                <p className="text-[10px] text-white/30 mt-1">
                  Say "Create a note saying..." to save a new note.
                </p>
              </div>
            ) : (
              filteredNotes.map((note) => {
                const isEditing = editingId === note.id;
                return (
                  <div
                    key={note.id}
                    className="bg-white/[0.03] border border-white/10 hover:border-cyan-400/40 rounded-2xl p-3.5 shadow transition-all group"
                  >
                    {isEditing ? (
                      <div className="space-y-2">
                        <div className="text-[10px] font-mono text-cyan-400">EDITING NOTE</div>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full bg-black/60 border border-cyan-500/40 rounded-xl px-2.5 py-1.5 text-xs text-cyan-200 font-bold focus:outline-none"
                        />
                        <textarea
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          rows={3}
                          className="w-full bg-black/60 border border-white/20 rounded-xl p-2 text-xs text-white/90 resize-none font-sans focus:outline-none"
                        />
                        <div className="flex justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-3 py-1 text-xs text-white/40 hover:text-white transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(note.id)}
                            className="flex items-center gap-1.5 px-3.5 py-1 text-xs rounded-full bg-emerald-500 text-slate-950 font-mono font-bold hover:bg-emerald-400 transition-colors"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>Save Changes</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <h4 className="font-cyber tracking-wider font-semibold text-xs text-cyan-200">
                            {note.title}
                          </h4>
                          <div className="flex items-center gap-1 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => handleStartEdit(note)}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/50 hover:text-cyan-300 transition-colors"
                              title="Edit note"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(note.id)}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-white/50 hover:text-rose-400 transition-colors"
                              title="Delete note"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {note.content && (
                          <p className="text-xs text-white/70 whitespace-pre-line leading-relaxed font-sans mb-2">
                            {note.content}
                          </p>
                        )}

                        <div className="mt-2 pt-2 border-t border-white/5 text-[10px] font-mono text-white/40 flex items-center justify-between">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-cyan-400/60" />
                            Created: {formatCreationDate(note.createdAt)}
                          </span>
                          {note.updatedAt && note.updatedAt !== note.createdAt && (
                            <span className="text-white/30 text-[9px]">
                              Edited: {formatCreationDate(note.updatedAt)}
                            </span>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
