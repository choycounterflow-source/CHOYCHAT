import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  Eye,
  EyeOff,
  FolderLock,
  Cloud,
  Upload,
  Download,
  RefreshCw,
  Check,
  CheckCircle2,
  Copy,
  AlertTriangle,
  HardDrive,
} from 'lucide-react';
import { copyCsvToClipboard, logCsvToAdminDiary } from '../utils/adminCsvDiary';
import { AdminCsvDiaryPanel } from './AdminCsvDiaryPanel';

interface DiaryKeyValueItem {
  id: string;
  keyName: string;
  keyValue: string;
  category: string;
  createdAt?: string;
}

interface DiaryNoteItem {
  id: string;
  title: string;
  content: string;
  isSecret: boolean;
  createdAt: string;
}

interface DiaryOfficeDocs {
  wordTitle: string;
  wordText: string;
  sheetTitle: string;
  sheetData: string[][];
  excelTitle: string;
  excelData: string[][];
  pptTitle: string;
  pptSlide: {
    title: string;
    bullet1: string;
    bullet2: string;
    bullet3: string;
  };
}

interface DiaryFileItem {
  id: string;
  userId: string;
  fileName: string;
  category: 'word' | 'sheet' | 'excel' | 'ppt' | 'note' | 'upload';
  mimeType: string;
  sizeBytes: number;
  storageProvider: 'r2' | 'local';
  storageKey: string;
  r2Bucket?: string;
  createdAt: string;
}

interface DiaryApiPayload {
  userId: string;
  hasPin: boolean;
  notes: DiaryNoteItem[];
  keyValuePairs: DiaryKeyValueItem[];
  officeDocs: DiaryOfficeDocs;
  files: DiaryFileItem[];
  lastR2SyncedAt?: string;
  r2Bucket?: string;
  r2Configured: boolean;
  bucketName: string;
  updatedAt: string;
}

interface UserDiaryPanelProps {
  userId?: string;
  userName: string;
  authToken?: string;
  isAdmin?: boolean;
  syncTick?: number;
}

const DEFAULT_OFFICE_DOCS: DiaryOfficeDocs = {
  wordTitle: 'My Document',
  wordText: '# My Document Title\n\nType your notes, memos, or outlines here...',
  sheetTitle: 'Budget Sheet',
  sheetData: [
    ['Item', 'Quantity', 'Price', 'Total'],
    ['Product A', '2', '500', '1000'],
    ['Product B', '1', '1200', '1200'],
    ['Total Sum', '3', '1700', '2200'],
  ],
  excelTitle: 'Financial Table',
  excelData: [
    ['Account / Category', 'Debit (PHP)', 'Credit (PHP)', 'Balance'],
    ['Savings Reserve', '0', '5000', '5000'],
    ['Operating Expense', '1250', '0', '3750'],
    ['Net Cashflow', '1250', '5000', '3750'],
  ],
  pptTitle: 'Presentation Deck',
  pptSlide: {
    title: 'Slide 1: Executive Summary',
    bullet1: 'Achieving operational excellence',
    bullet2: 'Real-time financial tracking',
    bullet3: 'Seamless community collaboration',
  },
};

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function escapeCsvCell(val: string): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function escapeXmlText(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const UserDiaryPanel: React.FC<UserDiaryPanelProps> = ({
  userId,
  userName,
  authToken,
  isAdmin = false,
  syncTick = 0,
}) => {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [diaryToken, setDiaryToken] = useState('');
  const [enteredPin, setEnteredPin] = useState('');
  const [r2Configured, setR2Configured] = useState(false);
  const [bucketName, setBucketName] = useState('choychat');
  const [lastR2SyncedAt, setLastR2SyncedAt] = useState<string | null>(null);

  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'notes' | 'keyvalue' | 'office' | 'files' | 'admin_csv'>('notes');
  const [copiedOfficeCsv, setCopiedOfficeCsv] = useState(false);
  const [officeTool, setOfficeTool] = useState<'word' | 'sheet' | 'excel' | 'ppt'>('word');
  const [showPinModal, setShowPinModal] = useState(false);
  const [newPin, setNewPin] = useState('');

  const [notes, setNotes] = useState<DiaryNoteItem[]>([]);
  const [keyValuePairs, setKeyValuePairs] = useState<DiaryKeyValueItem[]>([]);
  const [officeDocs, setOfficeDocs] = useState<DiaryOfficeDocs>(DEFAULT_OFFICE_DOCS);
  const [savedFiles, setSavedFiles] = useState<DiaryFileItem[]>([]);

  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newNoteSecret, setNewNoteSecret] = useState(false);
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});

  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyValue, setNewKeyValue] = useState('');
  const [newKeyCat, setNewKeyCat] = useState('Accounts');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const buildHeaders = useCallback(
    (extra?: Record<string, string>, overrideDiaryToken?: string): Record<string, string> => {
      const tokenToUse = overrideDiaryToken !== undefined ? overrideDiaryToken : diaryToken;
      return {
        'X-Requested-With': 'XMLHttpRequest',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...(tokenToUse ? { 'X-Diary-Token': tokenToUse } : {}),
        ...(extra || {}),
      };
    },
    [authToken, diaryToken]
  );

  const applyDiaryPayload = useCallback((d: DiaryApiPayload) => {
    setHasPin(Boolean(d.hasPin));
    setIsLocked(false);
    setNotes(Array.isArray(d.notes) ? d.notes : []);
    setKeyValuePairs(Array.isArray(d.keyValuePairs) ? d.keyValuePairs : []);
    setOfficeDocs(d.officeDocs || DEFAULT_OFFICE_DOCS);
    setSavedFiles(Array.isArray(d.files) ? d.files : []);
    setR2Configured(Boolean(d.r2Configured));
    if (d.bucketName) setBucketName(d.bucketName);
    setLastR2SyncedAt(d.lastR2SyncedAt || null);
  }, []);

  const loadDiary = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/choy/diary', {
        method: 'GET',
        credentials: 'include',
        headers: buildHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load Diary.');
      }
      setR2Configured(Boolean(data.r2Configured ?? data.diary?.r2Configured));
      if (data.bucketName || data.diary?.bucketName) {
        setBucketName(data.bucketName || data.diary.bucketName);
      }
      if (data.locked) {
        setHasPin(true);
        setIsLocked(true);
        setLastR2SyncedAt(data.lastR2SyncedAt || null);
      } else if (data.diary) {
        applyDiaryPayload(data.diary as DiaryApiPayload);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not load Diary from backend.');
    } finally {
      setLoading(false);
    }
  }, [buildHeaders, applyDiaryPayload]);

  useEffect(() => {
    void loadDiary();
  }, [userId, userName, loadDiary]);

  const showTempNotice = (msg: string) => {
    setErrorMsg(null);
    setNotice(msg);
    setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, 4500);
  };

  const persistDiaryState = async (
    nextNotes: DiaryNoteItem[],
    nextKv: DiaryKeyValueItem[],
    nextOffice: DiaryOfficeDocs,
    successMsg?: string
  ) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/choy/diary/save', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          notes: nextNotes,
          keyValuePairs: nextKv,
          officeDocs: nextOffice,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save diary.');
      }
      if (data.diary) {
        applyDiaryPayload(data.diary as DiaryApiPayload);
      }
      if (data.r2Warning) {
        setErrorMsg(`Saved to server DB, but Cloudflare R2 sync warning: ${data.r2Warning}`);
      } else if (successMsg) {
        showTempNotice(
          data.r2Synced
            ? `${successMsg} Synced to Cloudflare R2 (${data.diary?.bucketName || bucketName}).`
            : `${successMsg} Saved to backend.`
        );
      }
      return true;
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Save failed.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleUnlockDiary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enteredPin.trim() || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/choy/diary/verify-pin', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ pin: enteredPin.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Incorrect Diary PIN.');
      }
      if (data.diaryToken) {
        setDiaryToken(data.diaryToken);
      }
      if (data.diary) {
        applyDiaryPayload(data.diary as DiaryApiPayload);
      }
      setEnteredPin('');
      showTempNotice('Diary unlocked.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unlock failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPin.trim();
    if (clean.length < 4 || clean.length > 12) {
      setErrorMsg('PIN must be 4 to 12 characters.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/choy/diary/pin', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ newPin: clean }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update Diary PIN.');
      }
      if (data.diaryToken) setDiaryToken(data.diaryToken);
      if (data.diary) applyDiaryPayload(data.diary as DiaryApiPayload);
      setShowPinModal(false);
      setNewPin('');
      showTempNotice('Diary PIN updated and backed up!');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save PIN.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemovePin = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/choy/diary/pin', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ removePin: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to remove Diary PIN.');
      }
      setDiaryToken('');
      if (data.diary) applyDiaryPayload(data.diary as DiaryApiPayload);
      setShowPinModal(false);
      setNewPin('');
      showTempNotice('Diary PIN lock removed.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to remove PIN.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteTitle.trim() || busy) return;
    const item: DiaryNoteItem = {
      id: `note_${Date.now()}`,
      title: newNoteTitle.trim(),
      content: newNoteContent.trim(),
      isSecret: newNoteSecret,
      createdAt: new Date().toISOString(),
    };
    const nextNotes = [item, ...notes];
    setNotes(nextNotes);
    setNewNoteTitle('');
    setNewNoteContent('');
    setNewNoteSecret(false);
    await persistDiaryState(nextNotes, keyValuePairs, officeDocs, 'Note saved!');
  };

  const handleDeleteNote = async (noteId: string) => {
    const nextNotes = notes.filter((n) => n.id !== noteId);
    setNotes(nextNotes);
    await persistDiaryState(nextNotes, keyValuePairs, officeDocs, 'Note deleted!');
  };

  const handleAddKeyValue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim() || !newKeyValue.trim() || busy) return;
    const item: DiaryKeyValueItem = {
      id: `kv_${Date.now()}`,
      keyName: newKeyName.trim(),
      keyValue: newKeyValue.trim(),
      category: newKeyCat.trim() || 'Accounts',
      createdAt: new Date().toISOString(),
    };
    const nextKv = [item, ...keyValuePairs];
    setKeyValuePairs(nextKv);
    setNewKeyName('');
    setNewKeyValue('');
    await persistDiaryState(notes, nextKv, officeDocs, 'Key = Value saved!');
  };

  const handleDeleteKeyValue = async (kvId: string) => {
    const nextKv = keyValuePairs.filter((item) => item.id !== kvId);
    setKeyValuePairs(nextKv);
    await persistDiaryState(notes, nextKv, officeDocs, 'Record removed!');
  };

  const handleSaveOfficeWorkspace = async () => {
    await persistDiaryState(notes, keyValuePairs, officeDocs, 'Office workspace saved!');
  };

  const handleExportCurrentOfficeToR2 = async () => {
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      // 1) Persist workspace state first
      await fetch('/api/choy/diary/save', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ notes, keyValuePairs, officeDocs }),
      });

      // 2) Export current Office tab as an actual file saved in Cloudflare R2
      let fileName = 'diary-document.md';
      let content = '';
      let mimeType = 'text/markdown; charset=utf-8';
      const category: DiaryFileItem['category'] = officeTool;

      if (officeTool === 'word') {
        const base = (officeDocs.wordTitle || 'word-document').replace(/[^a-zA-Z0-9_-]+/g, '_');
        fileName = `${base}.md`;
        content = officeDocs.wordText;
        mimeType = 'text/markdown; charset=utf-8';
      } else if (officeTool === 'sheet' || officeTool === 'excel') {
        const isExcel = officeTool === 'excel';
        const base = ((isExcel ? officeDocs.excelTitle : officeDocs.sheetTitle) || officeTool).replace(/[^a-zA-Z0-9_-]+/g, '_');
        fileName = `${base}.csv`;
        const grid = isExcel ? officeDocs.excelData : officeDocs.sheetData;
        content = grid.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
        mimeType = 'text/csv; charset=utf-8';
      } else {
        const base = (officeDocs.pptTitle || 'presentation-slide').replace(/[^a-zA-Z0-9_-]+/g, '_');
        fileName = `${base}.html`;
        mimeType = 'text/html; charset=utf-8';
        content = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>${escapeXmlText(officeDocs.pptSlide.title)}</title></head>
<body style="font-family:system-ui,sans-serif;background:#0f172a;color:#f8fafc;padding:48px;">
  <h1 style="color:#fbbf24;">${escapeXmlText(officeDocs.pptSlide.title)}</h1>
  <ul style="font-size:20px;line-height:1.8;">
    <li>${escapeXmlText(officeDocs.pptSlide.bullet1)}</li>
    <li>${escapeXmlText(officeDocs.pptSlide.bullet2)}</li>
    <li>${escapeXmlText(officeDocs.pptSlide.bullet3)}</li>
  </ul>
</body>
</html>`;
      }

      const res = await fetch('/api/choy/diary/files', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ fileName, content, mimeType, category }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save office file to cloud.');
      }
      if (data.diary) {
        applyDiaryPayload(data.diary as DiaryApiPayload);
      }
      if ((officeTool === 'sheet' || officeTool === 'excel') && isAdmin) {
        void logCsvToAdminDiary({
          title: `Diary ${officeTool === 'excel' ? officeDocs.excelTitle : officeDocs.sheetTitle}`,
          fileName,
          source: 'Diary Office Suite',
          csvContent: content,
          rowCount: activeGrid.length,
          authToken,
          isAdmin: true,
        });
      }
      showTempNotice(
        data.file?.storageProvider === 'r2'
          ? `Saved "${data.file.fileName}" directly to Cloudflare R2 (${data.file.r2Bucket || bucketName})!`
          : `Saved "${data.file?.fileName || fileName}" to backend storage!`
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save file.');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadDiaryFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const arrayBuf = await file.arrayBuffer();
      const res = await fetch('/api/choy/diary/files', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders({
          'Content-Type': file.type || 'application/octet-stream',
          'X-Diary-Filename': encodeURIComponent(file.name),
          'X-Diary-Category': 'upload',
        }),
        body: arrayBuf,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Upload failed.');
      }
      if (data.diary) {
        applyDiaryPayload(data.diary as DiaryApiPayload);
      }
      showTempNotice(
        data.file?.storageProvider === 'r2'
          ? `Uploaded "${data.file.fileName}" to Cloudflare R2 (${data.file.r2Bucket || bucketName})!`
          : `Uploaded "${data.file?.fileName || file.name}" to server storage!`
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadDiaryFile = async (file: DiaryFileItem) => {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/choy/diary/files/${encodeURIComponent(file.id)}`, {
        method: 'GET',
        credentials: 'include',
        headers: buildHeaders(),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { error?: string }).error || 'Download failed.');
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = file.fileName || 'diary-file';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to download file.');
    }
  };

  const handleDeleteDiaryFile = async (file: DiaryFileItem) => {
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/choy/diary/files/${encodeURIComponent(file.id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: buildHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete file.');
      }
      if (data.diary) {
        applyDiaryPayload(data.diary as DiaryApiPayload);
      }
      showTempNotice(`Deleted "${file.fileName}".`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSyncNowToR2 = async () => {
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/choy/diary/sync-r2', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders({ 'Content-Type': 'application/json' }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Cloudflare R2 sync failed.');
      }
      if (data.diary) {
        applyDiaryPayload(data.diary as DiaryApiPayload);
      }
      showTempNotice(`All diary records synced & encrypted in Cloudflare R2 (${data.bucket})!`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setBusy(false);
    }
  };

  const activeGridKey: 'sheetData' | 'excelData' = officeTool === 'excel' ? 'excelData' : 'sheetData';
  const activeGrid = officeDocs[activeGridKey];

  const handleUpdateGridCell = (rIdx: number, cIdx: number, value: string) => {
    const nextGrid = activeGrid.map((row, rowIndex) =>
      rowIndex === rIdx ? row.map((cell, colIndex) => (colIndex === cIdx ? value : cell)) : row
    );
    setOfficeDocs((prev) => ({
      ...prev,
      [activeGridKey]: nextGrid,
    }));
  };

  const handleAddGridRow = () => {
    const colCount = activeGrid[0]?.length || 4;
    const emptyRow = Array.from({ length: colCount }, () => '');
    setOfficeDocs((prev) => ({
      ...prev,
      [activeGridKey]: [...prev[activeGridKey], emptyRow],
    }));
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-16 text-center text-xs font-bold text-slate-500">
        Loading your encrypted Diary &amp; Cloudflare R2 Vault...
      </div>
    );
  }

  if (isLocked && hasPin) {
    return (
      <div className="max-w-md mx-auto py-12 px-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-amber-500 text-slate-950 mx-auto flex items-center justify-center shadow-lg">
            <FolderLock className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-950 dark:text-white">Protected User Diary</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Enter your Diary PIN to unlock your notes, secrets, Office documents, and Cloudflare R2 files.
            </p>
          </div>
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-600 dark:text-rose-300 text-xs font-bold">
              {errorMsg}
            </div>
          )}
          <form onSubmit={handleUnlockDiary} className="space-y-3">
            <input
              type="password"
              maxLength={12}
              value={enteredPin}
              onChange={(e) => setEnteredPin(e.target.value)}
              placeholder="Enter PIN..."
              className="w-full px-4 py-3 text-center text-xl tracking-widest rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-950 dark:text-white focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm shadow transition disabled:opacity-50"
            >
              {busy ? 'Verifying...' : 'Unlock Diary'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-20">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-md">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-950 dark:text-white">My Secure Diary &amp; Office Tools</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Notes, Secrets, Key=Value, Mini Office Suite &amp; Cloudflare R2 Cloud Files ({userName})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 border ${
              r2Configured
                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {r2Configured ? <Cloud className="w-3.5 h-3.5" /> : <HardDrive className="w-3.5 h-3.5" />}
            <span>
              {r2Configured
                ? `Cloudflare R2 Ready (${bucketName})`
                : 'Backend DB + Local Vault'}
            </span>
          </span>

          {r2Configured && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSyncNowToR2()}
              className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
              <span>Sync R2</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowPinModal(true)}
            className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            <Lock className="w-3.5 h-3.5 text-amber-500" />
            <span>{hasPin ? 'Change PIN' : 'Set PIN Lock'}</span>
          </button>
        </div>
      </div>

      {lastR2SyncedAt && (
        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-1">
          Last encrypted R2 backup: {new Date(lastR2SyncedAt).toLocaleString()}
        </div>
      )}

      {notice && (
        <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-700 dark:text-rose-200 text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'notes', label: `Notes & Secrets (${notes.length})`, icon: FileText },
          { id: 'keyvalue', label: `Key = Value Store (${keyValuePairs.length})`, icon: Key },
          { id: 'office', label: 'Office Suite (Word / Sheet / Excel / PPT)', icon: FileSpreadsheet },
          { id: 'files', label: `R2 Cloud Files (${savedFiles.length})`, icon: Cloud },
          ...(isAdmin
            ? [{ id: 'admin_csv', label: 'Admin CSV Diary & Sync File', icon: FileSpreadsheet }]
            : []),
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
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

      {/* TAB 5 (ADMIN ONLY): ADMIN CSV DIARY & SYNC FILE */}
      {activeTab === 'admin_csv' && isAdmin && (
        <AdminCsvDiaryPanel authToken={authToken} isDarkMode syncTick={syncTick} />
      )}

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
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow transition inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" /> {busy ? 'Saving...' : 'Save Note to Cloud'}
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
                          disabled={busy}
                          onClick={() => void handleDeleteNote(note.id)}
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
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow transition inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" /> {busy ? 'Saving...' : 'Add Key = Value'}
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
                              disabled={busy}
                              onClick={() => void handleDeleteKeyValue(kv.id)}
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
            <div className="flex flex-wrap gap-2">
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
                    onClick={() => setOfficeTool(tool.id as typeof officeTool)}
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
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSaveOfficeWorkspace()}
                className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-black inline-flex items-center gap-1 shadow disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" /> Save Draft
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleExportCurrentOfficeToR2()}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1 shadow disabled:opacity-50"
              >
                <Cloud className="w-3.5 h-3.5" /> Save File to R2
              </button>
            </div>
          </div>

          {officeTool === 'word' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300">Word Processor / Memo Editor</div>
                <input
                  type="text"
                  value={officeDocs.wordTitle}
                  onChange={(e) => setOfficeDocs((p) => ({ ...p, wordTitle: e.target.value }))}
                  placeholder="Document filename..."
                  className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-950 dark:text-white"
                />
              </div>
              <textarea
                rows={12}
                value={officeDocs.wordText}
                onChange={(e) => setOfficeDocs((p) => ({ ...p, wordText: e.target.value }))}
                className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-mono text-slate-950 dark:text-white focus:outline-none focus:border-amber-500 leading-relaxed"
              />
            </div>
          )}

          {(officeTool === 'sheet' || officeTool === 'excel') && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {officeTool === 'excel' ? 'Excel Financial Table' : 'Spreadsheet & Planner Matrix'}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={officeTool === 'excel' ? officeDocs.excelTitle : officeDocs.sheetTitle}
                    onChange={(e) =>
                      setOfficeDocs((p) =>
                        officeTool === 'excel'
                          ? { ...p, excelTitle: e.target.value }
                          : { ...p, sheetTitle: e.target.value }
                      )
                    }
                    placeholder="Sheet filename..."
                    className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-950 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddGridRow}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Row
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const csvText = activeGrid.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
                      const ok = await copyCsvToClipboard(csvText);
                      if (ok) {
                        setCopiedOfficeCsv(true);
                        showTempNotice('Sheet CSV copied to clipboard!');
                        window.setTimeout(() => setCopiedOfficeCsv(false), 2000);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600/15 border border-emerald-500/40 text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1"
                  >
                    {copiedOfficeCsv ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedOfficeCsv ? 'Copied CSV' : 'Copy CSV'}
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-xs text-left">
                  <tbody>
                    {activeGrid.map((row, rIdx) => (
                      <tr key={rIdx} className={rIdx === 0 ? 'bg-slate-100 dark:bg-slate-800 font-bold' : 'border-t border-slate-200 dark:border-slate-800'}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="p-2 border-r border-slate-200 dark:border-slate-800">
                            <input
                              type="text"
                              value={cell}
                              onChange={(e) => handleUpdateGridCell(rIdx, cIdx, e.target.value)}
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs uppercase font-bold tracking-widest text-amber-400">Presentation Slide Deck Editor</div>
                <input
                  type="text"
                  value={officeDocs.pptTitle}
                  onChange={(e) => setOfficeDocs((p) => ({ ...p, pptTitle: e.target.value }))}
                  placeholder="Deck filename..."
                  className="px-3 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white"
                />
              </div>
              <div className="space-y-3 max-w-lg mx-auto">
                <input
                  type="text"
                  value={officeDocs.pptSlide.title}
                  onChange={(e) =>
                    setOfficeDocs((p) => ({ ...p, pptSlide: { ...p.pptSlide, title: e.target.value } }))
                  }
                  className="w-full px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm font-bold text-white focus:outline-none focus:border-amber-500"
                />
                <input
                  type="text"
                  value={officeDocs.pptSlide.bullet1}
                  onChange={(e) =>
                    setOfficeDocs((p) => ({ ...p, pptSlide: { ...p.pptSlide, bullet1: e.target.value } }))
                  }
                  className="w-full px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
                <input
                  type="text"
                  value={officeDocs.pptSlide.bullet2}
                  onChange={(e) =>
                    setOfficeDocs((p) => ({ ...p, pptSlide: { ...p.pptSlide, bullet2: e.target.value } }))
                  }
                  className="w-full px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
                <input
                  type="text"
                  value={officeDocs.pptSlide.bullet3}
                  onChange={(e) =>
                    setOfficeDocs((p) => ({ ...p, pptSlide: { ...p.pptSlide, bullet3: e.target.value } }))
                  }
                  className="w-full px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: R2 CLOUD FILES */}
      {activeTab === 'files' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-sm font-black text-slate-950 dark:text-white">
                Diary Cloud Files ({r2Configured ? `Cloudflare R2: ${bucketName}` : 'Backend Storage'})
              </h3>
              <p className="text-xs text-slate-500">
                Upload PDF, Word, Excel, PowerPoint, Text, CSV, Images, Audio, or Video files (up to 25 MB each).
              </p>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                onChange={(e) => void handleUploadDiaryFile(e)}
                accept=".txt,.md,.csv,.json,.html,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.rtf,.zip,.jpg,.jpeg,.png,.webp,.gif,.mp3,.wav,.m4a,.ogg,.mp4,.webm"
                className="hidden"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black inline-flex items-center gap-2 shadow transition disabled:opacity-50"
              >
                <Upload className="w-4 h-4" />
                <span>{busy ? 'Uploading...' : 'Upload File to Cloud'}</span>
              </button>
            </div>
          </div>

          {savedFiles.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No files uploaded or exported to your Diary Cloud yet. Use "Upload File to Cloud" above or click "Save File to R2" in the Office Suite tab.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <th className="p-3">File Name</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Storage</th>
                    <th className="p-3">Size</th>
                    <th className="p-3">Saved At</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {savedFiles.map((file) => (
                    <tr key={file.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="p-3 font-bold text-slate-950 dark:text-white">{file.fileName}</td>
                      <td className="p-3 uppercase font-mono text-[11px] text-slate-500">{file.category}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-black inline-flex items-center gap-1 ${
                            file.storageProvider === 'r2'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {file.storageProvider === 'r2' ? `R2 (${file.r2Bucket || bucketName})` : 'Local Server'}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-slate-600 dark:text-slate-400">{formatFileSize(file.sizeBytes)}</td>
                      <td className="p-3 text-slate-500">{new Date(file.createdAt).toLocaleString()}</td>
                      <td className="p-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => void handleDownloadDiaryFile(file)}
                          className="text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1 font-bold"
                        >
                          <Download className="w-3.5 h-3.5" /> Download
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteDiaryFile(file)}
                          className="text-rose-500 hover:underline font-bold"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* PIN Lock Setup Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-black text-slate-950 dark:text-white">Set / Change Diary PIN</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Protect your personal diary records and Cloudflare R2 files with a 4–12 character security PIN.
            </p>
            <form onSubmit={handleSavePin} className="space-y-3">
              <input
                type="password"
                maxLength={12}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="Enter new 4-12 char PIN..."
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
                {hasPin && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleRemovePin()}
                    className="px-3 py-2.5 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300 font-bold text-xs"
                  >
                    Remove PIN
                  </button>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow disabled:opacity-50"
                >
                  {busy ? 'Saving...' : 'Save PIN'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
