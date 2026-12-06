export interface CsvDiaryLogInput {
  title: string;
  fileName: string;
  source: string;
  csvContent: string;
  rowCount?: number;
  authToken?: string;
  isAdmin?: boolean;
}

export function downloadCsvFile(fileName: string, csvContent: string): void {
  const safeName = fileName.toLowerCase().endsWith('.csv') ? fileName : `${fileName}.csv`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function copyCsvToClipboard(csvContent: string): Promise<boolean> {
  if (!csvContent) return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(csvContent);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = csvContent;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export async function logCsvToAdminDiary(input: CsvDiaryLogInput): Promise<boolean> {
  if (!input.isAdmin || !input.csvContent.trim()) return false;
  try {
    const res = await fetch('/api/admin/csv-diary', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(input.authToken ? { Authorization: `Bearer ${input.authToken}` } : {}),
      },
      body: JSON.stringify({
        title: input.title,
        fileName: input.fileName,
        source: input.source,
        csvContent: input.csvContent,
        rowCount: input.rowCount,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function exportAndLogCsv(input: CsvDiaryLogInput): Promise<{ downloaded: boolean; loggedToDiary: boolean }> {
  downloadCsvFile(input.fileName, input.csvContent);
  const loggedToDiary = await logCsvToAdminDiary(input);
  return { downloaded: true, loggedToDiary };
}
