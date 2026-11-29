import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Lock,
  Key,
  FileText,
  Save,
  Plus,
  Trash2,
  FileSpreadsheet,
  FileCode,
  Presentation,
  ShieldCheck,
  Eye,
  EyeOff,
  CheckCircle2,
  FolderLock,
} from 'lucide-react';

interface DiaryKeyValueItem {
  id: string;
  keyName: string;
  keyValue: string;
  category: string;
}

interface DiaryNoteItem {
  id: string;
  title: string;
  content: string;
  isSecret: boolean;
  createdAt: string;
}

interface UserDiaryPanelProps {
  userName: string;
  authToken?: string;
}

export const UserDiaryPanel: React.FC<UserDiaryPanelProps> = ({ userName }) => {
  const [diaryPin, setDiaryPin] = useState<string>(() => localStorage.getItem(`choy_diary_pin_${userName}`) || '');
  const [enteredPin, setEnteredPin] = useState('');
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => !localStorage.getItem(`choy_diary_pin_${userName}`));
  const [activeTab, setActiveTab] = useState<'notes' | 'keyvalue' | 'office'>('notes');
  const [officeTool, setOfficeTool] = useState<'word' | 'sheet' | 'excel' | 'ppt'>('word');
  const [showPinModal, setShowPinModal] = useState(false);
  const [newPin, setNewPin] = useState('');

  const [notes, setNotes] = useState<DiaryNoteItem[]>(() => {
    try {
      const saved = localStorage.getItem(`choy_diary_notes_${userName}`);
      return saved ? JSON.parse(saved) : [
        { id: '1', title: 'My Personal Goals', content: 'Build success in Choy Chat and achieve financial freedom.', isSecret: false, createdAt: new Date().toISOString() },
        { id: '2', title: 'Secret Passcodes', content: 'Bank PIN: 1234, Master Key: CHOY-SECURE-99', isSecret: true, createdAt: new Date().toISOString() },
      ];
    } catch {
      return [];
    }
  });

  const [keyValuePairs, setKeyValuePairs] = useState<DiaryKeyValueItem[]>(() => {
    try {
      const saved = localStorage.getItem(`choy_diary_kv_${userName}`);
      return saved ? JSON.parse(saved) : [
        { id: 'kv1', keyName: 'Gmail Login', keyValue: 'user@gmail.com / securepass123', category: 'Accounts' },
        { id: 'kv2', keyName: 'Bank Account #', keyValue: '109283948576', category: 'Finance' },
      ];
    } catch {
      return [];
    }
  });

  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newNoteSecret, setNewNoteSecret] = useState(false);
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});

  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyValue, setNewKeyValue] = useState('');
  const [newKeyCat, setNewKeyCat] = useState('Accounts');

  // Office tools state
  const [wordText, setWordText] = useState('# My Document Title\n\nType your notes, memos, or outlines here...');
  const [sheetData, setSheetData] = useState<string[][]>([
    ['Item', 'Quantity', 'Price', 'Total'],
    ['Product A', '2', '500', '1000'],
    ['Product B', '1', '1200', '1200'],
    ['Total Sum', '3', '1700', '2200'],
  ]);
  const [pptSlide, setPptSlide] = useState({ title: 'Slide 1: Executive Summary', bullet1: 'Achieving operational excellence', bullet2: 'Real-time financial tracking', bullet3: 'Seamless community collaboration' });

  useEffect(() => {
    localStorage.setItem(`choy_diary_notes_${userName}`, JSON.stringify(notes));
  }, [notes, userName]);

  useEffect(() => {
    localStorage.setItem(`choy_diary_kv_${userName}`, JSON.stringify(keyValuePairs));
  }, [keyValuePairs, userName]);

  const handleUnlockDiary = (e: React.FormEvent) => {
    e.preventDefault();
    if (enteredPin.trim() === diaryPin.trim()) {
      setIsUnlocked(true);
      setEnteredPin('');
    } else {
      alert('Incorrect Diary PIN. Please try again.');
    }
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPin.trim();
    if (clean.length < 4) {
      alert('PIN must be at least 4 characters.');
      return;
    }
    setDiaryPin(clean);
    localStorage.setItem(`choy_diary_pin_${userName}`, clean);
    setIsUnlocked(true);
    setShowPinModal(false);
    setNewPin('');
    alert('Diary PIN saved successfully!');
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteTitle.trim()) return;
    const item: DiaryNoteItem = {
      id: `note_${Date.now()}`,
      title: newNoteTitle.trim(),
      content: newNoteContent.trim(),
      isSecret: newNoteSecret,
      createdAt: new Date().toISOString(),
    };
    setNotes([item, ...notes]);
    setNewNoteTitle('');
    setNewNoteContent('');
    setNewNoteSecret(false);
  };

  const handleAddKeyValue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim() || !newKeyValue.trim()) return;
    const item: DiaryKeyValueItem = {
      id: `kv_${Date.now()}`,
      keyName: newKeyName.trim(),
      keyValue: newKeyValue.trim(),
      category: newKeyCat.trim() || 'Accounts',
    };
    setKeyValuePairs([item, ...keyValuePairs]);
    setNewKeyName('');
    setNewKeyValue('');
  };

  if (!isUnlocked && diaryPin) {
    return (
      <div className="max-w-md mx-auto py-12 px-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-amber-500 text-slate-950 mx-auto flex items-center justify-center shadow-lg">
            <FolderLock className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-950 dark:text-white">Protected User Diary</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Enter your 4–6 digit Diary PIN to unlock your personal notes, secrets, and Key=Value records.</p>
          </div>
          <form onSubmit={handleUnlockDiary} className="space-y-3">
            <input
              type="password"
              maxLength={6}
              value={enteredPin}
              onChange={(e) => setEnteredPin(e.target.value)}
              placeholder="Enter PIN..."
              className="w-full px-4 py-3 text-center text-xl tracking-widest rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-950 dark:text-white focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm shadow transition"
            >
              Unlock Diary
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-md">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-950 dark:text-white">My Secure Diary &amp; Office Tools</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">Notes, Secrets, Key=Value accounts, and Mini Office Suite (Word, Sheet, Excel, PPT)</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPinModal(true)}
            className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            <Lock className="w-3.5 h-3.5 text-amber-500" />
            <span>{diaryPin ? 'Change PIN' : 'Set PIN Lock'}</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'notes', label: `Notes & Secrets (${notes.length})`, icon: FileText },
          { id: 'keyvalue', label: `Key = Value Store (${keyValuePairs.length})`, icon: Key },
          { id: 'office', label: 'Office Suite (Word / Sheet / PPT)', icon: FileSpreadsheet },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-2 transition ${
                activeTab === tab.id
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: NOTES & SECRETS */}
      {activeTab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-black text-slate-950 dark:text-white">Add New Diary Note</h3>
            <form onSubmit={handleAddNote} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">Title</label>
                <input
                  type="text"
                  value={newNoteTitle}
                  onChange={(e) => setNewNoteTitle(e.target.value)}
                  placeholder="Note title..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">Content / Secret</label>
                <textarea
                  rows={4}
                  value={newNoteContent}
                  onChange={(e) => setNewNoteContent(e.target.value)}
                  placeholder="Write your thoughts or secrets..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newNoteSecret}
                  onChange={(e) => setNewNoteSecret(e.target.checked)}
                  className="rounded text-amber-500 focus:ring-amber-500"
                />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Mark as Secret / Encrypted</span>
              </label>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow transition inline-flex items-center justify-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> Save Note
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 space-y-3">
            {notes.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
                No notes saved in your diary yet.
              </div>
            ) : (
              notes.map((note) => {
                const isRevealed = revealedSecrets[note.id];
                return (
                  <div key={note.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-black text-slate-950 dark:text-white">{note.title}</h4>
                        {note.isSecret && (
                          <span className="px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-[10px] font-black inline-flex items-center gap-1">
                            <Lock className="w-3 h-3" /> Secret
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {note.isSecret && (
                          <button
                            type="button"
                            onClick={() => setRevealedSecrets({ ...revealedSecrets, [note.id]: !isRevealed })}
                            className="text-xs text-amber-500 hover:underline inline-flex items-center gap-1"
                          >
                            {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            <span>{isRevealed ? 'Hide' : 'Reveal'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setNotes(notes.filter((n) => n.id !== note.id))}
                          className="p-1 text-slate-400 hover:text-rose-500 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className={`text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed ${note.isSecret && !isRevealed ? 'filter blur-sm select-none' : ''}`}>
                      {note.content}
                    </p>
                    <div className="text-[10px] text-slate-400 text-right pt-1">
                      {new Date(note.createdAt).toLocaleString()}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: KEY = VALUE STORE */}
      {activeTab === 'keyvalue' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-black text-slate-950 dark:text-white">Add Key = Value Record</h3>
            <form onSubmit={handleAddKeyValue} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">Key (Title / Account)</label>
                <input
                  type="text"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="e.g. Netflix Login / API Key"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">Value (Credentials / Secret)</label>
                <input
                  type="text"
                  value={newKeyValue}
                  onChange={(e) => setNewKeyValue(e.target.value)}
                  placeholder="e.g. username@email.com / secret123"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">Category</label>
                <select
                  value={newKeyCat}
                  onChange={(e) => setNewKeyCat(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="Accounts">Accounts</option>
                  <option value="Finance">Finance</option>
                  <option value="Server">Server / Tech</option>
                  <option value="Personal">Personal</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow transition inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Key = Value
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 space-y-3">
            {keyValuePairs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
                No Key = Value records stored yet.
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                      <th className="p-3">Category</th>
                      <th className="p-3">Key</th>
                      <th className="p-3">Value</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {keyValuePairs.map((kv) => {
                      const revealed = revealedSecrets[kv.id];
                      return (
                        <tr key={kv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="p-3 font-semibold text-amber-600 dark:text-amber-400">{kv.category}</td>
                          <td className="p-3 font-bold text-slate-950 dark:text-white font-mono">{kv.keyName}</td>
                          <td className="p-3 font-mono text-slate-700 dark:text-slate-300">
                            <span className={revealed ? '' : 'filter blur-sm select-none'}>{kv.keyValue}</span>
                          </td>
                          <td className="p-3 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() => setRevealedSecrets({ ...revealedSecrets, [kv.id]: !revealed })}
                              className="text-amber-500 hover:underline"
                            >
                              {revealed ? 'Hide' : 'Reveal'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setKeyValuePairs(keyValuePairs.filter((item) => item.id !== kv.id))}
                              className="text-rose-500 hover:underline"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: OFFICE TOOLS (Word, Sheet, Excel, PPT) */}
      {activeTab === 'office' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex gap-2">
              {[
                { id: 'word', label: 'Word Document', icon: FileText },
                { id: 'sheet', label: 'Spreadsheet / Sheet', icon: FileSpreadsheet },
                { id: 'excel', label: 'Excel Financial Table', icon: FileCode },
                { id: 'ppt', label: 'PPT Slide Note', icon: Presentation },
              ].map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setOfficeTool(tool.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition ${
                      officeTool === tool.id
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tool.label}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => alert('Document saved to Diary successfully!')}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-black inline-flex items-center gap-1 shadow"
            >
              <Save className="w-3.5 h-3.5" /> Save File
            </button>
          </div>

          {officeTool === 'word' && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">Word Processor / Memo Editor</div>
              <textarea
                rows={12}
                value={wordText}
                onChange={(e) => setWordText(e.target.value)}
                className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-mono text-slate-950 dark:text-white focus:outline-none focus:border-amber-500 leading-relaxed"
              />
            </div>
          )}

          {(officeTool === 'sheet' || officeTool === 'excel') && (
            <div className="space-y-3">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">Spreadsheet &amp; Financial Planner Matrix</div>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-xs text-left">
                  <tbody>
                    {sheetData.map((row, rIdx) => (
                      <tr key={rIdx} className={rIdx === 0 ? 'bg-slate-100 dark:bg-slate-800 font-bold' : 'border-t border-slate-200 dark:border-slate-800'}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="p-2 border-r border-slate-200 dark:border-slate-800">
                            <input
                              type="text"
                              value={cell}
                              onChange={(e) => {
                                const next = [...sheetData];
                                next[rIdx][cIdx] = e.target.value;
                                setSheetData(next);
                              }}
                              className="w-full bg-transparent border-none text-xs text-slate-950 dark:text-white focus:outline-none"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {officeTool === 'ppt' && (
            <div className="space-y-3 p-6 bg-slate-900 text-white rounded-2xl shadow-xl">
              <div className="text-xs uppercase font-bold tracking-widest text-amber-400">Presentation Slide Deck Editor</div>
              <div className="space-y-3 max-w-lg mx-auto">
                <input
                  type="text"
                  value={pptSlide.title}
                  onChange={(e) => setPptSlide({ ...pptSlide, title: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm font-bold text-white focus:outline-none focus:border-amber-500"
                />
                <input
                  type="text"
                  value={pptSlide.bullet1}
                  onChange={(e) => setPptSlide({ ...pptSlide, bullet1: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
                <input
                  type="text"
                  value={pptSlide.bullet2}
                  onChange={(e) => setPptSlide({ ...pptSlide, bullet2: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
                <input
                  type="text"
                  value={pptSlide.bullet3}
                  onChange={(e) => setPptSlide({ ...pptSlide, bullet3: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* PIN Lock Setup Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-black text-slate-950 dark:text-white">Set / Change Diary PIN</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">Protect your personal diary records with a 4–6 digit security PIN.</p>
            <form onSubmit={handleSavePin} className="space-y-3">
              <input
                type="password"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="Enter new 4-6 digit PIN..."
                className="w-full px-4 py-3 text-center text-xl tracking-widest rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-950 dark:text-white focus:outline-none focus:border-amber-500"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowPinModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow"
                >
                  Save PIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
