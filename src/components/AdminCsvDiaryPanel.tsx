import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CloudUpload,
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { copyCsvToClipboard, downloadCsvFile } from '../utils/adminCsvDiary';

export interface AdminCsvDiaryEntryDTO {
  id: string;
  title: string;
  fileName: string;
  source: string;
  csvContent: string;
  rowCount: number;
  sizeBytes: number;
  exportedBy: string;
  createdAt: string;
  syncedAt?: string;
  syncStatus?: 'pending' | 'synced';
  r2Key?: string;
}

interface AdminCsvDiaryStateDTO {
  entries: AdminCsvDiaryEntryDTO[];
  lastSyncedAt?: string;
  lastSyncProvider?: 'r2' | 'database' | 'local';
  lastSyncFileKey?: string;
  lastSyncFileName?: string;
  updatedAt: string;
}

interface AdminCsvDiaryPanelProps {
  authToken?: string;
  isDarkMode?: boolean;
  syncTick?: number;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const AdminCsvDiaryPanel: React.FC<AdminCsvDiaryPanelProps> = ({
  authToken,
  isDarkMode = true,
  syncTick = 0,
}) => {
  const [diary, setDiary] = useState<AdminCsvDiaryStateDTO | null>(null);
  const [r2Configured, setR2Configured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewEntry, setPreviewEntry] = useState<AdminCsvDiaryEntryDTO | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [lastSyncDownload, setLastSyncDownload] = useState<{ fileName: string; content: string } | null>(null);

  const authHeaders = useMemo<Record<string, string>>(() => {
    const h: Record<string, string> = {};
    if (authToken) h.Authorization = `Bearer ${authToken}`;
    return h;
  }, [authToken]);

  const fetchDiary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/csv-diary', {
        credentials: 'include',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load Admin CSV Diary.');
      setDiary(data.diary || { entries: [], updatedAt: new Date().toISOString() });
      setR2Configured(Boolean(data.r2Configured));
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Failed to load CSV Diary.' });
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    void fetchDiary();
  }, [fetchDiary, syncTick]);

  const filteredEntries = useMemo(() => {
    const entries = diary?.entries || [];
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.fileName.toLowerCase().includes(q) ||
        e.source.toLowerCase().includes(q) ||
        e.exportedBy.toLowerCase().includes(q)
    );
  }, [diary, search]);

  const handleCopy = async (id: string, csvContent: string) => {
    const ok = await copyCsvToClipboard(csvContent);
    if (ok) {
      setCopiedId(id);
      setFeedback({ type: 'ok', text: 'CSV content copied to clipboard.' });
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2200);
    } else {
      setFeedback({ type: 'err', text: 'Clipboard copy failed on this browser.' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/csv-diary/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete entry.');
      setDiary(data.diary);
      if (previewEntry?.id === id) setPreviewEntry(null);
      setFeedback({ type: 'ok', text: 'Removed CSV entry from Admin Diary.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Delete failed.' });
    }
  };

  const handleSyncFile = async () => {
    setSyncing(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/csv-diary/sync', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to sync CSV Diary file.');
      setDiary(data.diary);
      if (data.syncFileName && data.syncFileContent) {
        setLastSyncDownload({ fileName: data.syncFileName, content: data.syncFileContent });
      }
      const providerLabel =
        data.provider === 'r2'
          ? 'Cloudflare R2 Cloud + Database'
          : data.provider === 'database'
          ? 'Cloud Database'
          : 'Server Vault';
      setFeedback({
        type: 'ok',
        text: `Synced ${data.syncedCount ?? 0} CSV file(s) to ${providerLabel} (${data.syncFileName}).`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Sync failed.' });
    } finally {
      setSyncing(false);
    }
  };

  const cardBg = isDarkMode
    ? 'bg-slate-900/90 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const subBg = isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200';
  const muted = isDarkMode ? 'text-slate-400' : 'text-slate-500';

  const entries = diary?.entries || [];
  const syncedCount = entries.filter((e) => e.syncStatus === 'synced').length;
  const totalRows = entries.reduce((sum, e) => sum + (e.rowCount || 0), 0);

  return (
    <div className="space-y-4">
      <div className={`rounded-2xl border p-4 sm:p-5 ${cardBg}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-emerald-500" />
              <h2 className="text-lg font-extrabold tracking-tight">Admin CSV Export Diary & Sync File</h2>
            </div>
            <p className={`mt-1 text-xs ${muted}`}>
              Every CSV exported across Choy Chat is logged here automatically with instant Copy, Download, and Cloud Sync File backup.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchDiary()}
              disabled={loading}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                isDarkMode
                  ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => void handleSyncFile()}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-60"
            >
              <CloudUpload className={`h-3.5 w-3.5 ${syncing ? 'animate-pulse' : ''}`} />
              {syncing ? 'Syncing File...' : 'Sync CSV Diary File'}
            </button>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className={`rounded-xl border p-3 ${subBg}`}>
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${muted}`}>Logged Exports</div>
            <div className="mt-1 text-xl font-black tabular-nums">{entries.length}</div>
          </div>
          <div className={`rounded-xl border p-3 ${subBg}`}>
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${muted}`}>Synced Entries</div>
            <div className="mt-1 text-xl font-black tabular-nums text-emerald-500">
              {syncedCount} / {entries.length}
            </div>
          </div>
          <div className={`rounded-xl border p-3 ${subBg}`}>
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${muted}`}>Total Rows</div>
            <div className="mt-1 text-xl font-black tabular-nums">{totalRows.toLocaleString()}</div>
          </div>
          <div className={`rounded-xl border p-3 ${subBg}`}>
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${muted}`}>Last File Sync</div>
            <div className="mt-1 text-xs font-bold tabular-nums">
              {diary?.lastSyncedAt ? new Date(diary.lastSyncedAt).toLocaleString() : 'Not synced yet'}
            </div>
            <div className={`text-[10px] mt-0.5 ${muted}`}>
              {r2Configured ? 'Cloudflare R2 + DB ready' : 'Database / Vault sync ready'}
            </div>
          </div>
        </div>

        {lastSyncDownload && (
          <div
            className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
              isDarkMode
                ? 'border-emerald-500/35 bg-emerald-950/35 text-emerald-200'
                : 'border-emerald-300 bg-emerald-50 text-emerald-900'
            }`}
          >
            <span className="font-semibold">
              Latest Sync File ready: <span className="font-mono">{lastSyncDownload.fileName}</span>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy('sync_bundle', lastSyncDownload.content)}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 px-2.5 py-1 text-[11px] font-bold hover:bg-emerald-600/30"
              >
                {copiedId === 'sync_bundle' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                Copy Sync CSV
              </button>
              <button
                type="button"
                onClick={() => downloadCsvFile(lastSyncDownload.fileName, lastSyncDownload.content)}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500"
              >
                <Download className="h-3.5 w-3.5" />
                Download Sync File
              </button>
            </div>
          </div>
        )}

        {feedback && (
          <div
            className={`mt-3 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              feedback.type === 'ok'
                ? isDarkMode
                  ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : isDarkMode
                ? 'border-rose-500/40 bg-rose-950/40 text-rose-200'
                : 'border-rose-300 bg-rose-50 text-rose-800'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </div>

      {/* Filter & Entries Table */}
      <div className={`rounded-2xl border p-4 ${cardBg}`}>
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${muted}`} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search exported CSV title, file name, or module..."
              className={`w-full rounded-xl border py-2 pl-9 pr-3 text-xs outline-none ${
                isDarkMode
                  ? 'border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500 focus:border-emerald-500'
                  : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-emerald-500'
              }`}
            />
          </div>
          <span className={`text-xs font-semibold tabular-nums ${muted}`}>
            Showing {filteredEntries.length} of {entries.length} export(s)
          </span>
        </div>

        {loading && entries.length === 0 ? (
          <div className={`py-10 text-center text-xs ${muted}`}>Loading Admin CSV Diary...</div>
        ) : filteredEntries.length === 0 ? (
          <div className={`rounded-xl border border-dashed py-10 text-center text-xs ${muted} ${isDarkMode ? 'border-slate-800' : 'border-slate-300'}`}>
            No CSV exports recorded yet. Click any Export CSV button in the app to auto-log it here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className={`border-b text-[11px] uppercase tracking-wider ${isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                  <th className="py-2.5 pr-3">Export Title & File</th>
                  <th className="py-2.5 px-3">Source</th>
                  <th className="py-2.5 px-3">Rows / Size</th>
                  <th className="py-2.5 px-3">Sync</th>
                  <th className="py-2.5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800/80' : 'divide-slate-200'}`}>
                {filteredEntries.map((entry) => (
                  <tr key={entry.id} className={isDarkMode ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'}>
                    <td className="py-2.5 pr-3 align-top">
                      <div className="font-bold">{entry.title}</div>
                      <div className={`font-mono text-[11px] ${muted}`}>{entry.fileName}</div>
                      <div className={`text-[10px] ${muted}`}>
                        By {entry.exportedBy} · {new Date(entry.createdAt).toLocaleString()}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 align-top font-semibold">{entry.source}</td>
                    <td className="py-2.5 px-3 align-top tabular-nums">
                      <div className="font-bold">{entry.rowCount.toLocaleString()} rows</div>
                      <div className={`text-[11px] ${muted}`}>{formatBytes(entry.sizeBytes)}</div>
                    </td>
                    <td className="py-2.5 px-3 align-top">
                      <span
                        className={`text-[11px] font-bold ${
                          entry.syncStatus === 'synced' ? 'text-emerald-500' : 'text-amber-500'
                        }`}
                      >
                        {entry.syncStatus === 'synced' ? 'Synced' : 'Pending Sync'}
                      </span>
                      {entry.syncedAt && (
                        <div className={`text-[10px] ${muted}`}>
                          {new Date(entry.syncedAt).toLocaleTimeString()}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 pl-3 align-top">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleCopy(entry.id, entry.csvContent)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                            isDarkMode
                              ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {copiedId === entry.id ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                          {copiedId === entry.id ? 'Copied' : 'Copy'}
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadCsvFile(entry.fileName, entry.csvContent)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-500"
                        >
                          <Download className="h-3 w-3" />
                          CSV
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewEntry(entry)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold ${
                            isDarkMode
                              ? 'border-slate-700 bg-slate-800 text-sky-300 hover:bg-slate-700'
                              : 'border-slate-300 bg-white text-sky-700 hover:bg-slate-100'
                          }`}
                        >
                          <Eye className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(entry.id)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold ${
                            isDarkMode
                              ? 'border-rose-500/30 bg-rose-950/40 text-rose-300 hover:bg-rose-900/50'
                              : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                          }`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CSV Content Preview Modal */}
      {previewEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className={`flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl border p-4 shadow-2xl ${cardBg}`}>
            <div className="flex items-center justify-between gap-2 border-b pb-3 border-slate-700/40">
              <div>
                <h3 className="text-sm font-extrabold">{previewEntry.title}</h3>
                <p className={`font-mono text-[11px] ${muted}`}>{previewEntry.fileName}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy(previewEntry.id, previewEntry.csvContent)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy CSV
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewEntry(null)}
                  className={`rounded-lg p-1.5 ${isDarkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <pre
              className={`mt-3 flex-1 overflow-auto rounded-xl border p-3 font-mono text-[11px] whitespace-pre-wrap break-all ${subBg}`}
            >
              {previewEntry.csvContent}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
