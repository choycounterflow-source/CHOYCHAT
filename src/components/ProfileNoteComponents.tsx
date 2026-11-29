import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Clock, X, MessageSquare, User } from 'lucide-react';

export interface ProfileNoteRecord {
  userId: string;
  userName: string;
  text: string;
  emoji?: string;
  createdAt: string;
  expiresAt: string;
}

export function formatNoteTimeLeft(expiresAt: string): string {
  const diffMs = Date.parse(expiresAt) - Date.now();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return 'Expired';
  const totalMins = Math.ceil(diffMs / 60000);
  if (totalMins < 60) return `${totalMins}m left`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? `${hrs}h ${mins}m left` : `${hrs}h left`;
}

export function isProfileNoteActive(note?: ProfileNoteRecord | null): note is ProfileNoteRecord {
  if (!note || !note.text) return false;
  const expMs = Date.parse(note.expiresAt);
  return Number.isFinite(expMs) && expMs > Date.now();
}

const NOTE_EMOJIS = ['💬', '🎵', '🔥', '😎', '☕', '💪', '🙏', '🎮', '✨', '❤️'];

interface ProfileNoteComposerModalProps {
  open: boolean;
  currentNote?: ProfileNoteRecord | null;
  onClose: () => void;
  onSave: (text: string, emoji: string) => Promise<void>;
  onClear: () => Promise<void>;
}

export const ProfileNoteComposerModal: React.FC<ProfileNoteComposerModalProps> = ({
  open,
  currentNote,
  onClose,
  onSave,
  onClear,
}) => {
  const activeCurrent = isProfileNoteActive(currentNote) ? currentNote : null;
  const [text, setText] = useState(activeCurrent?.text || '');
  const [emoji, setEmoji] = useState(activeCurrent?.emoji || '💬');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const next = isProfileNoteActive(currentNote) ? currentNote : null;
      setText(next?.text || '');
      setEmoji(next?.emoji || '💬');
      setError(null);
    }
  }, [open, currentNote]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onSave(text.trim(), emoji);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save note.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await onClear();
      setText('');
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to clear note.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-black text-slate-950 dark:text-white">Profile Icon Note (24h)</h3>
            <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
              <Clock className="w-3 h-3 text-amber-500" /> Visible on your profile icon — expires in 24 hours like My Day
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {NOTE_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setEmoji(em)}
                className={`w-8 h-8 rounded-xl text-base flex items-center justify-center border transition ${
                  emoji === em
                    ? 'bg-amber-500/20 border-amber-500 scale-110'
                    : 'bg-slate-100 dark:bg-slate-800 border-transparent hover:border-slate-400'
                }`}
              >
                {em}
              </button>
            ))}
          </div>

          <div>
            <textarea
              rows={2}
              maxLength={100}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Share a quick thought on your profile icon..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-amber-500 resize-none"
            />
            <div className="text-[10px] text-slate-400 text-right mt-1">{text.length}/100</div>
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-600 dark:text-rose-300 text-xs font-bold">
              {error}
            </div>
          )}

          <div className="flex gap-2">
            {activeCurrent && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDelete()}
                className="px-3.5 py-2.5 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300 text-xs font-bold inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !text.trim()}
              className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow disabled:opacity-50"
            >
              {busy ? 'Sharing...' : activeCurrent ? 'Update 24h Note' : 'Share 24h Note'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ProfileNotesStripProps {
  currentUser: { id: string; name: string; avatar?: string };
  people: Array<{ id: string; name: string; avatar?: string }>;
  profileNotes: Record<string, ProfileNoteRecord>;
  getAvatar: (u: { id?: string; name?: string; avatar?: string }) => string;
  onOpenMyNoteEditor: () => void;
  onOpenProfile: (u: { id: string; name: string; avatar?: string }) => void;
  onOpenChat: (name: string) => void;
}

export const ProfileNotesStrip: React.FC<ProfileNotesStripProps> = ({
  currentUser,
  people,
  profileNotes,
  getAvatar,
  onOpenMyNoteEditor,
  onOpenProfile,
  onOpenChat,
}) => {
  const [inspectNote, setInspectNote] = useState<{
    note: ProfileNoteRecord;
    avatar: string;
  } | null>(null);

  const myNote = isProfileNoteActive(profileNotes[currentUser.id]) ? profileNotes[currentUser.id] : null;
  const activeOtherNotes = Object.values(profileNotes)
    .filter((n) => n.userId !== currentUser.id && isProfileNoteActive(n))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  return (
    <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs space-y-2">
      <div className="flex items-center justify-between">
        <div className="text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-amber-500" />
          <span>Profile Notes (Expires in 24h · My Day Style)</span>
        </div>
        <button
          type="button"
          onClick={onOpenMyNoteEditor}
          className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline"
        >
          {myNote ? 'Edit My Note' : '+ Add Note'}
        </button>
      </div>

      <div className="flex items-end gap-4 overflow-x-auto pb-1 pt-5">
        {/* Current User Note Bubble */}
        <button
          type="button"
          onClick={onOpenMyNoteEditor}
          className="relative flex flex-col items-center gap-1.5 shrink-0 group min-w-[74px]"
        >
          <div className="absolute -top-5 left-1/2 -translate-x-1/2 z-10 max-w-[96px] px-2 py-1 rounded-xl bg-amber-100 dark:bg-slate-800 border border-amber-400/70 dark:border-amber-500/50 text-[10px] font-bold text-slate-900 dark:text-amber-100 shadow-md truncate">
            {myNote ? `${myNote.emoji || '💬'} ${myNote.text}` : '+ Note'}
          </div>
          <div className="relative">
            <img
              src={getAvatar(currentUser)}
              alt={currentUser.name}
              className="w-12 h-12 rounded-full object-cover border-2 border-amber-500 bg-slate-100 dark:bg-slate-950 group-hover:scale-105 transition"
            />
            <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-amber-500 text-slate-950 border-2 border-white dark:border-slate-900 flex items-center justify-center shadow">
              <Plus className="w-3 h-3" />
            </span>
          </div>
          <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 truncate max-w-[72px]">
            {myNote ? formatNoteTimeLeft(myNote.expiresAt) : 'Your Note'}
          </span>
        </button>

        {/* Active Notes from Other Members */}
        {activeOtherNotes.map((note) => {
          const matchedPerson = people.find((p) => p.id === note.userId);
          const avatarUrl = getAvatar({
            id: note.userId,
            name: note.userName,
            avatar: matchedPerson?.avatar,
          });
          return (
            <button
              key={note.userId}
              type="button"
              onClick={() => setInspectNote({ note, avatar: avatarUrl })}
              className="relative flex flex-col items-center gap-1.5 shrink-0 group min-w-[74px]"
            >
              <div className="absolute -top-5 left-1/2 -translate-x-1/2 z-10 max-w-[98px] px-2 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[10px] font-bold text-slate-900 dark:text-white shadow-md truncate">
                {note.emoji || '💬'} {note.text}
              </div>
              <img
                src={avatarUrl}
                alt={note.userName}
                className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500 bg-slate-100 dark:bg-slate-950 group-hover:scale-105 transition"
              />
              <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 truncate max-w-[72px]">
                {note.userName}
              </span>
            </button>
          );
        })}
      </div>

      {/* Inspect Another Member's 24h Note */}
      {inspectNote && (
        <div className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4 text-center">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setInspectNote(null)}
                className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={inspectNote.avatar}
              alt={inspectNote.note.userName}
              className="w-16 h-16 rounded-full object-cover border-2 border-emerald-500 mx-auto"
            />
            <div>
              <h4 className="text-base font-black text-slate-950 dark:text-white">{inspectNote.note.userName}</h4>
              <p className="text-[11px] text-amber-600 dark:text-amber-400 font-bold">
                {formatNoteTimeLeft(inspectNote.note.expiresAt)}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white">
              {inspectNote.note.emoji || '💬'} {inspectNote.note.text}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const n = inspectNote.note;
                  setInspectNote(null);
                  onOpenProfile({ id: n.userId, name: n.userName });
                }}
                className="flex-1 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold inline-flex items-center justify-center gap-1"
              >
                <User className="w-3.5 h-3.5" /> Profile
              </button>
              <button
                type="button"
                onClick={() => {
                  const name = inspectNote.note.userName;
                  setInspectNote(null);
                  onOpenChat(name);
                }}
                className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1"
              >
                <MessageSquare className="w-3.5 h-3.5" /> Reply in Chat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
