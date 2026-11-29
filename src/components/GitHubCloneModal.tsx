import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FolderGit2,
  GitBranch,
  GitFork,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  Sparkles,
  Terminal,
  X,
  AlertCircle,
} from 'lucide-react';

export interface CloneRepoTarget {
  fullName: string;
  name: string;
  htmlUrl: string;
  defaultBranch?: string;
  selectedBranch?: string;
  branches?: string[];
  isPrivate?: boolean;
  description?: string;
}

interface GitHubCloneModalProps {
  repo: CloneRepoTarget | null;
  authToken: string | null;
  sessionPat: string;
  onUpdateSessionPat?: (nextPat: string) => void;
  onClose: () => void;
  onInspectClonedRepo?: (repoUrl: string, tokenOverride?: string) => void;
}

type CloneTab = 'cli' | 'account' | 'archive';
type CloneProtocol = 'https' | 'ssh' | 'gh';

function sanitizeFolderName(raw: string): string {
  return raw.trim().replace(/[^a-zA-Z0-9._-]/g, '-').replace(/^-+/, '');
}

function sanitizeRepoName(raw: string): string {
  return raw.trim().replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 100);
}

export const GitHubCloneModal: React.FC<GitHubCloneModalProps> = ({
  repo,
  authToken,
  sessionPat,
  onUpdateSessionPat,
  onClose,
  onInspectClonedRepo,
}) => {
  const [activeTab, setActiveTab] = useState<CloneTab>('cli');
  const [protocol, setProtocol] = useState<CloneProtocol>('https');
  const [branchInput, setBranchInput] = useState<string>(
    repo?.selectedBranch || repo?.defaultBranch || 'main'
  );
  const [useSpecificBranch, setUseSpecificBranch] = useState<boolean>(
    Boolean(repo?.selectedBranch && repo?.defaultBranch && repo.selectedBranch !== repo.defaultBranch)
  );
  const [shallowClone, setShallowClone] = useState<boolean>(false);
  const [includeSubmodules, setIncludeSubmodules] = useState<boolean>(false);
  const [targetFolder, setTargetFolder] = useState<string>('');
  const [copiedField, setCopiedField] = useState<'url' | 'cmd' | null>(null);

  // Clone / Fork to My GitHub Account state
  const [localPat, setLocalPat] = useState<string>(sessionPat || '');
  const [customForkName, setCustomForkName] = useState<string>('');
  const [defaultBranchOnly, setDefaultBranchOnly] = useState<boolean>(true);
  const [isCloningToAccount, setIsCloningToAccount] = useState<boolean>(false);
  const [cloneAccountError, setCloneAccountError] = useState<string>('');
  const [clonedAccountResult, setClonedAccountResult] = useState<{
    fullName: string;
    htmlUrl: string;
    cloneUrl: string;
    sshUrl: string;
    defaultBranch: string;
  } | null>(null);

  // Archive download state
  const [isDownloadingZip, setIsDownloadingZip] = useState<boolean>(false);
  const [downloadError, setDownloadError] = useState<string>('');
  const [downloadSuccess, setDownloadSuccess] = useState<string>('');

  const effectiveBranch = (branchInput || repo?.selectedBranch || repo?.defaultBranch || 'main').trim();

  const cloneUrls = useMemo(() => {
    if (!repo) {
      return { https: '', ssh: '', gh: '' };
    }
    const cleanFullName = repo.fullName.replace(/^\/+|\/+$/g, '');
    return {
      https: `https://github.com/${cleanFullName}.git`,
      ssh: `git@github.com:${cleanFullName}.git`,
      gh: `gh repo clone ${cleanFullName}`,
    };
  }, [repo]);

  const activeCloneUrl = cloneUrls[protocol];

  const generatedCommand = useMemo(() => {
    if (!repo) return '';
    const folder = sanitizeFolderName(targetFolder);
    const branchFlag =
      useSpecificBranch && effectiveBranch
        ? ` --branch ${effectiveBranch}`
        : '';
    const depthFlag = shallowClone ? ' --depth 1' : '';
    const subFlag = includeSubmodules ? ' --recurse-submodules' : '';

    if (protocol === 'gh') {
      const gitFlags = [
        useSpecificBranch && effectiveBranch ? `--branch ${effectiveBranch}` : '',
        shallowClone ? '--depth 1' : '',
        includeSubmodules ? '--recurse-submodules' : '',
      ].filter(Boolean);
      const folderPart = folder ? ` ${folder}` : '';
      const trailingFlags = gitFlags.length > 0 ? ` -- ${gitFlags.join(' ')}` : '';
      return `${cloneUrls.gh}${folderPart}${trailingFlags}`;
    }

    const folderPart = folder ? ` ${folder}` : '';
    return `git clone${branchFlag}${depthFlag}${subFlag} ${activeCloneUrl}${folderPart}`;
  }, [
    repo,
    protocol,
    activeCloneUrl,
    cloneUrls.gh,
    effectiveBranch,
    useSpecificBranch,
    shallowClone,
    includeSubmodules,
    targetFolder,
  ]);

  if (!repo) return null;

  const copyText = async (value: string, field: 'url' | 'cmd') => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleCloneToAccount = async () => {
    const tokenToUse = (localPat || sessionPat).trim();
    if (!tokenToUse) {
      setCloneAccountError(
        'Enter a GitHub Personal Access Token (with "repo" or "public_repo" scope) to clone this repository into your GitHub account.'
      );
      return;
    }

    setIsCloningToAccount(true);
    setCloneAccountError('');
    setClonedAccountResult(null);

    try {
      if (onUpdateSessionPat && localPat.trim() && localPat.trim() !== sessionPat) {
        onUpdateSessionPat(localPat.trim());
      }

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }

      const res = await fetch('/api/github/fork', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          repoUrl: repo.htmlUrl || `https://github.com/${repo.fullName}`,
          token: tokenToUse,
          newRepoName: customForkName.trim() ? sanitizeRepoName(customForkName) : undefined,
          defaultBranchOnly,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error || `GitHub clone request failed (${res.status}).`);
      }

      setClonedAccountResult({
        fullName: String(json.fullName || repo.fullName),
        htmlUrl: String(json.htmlUrl || ''),
        cloneUrl: String(json.cloneUrl || ''),
        sshUrl: String(json.sshUrl || ''),
        defaultBranch: String(json.defaultBranch || effectiveBranch || 'main'),
      });
    } catch (err: unknown) {
      setCloneAccountError(
        err instanceof Error ? err.message : 'Unable to initiate repository clone on GitHub.'
      );
    } finally {
      setIsCloningToAccount(false);
    }
  };

  const handleDownloadArchive = async () => {
    setIsDownloadingZip(true);
    setDownloadError('');
    setDownloadSuccess('');

    try {
      const tokenToUse = (localPat || sessionPat).trim();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }

      const res = await fetch('/api/github/archive', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          repoUrl: repo.htmlUrl || `https://github.com/${repo.fullName}`,
          branch: effectiveBranch || undefined,
          token: tokenToUse || undefined,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson?.error || `Failed to download archive (${res.status}).`);
      }

      const blob = await res.blob();
      const safeFile = `${repo.name.replace(/[^a-zA-Z0-9._-]/g, '_')}-${(effectiveBranch || 'main').replace(/[^a-zA-Z0-9._-]/g, '_')}.zip`;
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = safeFile;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      setDownloadSuccess(`Downloaded ${safeFile} (${(blob.size / (1024 * 1024)).toFixed(2)} MB).`);
    } catch (err: unknown) {
      setDownloadError(
        err instanceof Error ? err.message : 'Could not download repository ZIP archive.'
      );
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const vscodeCloneHref = `vscode://vscode.git/clone?url=${encodeURIComponent(cloneUrls.https)}`;
  const desktopCloneHref = `x-github-client://openRepo/${repo.htmlUrl || `https://github.com/${repo.fullName}`}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gh-clone-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-emerald-300/80 dark:border-emerald-700/80 bg-white dark:bg-emerald-950 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-900/50 flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950 flex items-center justify-center shrink-0">
                <FolderGit2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3
                  id="gh-clone-modal-title"
                  className="text-sm sm:text-base font-black text-emerald-950 dark:text-white truncate"
                >
                  Clone Repository
                </h3>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                  <span className="truncate font-semibold">{repo.fullName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    {repo.isPrivate ? (
                      <Lock className="w-3 h-3 text-amber-600 dark:text-amber-300" />
                    ) : (
                      <Globe className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    )}
                    {repo.isPrivate ? 'Private' : 'Public'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <GitBranch className="w-3 h-3" />
                    {effectiveBranch}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close clone dialog"
            className="p-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-800 transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 pt-4 bg-white dark:bg-emerald-950">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-900/50">
            <button
              type="button"
              onClick={() => setActiveTab('cli')}
              className={`py-2 px-2.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                activeTab === 'cli'
                  ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950 shadow-xs'
                  : 'text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100/80 dark:hover:bg-emerald-800/60'
              }`}
            >
              <Terminal className="w-3.5 h-3.5 shrink-0" />
              <span>Local Git CLI</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('account')}
              className={`py-2 px-2.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                activeTab === 'account'
                  ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950 shadow-xs'
                  : 'text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100/80 dark:hover:bg-emerald-800/60'
              }`}
            >
              <GitFork className="w-3.5 h-3.5 shrink-0" />
              <span>Clone to GitHub</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('archive')}
              className={`py-2 px-2.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                activeTab === 'archive'
                  ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950 shadow-xs'
                  : 'text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100/80 dark:hover:bg-emerald-800/60'
              }`}
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Download ZIP</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {activeTab === 'cli' && (
            <div className="space-y-4">
              {/* Protocol Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center p-1 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-900/40">
                  {(
                    [
                      { id: 'https', label: 'HTTPS' },
                      { id: 'ssh', label: 'SSH' },
                      { id: 'gh', label: 'GitHub CLI' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setProtocol(opt.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                        protocol === opt.id
                          ? 'bg-slate-900 text-white dark:bg-emerald-400 dark:text-slate-950 shadow-2xs'
                          : 'text-emerald-800 dark:text-emerald-200 hover:text-emerald-950 dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <span className="text-[11px] text-emerald-700 dark:text-emerald-300/85">
                  {protocol === 'https'
                    ? 'Works everywhere with git credentials or PAT'
                    : protocol === 'ssh'
                      ? 'Uses your configured SSH key pair'
                      : 'Requires GitHub CLI (gh)'}
                </span>
              </div>

              {/* Direct Clone URL */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  {protocol === 'gh' ? 'CLI Command Base' : `${protocol.toUpperCase()} Clone URL`}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={activeCloneUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 min-h-[40px] px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-900/50 text-xs font-mono text-emerald-950 dark:text-emerald-100 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => copyText(activeCloneUrl, 'url')}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-emerald-900 hover:bg-emerald-50 dark:hover:bg-emerald-800 text-xs font-bold text-emerald-900 dark:text-emerald-100 inline-flex items-center gap-1.5 shrink-0 transition"
                  >
                    {copiedField === 'url' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy URL</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Clone Configuration Options */}
              <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-900/30 space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  Clone Options
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="flex items-center gap-2 text-xs font-semibold text-emerald-950 dark:text-emerald-100 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useSpecificBranch}
                        onChange={(e) => setUseSpecificBranch(e.target.checked)}
                        className="rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>Target specific branch</span>
                    </label>
                    {repo.branches && repo.branches.length > 0 ? (
                      <select
                        value={branchInput}
                        disabled={!useSpecificBranch}
                        onChange={(e) => setBranchInput(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-emerald-950 text-xs font-mono text-emerald-950 dark:text-white disabled:opacity-50"
                      >
                        {repo.branches.map((br) => (
                          <option key={br} value={br}>
                            {br}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={branchInput}
                        disabled={!useSpecificBranch}
                        onChange={(e) => setBranchInput(e.target.value)}
                        placeholder="main"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-emerald-950 text-xs font-mono text-emerald-950 dark:text-white disabled:opacity-50"
                      />
                    )}
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="gh-clone-folder"
                      className="block text-xs font-semibold text-emerald-950 dark:text-emerald-100"
                    >
                      Local folder name (optional)
                    </label>
                    <input
                      id="gh-clone-folder"
                      type="text"
                      value={targetFolder}
                      onChange={(e) => setTargetFolder(e.target.value)}
                      placeholder={repo.name}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-emerald-950 text-xs font-mono text-emerald-950 dark:text-white placeholder-emerald-600/50 dark:placeholder-emerald-400/50"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-950 dark:text-emerald-100 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={shallowClone}
                      onChange={(e) => setShallowClone(e.target.checked)}
                      className="rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>Shallow clone (--depth 1)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-950 dark:text-emerald-100 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeSubmodules}
                      onChange={(e) => setIncludeSubmodules(e.target.checked)}
                      className="rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>Include submodules</span>
                  </label>
                </div>
              </div>

              {/* Ready-to-run Terminal Command */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    Terminal Command
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(generatedCommand, 'cmd')}
                    className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    {copiedField === 'cmd' ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied Command</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Command</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl bg-slate-950 text-emerald-300 border border-emerald-800/70 text-xs font-mono overflow-x-auto select-all leading-relaxed">
                  $ {generatedCommand}
                </pre>
              </div>

              {/* Direct Desktop / IDE Launchers */}
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-emerald-200 dark:border-emerald-800/80">
                <a
                  href={vscodeCloneHref}
                  className="px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-900/60 hover:bg-emerald-100 dark:hover:bg-emerald-800 text-xs font-bold text-emerald-950 dark:text-emerald-100 inline-flex items-center gap-1.5 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Clone in VS Code</span>
                </a>
                <a
                  href={desktopCloneHref}
                  className="px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-900/60 hover:bg-emerald-100 dark:hover:bg-emerald-800 text-xs font-bold text-emerald-950 dark:text-emerald-100 inline-flex items-center gap-1.5 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Open in GitHub Desktop</span>
                </a>
              </div>
            </div>
          )}

          {activeTab === 'account' && (
            <div className="space-y-4">
              <p className="text-xs text-emerald-800 dark:text-emerald-200/85 leading-relaxed">
                Create your own remote copy (fork) of <span className="font-mono font-bold">{repo.fullName}</span> directly under your GitHub account so you can manage branches, pull requests, and deployments independently.
              </p>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="gh-clone-pat"
                    className="block text-xs font-bold text-emerald-950 dark:text-emerald-100"
                  >
                    GitHub Personal Access Token (required for account cloning)
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-emerald-600 dark:text-emerald-400/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="gh-clone-pat"
                      type="password"
                      value={localPat}
                      onChange={(e) => setLocalPat(e.target.value)}
                      placeholder="ghp_... or github_pat_..."
                      autoComplete="off"
                      className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-900/50 text-xs font-mono text-emerald-950 dark:text-white placeholder-emerald-600/50 dark:placeholder-emerald-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    />
                  </div>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300/80">
                    Token stays strictly in session memory and requires <span className="font-mono">public_repo</span> or <span className="font-mono">repo</span> scope.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="gh-clone-new-name"
                      className="block text-xs font-bold text-emerald-950 dark:text-emerald-100"
                    >
                      New Repository Name (optional)
                    </label>
                    <input
                      id="gh-clone-new-name"
                      type="text"
                      value={customForkName}
                      onChange={(e) => setCustomForkName(e.target.value)}
                      placeholder={repo.name}
                      className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-emerald-900/50 text-xs font-mono text-emerald-950 dark:text-white placeholder-emerald-600/50 dark:placeholder-emerald-400/50"
                    />
                  </div>

                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-950 dark:text-emerald-100 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={defaultBranchOnly}
                        onChange={(e) => setDefaultBranchOnly(e.target.checked)}
                        className="rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>Copy default branch only ({repo.defaultBranch || 'main'})</span>
                    </label>
                  </div>
                </div>
              </div>

              {cloneAccountError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-700 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{cloneAccountError}</span>
                </div>
              )}

              {clonedAccountResult && (
                <div className="p-4 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-900/50 space-y-3">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-black text-emerald-950 dark:text-white">
                        Repository Cloned to Your GitHub Account
                      </div>
                      <div className="text-xs font-mono text-emerald-800 dark:text-emerald-300 truncate">
                        {clonedAccountResult.fullName}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {clonedAccountResult.htmlUrl && (
                      <a
                        href={clonedAccountResult.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open on GitHub</span>
                      </a>
                    )}
                    {onInspectClonedRepo && clonedAccountResult.htmlUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          onInspectClonedRepo(clonedAccountResult.htmlUrl, (localPat || sessionPat).trim());
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-emerald-950 text-emerald-950 dark:text-emerald-100 hover:bg-emerald-100 dark:hover:bg-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 transition"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Inspect My Clone</span>
                      </button>
                    )}
                    {clonedAccountResult.cloneUrl && (
                      <button
                        type="button"
                        onClick={() => copyText(`git clone ${clonedAccountResult.cloneUrl}`, 'cmd')}
                        className="px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-emerald-950 text-emerald-900 dark:text-emerald-100 text-xs font-bold inline-flex items-center gap-1.5 transition"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copiedField === 'cmd' ? 'Copied!' : 'Copy git clone'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleCloneToAccount}
                  disabled={isCloningToAccount}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-950 font-bold text-xs inline-flex items-center gap-2 transition disabled:opacity-50"
                >
                  {isCloningToAccount ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Cloning to Your Account...</span>
                    </>
                  ) : (
                    <>
                      <GitFork className="w-4 h-4" />
                      <span>Initiate Clone to My GitHub</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'archive' && (
            <div className="space-y-4">
              <p className="text-xs text-emerald-800 dark:text-emerald-200/85 leading-relaxed">
                Download a snapshot ZIP archive of <span className="font-mono font-bold">{repo.fullName}</span> directly to your device. Private repositories automatically use your active session token through our server proxy without exposing credentials in the browser URL.
              </p>

              <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-900/35 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="gh-archive-branch"
                      className="block text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300"
                    >
                      Branch / Ref to Download
                    </label>
                    {repo.branches && repo.branches.length > 0 ? (
                      <select
                        id="gh-archive-branch"
                        value={branchInput}
                        onChange={(e) => setBranchInput(e.target.value)}
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-emerald-950 text-xs font-mono text-emerald-950 dark:text-white"
                      >
                        {repo.branches.map((br) => (
                          <option key={br} value={br}>
                            {br}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="gh-archive-branch"
                        type="text"
                        value={branchInput}
                        onChange={(e) => setBranchInput(e.target.value)}
                        placeholder="main"
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-emerald-950 text-xs font-mono text-emerald-950 dark:text-white"
                      />
                    )}
                  </div>

                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={handleDownloadArchive}
                      disabled={isDownloadingZip}
                      className="w-full min-h-[38px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-2 transition disabled:opacity-50"
                    >
                      {isDownloadingZip ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Downloading ZIP...</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-4 h-4" />
                          <span>Download .ZIP Archive</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {downloadError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-700 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{downloadError}</span>
                </div>
              )}

              {downloadSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-700 text-xs text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{downloadSuccess}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
