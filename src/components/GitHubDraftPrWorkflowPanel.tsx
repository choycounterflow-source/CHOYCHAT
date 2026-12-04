import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CircleDot,
  Code2,
  Copy,
  ExternalLink,
  FileCode2,
  GitBranch,
  GitPullRequest,
  GitPullRequestDraft,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';

export type DraftPrWorkflowMode = 'issues' | 'feature' | 'review_findings';

export interface DraftPrReviewSeed {
  filePath: string;
  summary: string;
  findingsText: string;
  reviewType: 'performance' | 'security';
}

interface RepoFileEntry {
  path: string;
  size: number;
}

interface IdentifiedIssue {
  severity: string;
  filePath: string;
  title: string;
  description: string;
}

interface ProposedFileChange {
  path: string;
  action: 'update' | 'create';
  changeSummary: string;
  originalContent: string;
  newContent: string;
  additions: number;
  deletions: number;
  included: boolean;
}

interface DraftPrProposal {
  repoFullName: string;
  baseBranch: string;
  mode: DraftPrWorkflowMode;
  model: string;
  generatedAt: string;
  branchSlug: string;
  prTitle: string;
  prSummary: string;
  prBody: string;
  commitMessage: string;
  identifiedIssues: IdentifiedIssue[];
  fileChanges: ProposedFileChange[];
}

interface CreatedPrResult {
  prNumber: number;
  prUrl: string;
  branchName: string;
  baseBranch: string;
  draft: boolean;
  committedFiles: Array<{ path: string; commitSha: string }>;
}

interface OpenPullItem {
  number: number;
  title: string;
  draft: boolean;
  headBranch: string;
  baseBranch: string;
  htmlUrl: string;
  createdAt: string | null;
  updatedAt: string | null;
  userLogin: string;
}

interface GitHubIssueItem {
  number: number;
  title: string;
  body: string;
  labels: string[];
  htmlUrl: string;
  updatedAt: string | null;
  userLogin: string;
  comments: number;
}

interface FileSuggestion {
  path: string;
  reason: string;
}

interface GitHubDraftPrWorkflowPanelProps {
  authToken: string | null;
  linkedRepoUrl: string;
  repoFullName: string;
  selectedBranch: string;
  availableBranches: string[];
  patInput: string;
  reviewableFiles: RepoFileEntry[];
  activeSelectedFilePath: string | null;
  reviewSeed?: DraftPrReviewSeed | null;
  onClearReviewSeed?: () => void;
}

interface DiffLine {
  type: 'context' | 'add' | 'del';
  oldLine: number | null;
  newLine: number | null;
  text: string;
}

function buildCompactUnifiedDiff(originalText: string, updatedText: string): DiffLine[] {
  const a = originalText ? originalText.split(/\r?\n/) : [];
  const b = updatedText ? updatedText.split(/\r?\n/) : [];

  // Fallback for very large files to keep client diff instant
  if (a.length * b.length > 180_000) {
    const out: DiffLine[] = [];
    const maxLen = Math.max(a.length, b.length);
    for (let i = 0; i < maxLen; i += 1) {
      const oldL = a[i];
      const newL = b[i];
      if (oldL === newL && oldL !== undefined) {
        out.push({ type: 'context', oldLine: i + 1, newLine: i + 1, text: oldL });
      } else {
        if (oldL !== undefined) out.push({ type: 'del', oldLine: i + 1, newLine: null, text: oldL });
        if (newL !== undefined) out.push({ type: 'add', oldLine: null, newLine: i + 1, text: newL });
      }
    }
    return out;
  }

  const m = a.length;
  const n = b.length;
  const dp: Uint32Array[] = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const raw: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      raw.push({ type: 'context', oldLine: i + 1, newLine: j + 1, text: a[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      raw.push({ type: 'del', oldLine: i + 1, newLine: null, text: a[i] });
      i += 1;
    } else {
      raw.push({ type: 'add', oldLine: null, newLine: j + 1, text: b[j] });
      j += 1;
    }
  }
  while (i < m) {
    raw.push({ type: 'del', oldLine: i + 1, newLine: null, text: a[i] });
    i += 1;
  }
  while (j < n) {
    raw.push({ type: 'add', oldLine: null, newLine: j + 1, text: b[j] });
    j += 1;
  }

  // Show 3 lines of context around every change
  const keep = new Array<boolean>(raw.length).fill(false);
  for (let k = 0; k < raw.length; k += 1) {
    if (raw[k].type !== 'context') {
      for (let d = Math.max(0, k - 3); d <= Math.min(raw.length - 1, k + 3); d += 1) {
        keep[d] = true;
      }
    }
  }

  return raw.filter((_, idx) => keep[idx]);
}

function generateGitHubActionsWorkflowYaml(baseBranch: string): string {
  const safeBase = baseBranch || 'main';
  return `name: AI Code Analysis & Draft PR

on:
  issues:
    types: [labeled]
  workflow_dispatch:
    inputs:
      target_files:
        description: "Optional comma-separated file paths (leave empty for AI auto-selection)"
        required: false
        default: ""
      task_prompt:
        description: "Issue to fix or feature to implement"
        required: true
        default: "Identify and fix bugs, security issues, and edge-case crashes"

permissions:
  contents: write
  pull-requests: write
  issues: write

jobs:
  ai-draft-pr:
    if: github.event_name == 'workflow_dispatch' || github.event.label.name == 'ai-draft-pr'
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
        with:
          ref: ${safeBase}

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "22"

      - name: Install Gemini SDK
        run: npm install --no-save @google/genai

      - name: Analyze code and generate patch via Gemini
        env:
          GEMINI_API_KEY: \${{ secrets.GEMINI_API_KEY }}
          TARGET_FILES: \${{ github.event.inputs.target_files || '' }}
          TASK_PROMPT: \${{ github.event.inputs.task_prompt || github.event.issue.title }}
          ISSUE_BODY: \${{ github.event.issue.body || '' }}
          ISSUE_NUMBER: \${{ github.event.issue.number || '' }}
        run: |
          node -e '
          const fs = require("fs");
          const path = require("path");
          const { execFileSync } = require("child_process");
          const { GoogleGenAI, Type } = require("@google/genai");

          async function run() {
            const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
            const allFiles = execFileSync("git", ["ls-files"], { encoding: "utf8" })
              .split(/\\r?\\n/)
              .filter((f) => f && !/\\.(png|jpe?g|gif|webp|ico|pdf|zip|woff2?|mp4|mp3|lock)$/i.test(f))
              .slice(0, 350);

            let files = (process.env.TARGET_FILES || "")
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
              .slice(0, 4);

            if (files.length === 0) {
              const triage = await ai.models.generateContent({
                model: "gemini-4-hydrogen",
                contents:
                  "Pick 1 to 4 exact file paths from this repo needed for the task:\\n\\nTask: " +
                  process.env.TASK_PROMPT + "\\n" + process.env.ISSUE_BODY +
                  "\\n\\nFiles:\\n" + allFiles.join("\\n"),
                config: {
                  responseMimeType: "application/json",
                  responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                      paths: { type: Type.ARRAY, items: { type: Type.STRING } }
                    },
                    required: ["paths"]
                  }
                }
              });
              const picked = JSON.parse(triage.text || "{}");
              const allowed = new Set(allFiles);
              files = (picked.paths || []).filter((p) => allowed.has(p)).slice(0, 4);
            }

            const bundle = files
              .filter((f) => fs.existsSync(f))
              .map((f) => "=== FILE: " + f + " ===\\n" + fs.readFileSync(f, "utf8"))
              .join("\\n\\n");

            if (!bundle) {
              console.log("No readable target files selected.");
              return;
            }

            const res = await ai.models.generateContent({
              model: "gemini-4-hydrogen",
              contents: "Task: " + process.env.TASK_PROMPT + "\\n" + process.env.ISSUE_BODY + "\\n\\n" + bundle,
              config: {
                responseMimeType: "application/json",
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    prTitle: { type: Type.STRING },
                    prBody: { type: Type.STRING },
                    fileChanges: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          path: { type: Type.STRING },
                          newContent: { type: Type.STRING }
                        },
                        required: ["path", "newContent"]
                      }
                    }
                  },
                  required: ["prTitle", "prBody", "fileChanges"]
                }
              }
            });

            const plan = JSON.parse(res.text || "{}");
            const root = process.cwd();
            for (const change of plan.fileChanges || []) {
              const target = path.resolve(root, change.path);
              if (!target.startsWith(root + path.sep)) continue;
              fs.mkdirSync(path.dirname(target), { recursive: true });
              fs.writeFileSync(target, change.newContent, "utf8");
            }
            const closesNote = process.env.ISSUE_NUMBER ? "\\n\\nCloses #" + process.env.ISSUE_NUMBER : "";
            fs.writeFileSync("/tmp/pr_title.txt", plan.prTitle || "chore: AI automated update");
            fs.writeFileSync("/tmp/pr_body.md", (plan.prBody || "Automated draft PR generated by Gemini.") + closesNote);
          }
          run().catch((err) => { console.error(err); process.exit(1); });
          '

      - name: Open Draft Pull Request & Link Issue
        env:
          GH_TOKEN: \${{ secrets.GITHUB_TOKEN }}
          ISSUE_NUMBER: \${{ github.event.issue.number || '' }}
        run: |
          if [ -z "$(git status --porcelain)" ]; then
            echo "No file changes generated."
            exit 0
          fi
          BRANCH="ai/draft-$(date +%Y%m%d-%H%M%S)"
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git checkout -b "$BRANCH"
          git add -A
          git commit -m "$(cat /tmp/pr_title.txt)"
          git push -u origin "$BRANCH"
          PR_URL="$(gh pr create --draft --base "${safeBase}" --head "$BRANCH" --title "$(cat /tmp/pr_title.txt)" --body-file /tmp/pr_body.md)"
          if [ -n "$ISSUE_NUMBER" ] && [ -n "$PR_URL" ]; then
            gh issue comment "$ISSUE_NUMBER" --body "AI analysis completed. Draft Pull Request opened for review: $PR_URL"
          fi
`;
}

export const GitHubDraftPrWorkflowPanel: React.FC<GitHubDraftPrWorkflowPanelProps> = ({
  authToken,
  linkedRepoUrl,
  repoFullName,
  selectedBranch,
  availableBranches,
  patInput,
  reviewableFiles,
  activeSelectedFilePath,
  reviewSeed,
  onClearReviewSeed,
}) => {
  const [mode, setMode] = useState<DraftPrWorkflowMode>('issues');
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [fileQuery, setFileQuery] = useState('');
  const [goalPrompt, setGoalPrompt] = useState('');

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');
  const [proposal, setProposal] = useState<DraftPrProposal | null>(null);
  const [activeDiffPath, setActiveDiffPath] = useState<string | null>(null);
  const [diffViewMode, setDiffViewMode] = useState<'diff' | 'edit'>('diff');

  // Editable PR form fields populated from proposal
  const [baseBranch, setBaseBranch] = useState(selectedBranch || 'main');
  const [branchName, setBranchName] = useState('');
  const [prTitle, setPrTitle] = useState('');
  const [commitMessage, setCommitMessage] = useState('');
  const [prBody, setPrBody] = useState('');
  const [createAsDraft, setCreateAsDraft] = useState(true);

  const [isCreatingPr, setIsCreatingPr] = useState(false);
  const [createPrError, setCreatePrError] = useState('');
  const [createdPr, setCreatedPr] = useState<CreatedPrResult | null>(null);

  // Open Pull Requests state
  const [openPulls, setOpenPulls] = useState<OpenPullItem[]>([]);
  const [isLoadingPulls, setIsLoadingPulls] = useState(false);
  const [pullsError, setPullsError] = useState('');
  const [actingPrNumber, setActingPrNumber] = useState<number | null>(null);
  const [prActionMessage, setPrActionMessage] = useState('');

  // Open GitHub Issues & AI auto-file matching state
  const [openIssues, setOpenIssues] = useState<GitHubIssueItem[]>([]);
  const [isLoadingIssues, setIsLoadingIssues] = useState(false);
  const [issuesError, setIssuesError] = useState('');
  const [linkedIssue, setLinkedIssue] = useState<GitHubIssueItem | null>(null);
  const [isSuggestingFiles, setIsSuggestingFiles] = useState(false);
  const [fileSuggestions, setFileSuggestions] = useState<FileSuggestion[]>([]);
  const [suggestError, setSuggestError] = useState('');

  // GitHub Actions YAML state
  const [showActionsYaml, setShowActionsYaml] = useState(false);
  const [copiedYaml, setCopiedYaml] = useState(false);
  const [isInstallingWorkflow, setIsInstallingWorkflow] = useState(false);
  const [workflowInstallResult, setWorkflowInstallResult] = useState<CreatedPrResult | null>(null);
  const [workflowInstallError, setWorkflowInstallError] = useState('');

  useEffect(() => {
    setBaseBranch(selectedBranch || 'main');
  }, [selectedBranch]);

  // Seed selected file when user selects one in the inspector
  useEffect(() => {
    if (activeSelectedFilePath && selectedFiles.length === 0) {
      setSelectedFiles([activeSelectedFilePath]);
    }
  }, [activeSelectedFilePath, selectedFiles.length]);

  // Seed from AI Code Review findings if user clicked "Generate Draft PR from Review"
  useEffect(() => {
    if (!reviewSeed) return;
    setMode('review_findings');
    setSelectedFiles([reviewSeed.filePath]);
    setGoalPrompt(
      `Resolve the ${reviewSeed.reviewType} review findings in ${reviewSeed.filePath}:\n\n${reviewSeed.findingsText}`
    );
    setProposal(null);
    setCreatedPr(null);
    setAnalyzeError('');
  }, [reviewSeed]);

  const fetchOpenPulls = async () => {
    if (!linkedRepoUrl) return;
    setIsLoadingPulls(true);
    setPullsError('');
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/github/draft-prs', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          repoUrl: linkedRepoUrl,
          token: patInput.trim() || undefined,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || `Unable to load open pull requests (HTTP ${res.status})`);
      }
      setOpenPulls(Array.isArray(payload.pulls) ? payload.pulls : []);
    } catch (err) {
      setPullsError(err instanceof Error ? err.message : 'Failed to load open pull requests');
    } finally {
      setIsLoadingPulls(false);
    }
  };

  const fetchOpenIssues = async () => {
    if (!linkedRepoUrl) return;
    setIsLoadingIssues(true);
    setIssuesError('');
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/github/issues', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          repoUrl: linkedRepoUrl,
          token: patInput.trim() || undefined,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || `Unable to load open issues (HTTP ${res.status})`);
      }
      setOpenIssues(Array.isArray(payload.issues) ? payload.issues : []);
    } catch (err) {
      setIssuesError(err instanceof Error ? err.message : 'Failed to load open issues');
    } finally {
      setIsLoadingIssues(false);
    }
  };

  const handleSuggestFiles = async (override?: { title?: string; body?: string; prompt?: string }) => {
    const taskPrompt = (override?.prompt ?? goalPrompt).trim();
    const issueTitle = (override?.title ?? linkedIssue?.title ?? '').trim();
    const issueBody = (override?.body ?? linkedIssue?.body ?? '').trim();

    if (!taskPrompt && !issueTitle) {
      setSuggestError('Enter a feature request, bug description, or pick a GitHub Issue first so AI can match files.');
      return;
    }
    if (reviewableFiles.length === 0) {
      setSuggestError('No indexed source files available in this repository.');
      return;
    }

    setIsSuggestingFiles(true);
    setSuggestError('');
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/github/suggest-files', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          repoUrl: linkedRepoUrl,
          goalPrompt: taskPrompt,
          issueTitle,
          issueBody,
          availableFiles: reviewableFiles.slice(0, 350).map((f) => f.path),
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || `AI file matching failed (HTTP ${res.status})`);
      }
      const nextSuggestions: FileSuggestion[] = Array.isArray(payload.suggestions) ? payload.suggestions : [];
      setFileSuggestions(nextSuggestions);
      if (nextSuggestions.length > 0) {
        setSelectedFiles(nextSuggestions.map((s) => s.path).slice(0, 4));
      } else {
        setSuggestError('AI could not narrow down specific files; pick 1-4 files manually on the left.');
      }
    } catch (err) {
      setSuggestError(err instanceof Error ? err.message : 'Failed to match repository files');
    } finally {
      setIsSuggestingFiles(false);
    }
  };

  const handleSelectGitHubIssue = async (issue: GitHubIssueItem) => {
    setLinkedIssue(issue);
    const isEnhancement = issue.labels.some((l) => /feat|enhance|feature/i.test(l));
    setMode(isEnhancement ? 'feature' : 'issues');
    const composedPrompt = [
      `Resolve GitHub Issue #${issue.number}: ${issue.title}`,
      issue.body ? `\nIssue Details:\n${issue.body}` : '',
    ]
      .join('\n')
      .trim();
    setGoalPrompt(composedPrompt);
    setProposal(null);
    setCreatedPr(null);
    setAnalyzeError('');
    await handleSuggestFiles({
      title: issue.title,
      body: issue.body,
      prompt: composedPrompt,
    });
  };

  const handlePrLifecycleAction = async (prNumber: number, action: 'ready_for_review' | 'close') => {
    if (!linkedRepoUrl) return;
    setActingPrNumber(prNumber);
    setPullsError('');
    setPrActionMessage('');
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/github/pr-action', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          repoUrl: linkedRepoUrl,
          token: patInput.trim() || undefined,
          prNumber,
          action,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || `Failed to update PR #${prNumber} (HTTP ${res.status})`);
      }
      setPrActionMessage(
        action === 'ready_for_review'
          ? `PR #${prNumber} is now marked Ready for Review.`
          : `PR #${prNumber} has been closed on GitHub.`
      );
      await fetchOpenPulls();
    } catch (err) {
      setPullsError(err instanceof Error ? err.message : 'Failed to update pull request');
    } finally {
      setActingPrNumber(null);
    }
  };

  useEffect(() => {
    if (linkedRepoUrl) {
      fetchOpenPulls();
      fetchOpenIssues();
    } else {
      setOpenPulls([]);
      setOpenIssues([]);
      setLinkedIssue(null);
      setFileSuggestions([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedRepoUrl]);

  const filteredFiles = useMemo(() => {
    const q = fileQuery.trim().toLowerCase();
    const list = q
      ? reviewableFiles.filter((f) => f.path.toLowerCase().includes(q))
      : reviewableFiles;
    return list.slice(0, 60);
  }, [reviewableFiles, fileQuery]);

  const toggleFileSelection = (path: string) => {
    setSelectedFiles((prev) => {
      if (prev.includes(path)) {
        return prev.filter((p) => p !== path);
      }
      if (prev.length >= 4) return prev;
      return [...prev, path];
    });
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkedRepoUrl) return;
    if (selectedFiles.length === 0) {
      setAnalyzeError('Select at least 1 repository file (up to 4) to analyze.');
      return;
    }
    if (mode === 'feature' && goalPrompt.trim().length < 6) {
      setAnalyzeError('Describe the feature or improvement you want implemented.');
      return;
    }

    setIsAnalyzing(true);
    setAnalyzeError('');
    setCreatePrError('');
    setCreatedPr(null);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/github/analyze-for-pr', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          repoUrl: linkedRepoUrl,
          token: patInput.trim() || undefined,
          branch: baseBranch || selectedBranch || undefined,
          mode,
          goalPrompt: goalPrompt.trim(),
          filePaths: selectedFiles,
          reviewFindings: mode === 'review_findings' ? reviewSeed?.findingsText || goalPrompt.trim() : undefined,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || `AI analysis failed (HTTP ${res.status})`);
      }

      const changes: ProposedFileChange[] = (Array.isArray(payload.fileChanges) ? payload.fileChanges : []).map(
        (c: Omit<ProposedFileChange, 'included'>) => ({
          ...c,
          included: true,
        })
      );

      const nextProposal: DraftPrProposal = {
        repoFullName: payload.repoFullName || repoFullName,
        baseBranch: payload.baseBranch || baseBranch,
        mode: payload.mode || mode,
        model: payload.model || 'gemini-4-hydrogen',
        generatedAt: payload.generatedAt || new Date().toISOString(),
        branchSlug: payload.branchSlug || 'ai/automated-update',
        prTitle: payload.prTitle || 'chore: AI-generated code improvements',
        prSummary: payload.prSummary || '',
        prBody: payload.prBody || '',
        commitMessage: payload.commitMessage || 'chore: apply automated AI improvements',
        identifiedIssues: Array.isArray(payload.identifiedIssues) ? payload.identifiedIssues : [],
        fileChanges: changes,
      };

      const closesSuffix =
        linkedIssue && !String(nextProposal.prBody || '').includes(`#${linkedIssue.number}`)
          ? `\n\nCloses #${linkedIssue.number}`
          : '';
      const resolvedBranchSlug = linkedIssue
        ? `ai/issue-${linkedIssue.number}-${nextProposal.branchSlug.replace(/^ai\//, '').slice(0, 42)}`
        : nextProposal.branchSlug;

      setProposal(nextProposal);
      setBranchName(resolvedBranchSlug);
      setPrTitle(nextProposal.prTitle);
      setCommitMessage(nextProposal.commitMessage);
      setPrBody(`${nextProposal.prBody}${closesSuffix}`.trim());
      setActiveDiffPath(changes[0]?.path || null);
      setDiffViewMode('diff');
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'Failed to analyze repository files');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleToggleProposedFile = (path: string) => {
    setProposal((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        fileChanges: prev.fileChanges.map((f) => (f.path === path ? { ...f, included: !f.included } : f)),
      };
    });
  };

  const handleEditProposedContent = (path: string, updatedText: string) => {
    setProposal((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        fileChanges: prev.fileChanges.map((f) => (f.path === path ? { ...f, newContent: updatedText } : f)),
      };
    });
  };

  const handleCreateDraftPr = async () => {
    if (!proposal || !linkedRepoUrl) return;
    const includedFiles = proposal.fileChanges.filter((f) => f.included);
    if (includedFiles.length === 0) {
      setCreatePrError('Keep at least one file selected to commit to the Draft PR.');
      return;
    }

    setIsCreatingPr(true);
    setCreatePrError('');
    setCreatedPr(null);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/github/create-draft-pr', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          repoUrl: linkedRepoUrl,
          token: patInput.trim() || undefined,
          baseBranch: baseBranch || selectedBranch || undefined,
          branchName: branchName.trim() || proposal.branchSlug,
          prTitle: prTitle.trim() || proposal.prTitle,
          prBody: prBody.trim() || proposal.prBody,
          commitMessage: commitMessage.trim() || proposal.commitMessage,
          draft: createAsDraft,
          fileChanges: includedFiles.map((f) => ({ path: f.path, newContent: f.newContent })),
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || `Failed to open Draft PR (HTTP ${res.status})`);
      }
      setCreatedPr({
        prNumber: Number(payload.prNumber) || 0,
        prUrl: payload.prUrl,
        branchName: payload.branchName,
        baseBranch: payload.baseBranch,
        draft: Boolean(payload.draft),
        committedFiles: Array.isArray(payload.committedFiles) ? payload.committedFiles : [],
      });
      fetchOpenPulls();
    } catch (err) {
      setCreatePrError(err instanceof Error ? err.message : 'Failed to create Draft Pull Request');
    } finally {
      setIsCreatingPr(false);
    }
  };

  const actionsYaml = useMemo(
    () => generateGitHubActionsWorkflowYaml(baseBranch || selectedBranch || 'main'),
    [baseBranch, selectedBranch]
  );

  const handleCopyYaml = () => {
    navigator.clipboard?.writeText(actionsYaml).catch(() => {});
    setCopiedYaml(true);
    setTimeout(() => setCopiedYaml(false), 1800);
  };

  const handleCommitWorkflowAsDraftPr = async () => {
    if (!linkedRepoUrl) return;
    setIsInstallingWorkflow(true);
    setWorkflowInstallError('');
    setWorkflowInstallResult(null);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/github/create-draft-pr', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          repoUrl: linkedRepoUrl,
          token: patInput.trim() || undefined,
          baseBranch: baseBranch || selectedBranch || undefined,
          branchName: 'ai/setup-draft-pr-workflow',
          prTitle: 'ci: add automated AI code analysis & draft PR workflow',
          commitMessage: 'ci: add GitHub Actions workflow for AI draft PRs',
          prBody: [
            '## Summary',
            'Adds `.github/workflows/ai-draft-pr.yml` to automate AI-powered code analysis and Draft Pull Request creation directly inside GitHub Actions.',
            '',
            '## Setup Steps',
            '1. Add `GEMINI_API_KEY` to **Repository Settings > Secrets and variables > Actions**.',
            '2. Enable **Allow GitHub Actions to create and approve pull requests** in **Settings > Actions > General**.',
            '3. Trigger the workflow manually from the **Actions** tab or add the `ai-draft-pr` label to any GitHub Issue.',
          ].join('\n'),
          draft: true,
          fileChanges: [
            {
              path: '.github/workflows/ai-draft-pr.yml',
              newContent: actionsYaml,
            },
          ],
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || `Failed to create workflow Draft PR (HTTP ${res.status})`);
      }
      setWorkflowInstallResult({
        prNumber: Number(payload.prNumber) || 0,
        prUrl: payload.prUrl,
        branchName: payload.branchName,
        baseBranch: payload.baseBranch,
        draft: Boolean(payload.draft),
        committedFiles: Array.isArray(payload.committedFiles) ? payload.committedFiles : [],
      });
      fetchOpenPulls();
    } catch (err) {
      setWorkflowInstallError(err instanceof Error ? err.message : 'Failed to create workflow Draft PR');
    } finally {
      setIsInstallingWorkflow(false);
    }
  };

  const activeFileChange = useMemo(() => {
    if (!proposal || proposal.fileChanges.length === 0) return null;
    return proposal.fileChanges.find((f) => f.path === activeDiffPath) || proposal.fileChanges[0];
  }, [proposal, activeDiffPath]);

  const diffLines = useMemo(() => {
    if (!activeFileChange) return [];
    return buildCompactUnifiedDiff(activeFileChange.originalContent, activeFileChange.newContent);
  }, [activeFileChange]);

  const includedCount = proposal ? proposal.fileChanges.filter((f) => f.included).length : 0;

  if (!linkedRepoUrl) {
    return (
      <section className="bg-white dark:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800/80 rounded-2xl p-6 text-center space-y-3 shadow-xs">
        <GitPullRequestDraft className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
        <div className="space-y-1 max-w-md mx-auto">
          <h3 className="text-sm font-bold text-emerald-950 dark:text-white">
            Link a Repository to Start Draft PR Automation
          </h3>
          <p className="text-xs text-emerald-800 dark:text-emerald-200/80 leading-relaxed">
            Enter your GitHub repository URL and a Personal Access Token (with Contents and Pull Requests write access) in the header above to analyze files and open Draft Pull Requests automatically.
          </p>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Workflow Configuration Card */}
      <section className="bg-white dark:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800/80 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-emerald-950 dark:text-white flex items-center gap-2">
              <GitPullRequestDraft className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>AI Code Analysis &amp; Draft Pull Request Workflow</span>
            </h3>
            <p className="text-xs text-emerald-800 dark:text-emerald-200/80 max-w-2xl leading-relaxed">
              Select target files from <span className="font-mono font-semibold text-emerald-950 dark:text-amber-200">{repoFullName}</span>, let Gemini analyze bugs or build your requested feature, inspect the unified diff, and open a Draft Pull Request directly on GitHub.
            </p>
          </div>
          <div className="text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2 shrink-0">
            <span className="font-mono">{baseBranch}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{selectedFiles.length}/4 files selected</span>
          </div>
        </div>

        {/* Mode Segmented Control */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800">
            <button
              type="button"
              onClick={() => setMode('issues')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                mode === 'issues'
                  ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950 shadow-xs'
                  : 'text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/60'
              }`}
            >
              Find &amp; Fix Issues
            </button>
            <button
              type="button"
              onClick={() => setMode('feature')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                mode === 'feature'
                  ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950 shadow-xs'
                  : 'text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/60'
              }`}
            >
              Implement Feature
            </button>
            <button
              type="button"
              onClick={() => setMode('review_findings')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                mode === 'review_findings'
                  ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950 shadow-xs'
                  : 'text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/60'
              }`}
            >
              From Review Findings
            </button>
          </div>

          {reviewSeed && (
            <button
              type="button"
              onClick={() => onClearReviewSeed?.()}
              className="text-xs text-emerald-700 dark:text-emerald-300 hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear seeded review findings</span>
            </button>
          )}
        </div>

        <form onSubmit={handleAnalyze} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: File Picker */}
          <div className="lg:col-span-5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="pr-file-search" className="text-xs font-semibold text-emerald-950 dark:text-emerald-100">
                Target Files (max 4)
              </label>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={isSuggestingFiles || reviewableFiles.length === 0}
                  onClick={() => handleSuggestFiles()}
                  className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:underline inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-50"
                >
                  {isSuggestingFiles ? (
                    <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                  ) : (
                    <Wand2 className="w-3 h-3 shrink-0" />
                  )}
                  <span>{isSuggestingFiles ? 'Matching...' : 'AI Auto-Select'}</span>
                </button>
                {selectedFiles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFiles([]);
                      setFileSuggestions([]);
                    }}
                    className="text-[11px] text-rose-700 dark:text-rose-300 hover:underline whitespace-nowrap"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {suggestError && (
              <div className="px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-[11px] text-amber-900 dark:text-amber-200">
                {suggestError}
              </div>
            )}

            {fileSuggestions.length > 0 && (
              <div className="px-3 py-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 space-y-1 text-[11px]">
                <div className="font-semibold text-emerald-900 dark:text-emerald-200">AI matched files for this task:</div>
                {fileSuggestions.map((s) => (
                  <div key={s.path} className="text-emerald-800 dark:text-emerald-300/90 leading-snug">
                    <span className="font-mono font-semibold text-emerald-950 dark:text-white">{s.path}</span>
                    {s.reason ? ` — ${s.reason}` : ''}
                  </div>
                ))}
              </div>
            )}

            {selectedFiles.length > 0 && (
              <div className="space-y-1.5">
                {selectedFiles.map((fp) => (
                  <div
                    key={fp}
                    className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-xs"
                  >
                    <span className="font-mono text-[11px] text-emerald-950 dark:text-emerald-100 truncate">{fp}</span>
                    <button
                      type="button"
                      onClick={() => toggleFileSelection(fp)}
                      aria-label={`Remove ${fp}`}
                      className="text-emerald-700 hover:text-rose-600 dark:text-emerald-300 dark:hover:text-rose-300 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="pr-file-search"
                type="text"
                value={fileQuery}
                onChange={(e) => setFileQuery(e.target.value)}
                placeholder="Filter repository files..."
                className="w-full min-h-[40px] pl-8 pr-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700/80 text-xs text-emerald-950 dark:text-white placeholder-emerald-600/60 dark:placeholder-emerald-400/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              />
            </div>

            <div className="max-h-52 overflow-y-auto rounded-xl border border-emerald-200 dark:border-emerald-800 divide-y divide-emerald-100 dark:divide-emerald-800/60 bg-white dark:bg-emerald-950/60">
              {filteredFiles.length === 0 ? (
                <div className="p-4 text-xs text-emerald-700 dark:text-emerald-300 text-center">
                  No matching text files found.
                </div>
              ) : (
                filteredFiles.map((file) => {
                  const isChecked = selectedFiles.includes(file.path);
                  const disabled = !isChecked && selectedFiles.length >= 4;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      disabled={disabled}
                      onClick={() => toggleFileSelection(file.path)}
                      className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-xs transition ${
                        isChecked
                          ? 'bg-emerald-100/90 dark:bg-emerald-800/70 text-emerald-950 dark:text-white font-semibold'
                          : 'text-emerald-900 dark:text-emerald-100 hover:bg-emerald-50 dark:hover:bg-emerald-900/50'
                      } disabled:opacity-45`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <FileCode2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="font-mono text-[11px] truncate">{file.path}</span>
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-300 shrink-0">
                        {isChecked ? 'Selected' : `${Math.max(1, Math.round(file.size / 1024))} KB`}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Goal Prompt & Run Analysis */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="pr-base-branch" className="block text-xs font-semibold text-emerald-950 dark:text-emerald-100">
                    Target Base Branch
                  </label>
                  <select
                    id="pr-base-branch"
                    value={baseBranch}
                    onChange={(e) => setBaseBranch(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700/80 text-xs font-mono text-emerald-950 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    {(availableBranches.length > 0 ? availableBranches : [baseBranch || 'main']).map((br) => (
                      <option key={br} value={br}>
                        {br}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-emerald-950 dark:text-emerald-100">
                    Write Access Status
                  </span>
                  <div className="min-h-[40px] px-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-xs flex items-center gap-2 text-emerald-900 dark:text-emerald-200">
                    <Wrench className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="truncate">
                      {patInput.trim()
                        ? 'Session PAT active for branch & Draft PR writes'
                        : 'Add PAT above before opening Draft PR (analysis works without PAT on public repos)'}
                    </span>
                  </div>
                </div>
              </div>

              {linkedIssue && (
                <div className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                      Issue #{linkedIssue.number}
                    </span>
                    <span className="mx-1.5 text-emerald-500" aria-hidden="true">·</span>
                    <span className="text-emerald-950 dark:text-white font-medium truncate">{linkedIssue.title}</span>
                    <span className="ml-2 text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                      (auto-links Closes #{linkedIssue.number})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLinkedIssue(null)}
                    aria-label="Unlink GitHub issue"
                    className="text-emerald-700 hover:text-rose-600 dark:text-emerald-300 dark:hover:text-rose-300 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="pr-goal-prompt" className="block text-xs font-semibold text-emerald-950 dark:text-emerald-100">
                  {mode === 'feature'
                    ? 'Requested Feature Specification (required)'
                    : mode === 'review_findings'
                      ? 'Code Review Findings to Fix'
                      : 'Optional Focus Instructions (leave blank for automatic bug & security scan)'}
                </label>
                <textarea
                  id="pr-goal-prompt"
                  rows={6}
                  value={goalPrompt}
                  onChange={(e) => setGoalPrompt(e.target.value)}
                  placeholder={
                    mode === 'feature'
                      ? 'Example: Add exponential backoff retry logic and request timeout handling to the API client, with clear TypeScript error types.'
                      : mode === 'review_findings'
                        ? 'Paste security or performance review findings here to auto-generate a fix PR...'
                        : 'Optional: Focus on input validation, null safety, React cleanup hooks, or error handling...'
                  }
                  className="w-full p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700/80 text-xs text-emerald-950 dark:text-white placeholder-emerald-600/60 dark:placeholder-emerald-400/60 leading-relaxed focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                />
              </div>
            </div>

            {analyzeError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-700 text-xs text-rose-800 dark:text-rose-100"
              >
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <span>{analyzeError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
                AI generates a complete diff preview first — nothing is pushed to GitHub until you confirm.
              </span>
              <button
                type="submit"
                disabled={isAnalyzing || selectedFiles.length === 0}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-950 font-bold text-xs flex items-center gap-2 whitespace-nowrap shrink-0 transition disabled:opacity-50"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Analyzing &amp; Generating Patch...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>Analyze &amp; Generate PR Proposal</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Step 2: Proposal, Diff Preview & Draft PR Publisher */}
      {proposal && (
        <section className="bg-white dark:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800/80 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-emerald-200 dark:border-emerald-800/70">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-emerald-950 dark:text-white">
                Proposed Draft Pull Request
              </h3>
              <p className="text-xs text-emerald-800 dark:text-emerald-200/90 leading-relaxed max-w-3xl">
                {proposal.prSummary || 'Review the identified issues, inspect the file diffs below, and publish as a Draft Pull Request on GitHub.'}
              </p>
            </div>
            <div className="text-xs font-mono text-emerald-800 dark:text-emerald-300 tabular-nums shrink-0">
              <span>{proposal.identifiedIssues.length} items</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{includedCount}/{proposal.fileChanges.length} files included</span>
            </div>
          </div>

          {/* Identified Issues / Scope List */}
          {proposal.identifiedIssues.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-emerald-950 dark:text-emerald-100">
                Identified Issues &amp; Implementation Scope
              </h4>
              <div className="divide-y divide-emerald-100 dark:divide-emerald-800/60 border border-emerald-200 dark:border-emerald-800 rounded-xl overflow-hidden">
                {proposal.identifiedIssues.map((issue, idx) => (
                  <div
                    key={`${issue.filePath}-${idx}`}
                    className="p-3 bg-emerald-50/40 dark:bg-emerald-950/50 flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-semibold text-emerald-950 dark:text-white">{issue.title}</div>
                      <p className="text-emerald-800 dark:text-emerald-200/80 leading-relaxed">{issue.description}</p>
                    </div>
                    <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 shrink-0 flex items-center gap-2">
                      <span
                        className={
                          issue.severity === 'critical' || issue.severity === 'high'
                            ? 'text-rose-700 dark:text-rose-300 font-bold'
                            : issue.severity === 'feature'
                              ? 'text-emerald-700 dark:text-emerald-300 font-bold'
                              : 'text-amber-700 dark:text-amber-300 font-semibold'
                        }
                      >
                        {issue.severity.toUpperCase()}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate max-w-[180px]">{issue.filePath}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* File Diff Inspector */}
          {proposal.fileChanges.length === 0 ? (
            <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/60 text-xs text-emerald-900 dark:text-emerald-200">
              No concrete code modifications were needed for the selected files. Try selecting different files or providing a more specific feature prompt.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {proposal.fileChanges.map((change) => {
                    const isActive = activeFileChange?.path === change.path;
                    return (
                      <div
                        key={change.path}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs transition ${
                          isActive
                            ? 'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-400 dark:text-slate-950 dark:border-emerald-400 font-semibold'
                            : 'bg-emerald-50/70 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={change.included}
                          onChange={() => handleToggleProposedFile(change.path)}
                          aria-label={`Include ${change.path} in Draft PR`}
                          className="accent-emerald-600 cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() => setActiveDiffPath(change.path)}
                          className="font-mono text-[11px] whitespace-nowrap"
                        >
                          {change.path}
                        </button>
                        <span className="font-mono text-[10px] tabular-nums opacity-85 whitespace-nowrap">
                          +{change.additions} / -{change.deletions}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800">
                  <button
                    type="button"
                    onClick={() => setDiffViewMode('diff')}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold whitespace-nowrap ${
                      diffViewMode === 'diff'
                        ? 'bg-white dark:bg-emerald-800 text-emerald-950 dark:text-white shadow-xs'
                        : 'text-emerald-800 dark:text-emerald-300'
                    }`}
                  >
                    Unified Diff
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiffViewMode('edit')}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold whitespace-nowrap ${
                      diffViewMode === 'edit'
                        ? 'bg-white dark:bg-emerald-800 text-emerald-950 dark:text-white shadow-xs'
                        : 'text-emerald-800 dark:text-emerald-300'
                    }`}
                  >
                    Edit Full File
                  </button>
                </div>
              </div>

              {activeFileChange && (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 overflow-hidden bg-slate-950 text-slate-100">
                  <div className="px-3.5 py-2 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono text-emerald-300">{activeFileChange.path}</span>
                    <span className="text-slate-300">{activeFileChange.changeSummary}</span>
                  </div>

                  {diffViewMode === 'diff' ? (
                    <div className="max-h-80 overflow-auto font-mono text-[11px] leading-5">
                      {diffLines.length === 0 ? (
                        <div className="p-4 text-slate-400">No textual line changes detected.</div>
                      ) : (
                        diffLines.map((line, idx) => (
                          <div
                            key={idx}
                            className={`flex px-3 ${
                              line.type === 'add'
                                ? 'bg-emerald-950/90 text-emerald-200'
                                : line.type === 'del'
                                  ? 'bg-rose-950/90 text-rose-200'
                                  : 'text-slate-300'
                            }`}
                          >
                            <span className="w-10 text-right pr-2 select-none text-slate-500 tabular-nums shrink-0">
                              {line.oldLine ?? ''}
                            </span>
                            <span className="w-10 text-right pr-2 select-none text-slate-500 tabular-nums shrink-0">
                              {line.newLine ?? ''}
                            </span>
                            <span className="w-4 select-none shrink-0">
                              {line.type === 'add' ? '+' : line.type === 'del' ? '-' : ' '}
                            </span>
                            <span className="whitespace-pre">{line.text}</span>
                          </div>
                        ))
                      )}
                    </div>
                  ) : (
                    <textarea
                      rows={16}
                      value={activeFileChange.newContent}
                      onChange={(e) => handleEditProposedContent(activeFileChange.path, e.target.value)}
                      spellCheck={false}
                      className="w-full p-3.5 bg-slate-950 text-slate-100 font-mono text-[11px] leading-5 focus:outline-none"
                    />
                  )}
                </div>
              )}

              {/* Editable PR Metadata & Publish Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                <div className="space-y-1.5">
                  <label htmlFor="pr-title-input" className="block text-xs font-semibold text-emerald-950 dark:text-emerald-100">
                    Pull Request Title
                  </label>
                  <input
                    id="pr-title-input"
                    type="text"
                    value={prTitle}
                    onChange={(e) => setPrTitle(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700/80 text-xs text-emerald-950 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="pr-branch-input" className="block text-xs font-semibold text-emerald-950 dark:text-emerald-100">
                    New Feature Branch Name
                  </label>
                  <input
                    id="pr-branch-input"
                    type="text"
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700/80 text-xs font-mono text-emerald-950 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label htmlFor="pr-commit-input" className="block text-xs font-semibold text-emerald-950 dark:text-emerald-100">
                    Commit Message
                  </label>
                  <input
                    id="pr-commit-input"
                    type="text"
                    value={commitMessage}
                    onChange={(e) => setCommitMessage(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700/80 text-xs font-mono text-emerald-950 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label htmlFor="pr-body-input" className="block text-xs font-semibold text-emerald-950 dark:text-emerald-100">
                    Pull Request Description (Markdown)
                  </label>
                  <textarea
                    id="pr-body-input"
                    rows={5}
                    value={prBody}
                    onChange={(e) => setPrBody(e.target.value)}
                    className="w-full p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700/80 text-xs font-mono text-emerald-950 dark:text-white leading-relaxed focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  />
                </div>
              </div>

              {createPrError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-700 text-xs text-rose-800 dark:text-rose-100"
                >
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <span>{createPrError}</span>
                </div>
              )}

              {createdPr && (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-400 dark:border-emerald-600 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-bold text-emerald-950 dark:text-white">
                        {createdPr.draft ? 'Draft Pull Request' : 'Pull Request'} #{createdPr.prNumber} Created
                      </div>
                      <div className="text-emerald-800 dark:text-emerald-200 font-mono text-[11px]">
                        {createdPr.branchName} → {createdPr.baseBranch} · {createdPr.committedFiles.length} file(s) committed
                      </div>
                    </div>
                  </div>
                  <a
                    href={createdPr.prUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
                  >
                    <span>Open on GitHub</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-emerald-200 dark:border-emerald-800/70">
                <label className="inline-flex items-center gap-2 text-xs text-emerald-900 dark:text-emerald-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={createAsDraft}
                    onChange={(e) => setCreateAsDraft(e.target.checked)}
                    className="accent-emerald-600"
                  />
                  <span>Open as Draft Pull Request (recommended for human review before merging)</span>
                </label>

                <button
                  type="button"
                  disabled={isCreatingPr || includedCount === 0}
                  onClick={handleCreateDraftPr}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-950 font-bold text-xs flex items-center gap-2 whitespace-nowrap shrink-0 transition disabled:opacity-50"
                >
                  {isCreatingPr ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span>Creating Branch &amp; Draft PR...</span>
                    </>
                  ) : (
                    <>
                      <GitPullRequestDraft className="w-4 h-4 shrink-0" />
                      <span>{createAsDraft ? 'Create Draft Pull Request' : 'Create Pull Request'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Step 2.5: Live GitHub Issues Queue (Issue-to-Draft-PR Triage) */}
      <section className="bg-white dark:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800/80 rounded-2xl p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-emerald-950 dark:text-white flex items-center gap-2">
              <CircleDot className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>GitHub Issues Queue (Auto-Match &amp; Draft PR)</span>
            </h3>
            <p className="text-xs text-emerald-800 dark:text-emerald-300/80">
              Pick any open issue on {repoFullName} — AI selects the relevant files, pre-fills the task, and links <span className="font-mono">Closes #issue</span> in your Draft PR.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchOpenIssues}
            disabled={isLoadingIssues}
            className="px-3 py-1.5 min-h-[36px] rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-100 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingIssues ? 'animate-spin' : ''}`} />
            <span>Refresh Issues</span>
          </button>
        </div>

        {issuesError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-xs text-rose-800 dark:text-rose-200">
            {issuesError}
          </div>
        )}

        {isLoadingIssues ? (
          <div className="py-6 text-center text-xs text-emerald-700 dark:text-emerald-300">
            Loading open GitHub issues...
          </div>
        ) : openIssues.length === 0 ? (
          <div className="py-6 text-center text-xs text-emerald-800/80 dark:text-emerald-300/80 border border-dashed border-emerald-200 dark:border-emerald-800 rounded-xl">
            No open issues found on this repository. You can still select files above to scan for bugs or implement a feature directly.
          </div>
        ) : (
          <div className="divide-y divide-emerald-100 dark:divide-emerald-800/60 border border-emerald-200 dark:border-emerald-800 rounded-xl overflow-hidden max-h-64 overflow-y-auto">
            {openIssues.map((issue) => {
              const isSelectedIssue = linkedIssue?.number === issue.number;
              return (
                <div
                  key={issue.number}
                  className={`p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                    isSelectedIssue
                      ? 'bg-emerald-100/80 dark:bg-emerald-800/50'
                      : 'bg-emerald-50/30 dark:bg-emerald-950/40 hover:bg-emerald-50 dark:hover:bg-emerald-900/40'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <a
                        href={issue.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-emerald-950 dark:text-white hover:underline truncate"
                      >
                        #{issue.number} {issue.title}
                      </a>
                    </div>
                    <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 flex flex-wrap items-center gap-1.5">
                      <span>@{issue.userLogin}</span>
                      {issue.labels.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{issue.labels.join(', ')}</span>
                        </>
                      )}
                      {issue.comments > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{issue.comments} comments</span>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isSuggestingFiles}
                    onClick={() => handleSelectGitHubIssue(issue)}
                    className="min-h-[34px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-950 text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition disabled:opacity-50"
                  >
                    <Wand2 className="w-3 h-3 shrink-0" />
                    <span>{isSelectedIssue ? 'Selected' : 'Load & Auto-Match'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Step 3: Open Pull Requests & GitHub Actions CI Automation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Open Draft / Active PRs */}
        <section className="lg:col-span-6 bg-white dark:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800/80 rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-emerald-950 dark:text-white flex items-center gap-2">
                <GitPullRequest className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Open Pull Requests</span>
              </h3>
              <p className="text-xs text-emerald-800 dark:text-emerald-300/80">
                Track, mark ready for review, or close PRs on {repoFullName}.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchOpenPulls}
              disabled={isLoadingPulls}
              className="px-3 py-1.5 min-h-[36px] rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-100 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingPulls ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {pullsError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-xs text-rose-800 dark:text-rose-200">
              {pullsError}
            </div>
          )}

          {prActionMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-400 dark:border-emerald-600 text-xs text-emerald-950 dark:text-emerald-100 flex items-center justify-between gap-2">
              <span>{prActionMessage}</span>
              <button
                type="button"
                onClick={() => setPrActionMessage('')}
                className="text-emerald-700 dark:text-emerald-300 hover:underline text-[11px] shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {isLoadingPulls ? (
            <div className="py-8 text-center text-xs text-emerald-700 dark:text-emerald-300">
              Loading open pull requests...
            </div>
          ) : openPulls.length === 0 ? (
            <div className="py-8 text-center text-xs text-emerald-800/80 dark:text-emerald-300/80 border border-dashed border-emerald-200 dark:border-emerald-800 rounded-xl">
              No open pull requests on this repository yet. Generate and publish a Draft PR above.
            </div>
          ) : (
            <div className="divide-y divide-emerald-100 dark:divide-emerald-800/60 border border-emerald-200 dark:border-emerald-800 rounded-xl overflow-hidden max-h-72 overflow-y-auto">
              {openPulls.map((pr) => {
                const isBusy = actingPrNumber === pr.number;
                return (
                  <div
                    key={pr.number}
                    className="p-3 flex flex-col gap-2 bg-emerald-50/30 dark:bg-emerald-950/40 hover:bg-emerald-100/50 dark:hover:bg-emerald-900/50 transition"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <a
                          href={pr.htmlUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-emerald-950 dark:text-white hover:underline block truncate"
                        >
                          #{pr.number} {pr.title}
                        </a>
                        <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 flex flex-wrap items-center gap-1.5">
                          <span className={pr.draft ? 'text-amber-700 dark:text-amber-300 font-semibold' : 'text-emerald-700 dark:text-emerald-300 font-semibold'}>
                            {pr.draft ? 'Draft' : 'Ready'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-[160px]">{pr.headBranch}</span>
                          <span>→</span>
                          <span>{pr.baseBranch}</span>
                          <span aria-hidden="true">·</span>
                          <span>@{pr.userLogin}</span>
                        </div>
                      </div>
                      <a
                        href={pr.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open pull request #${pr.number} on GitHub`}
                        className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-200 shrink-0 mt-0.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {pr.draft && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handlePrLifecycleAction(pr.number, 'ready_for_review')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-950 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition disabled:opacity-50"
                        >
                          {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                          <span>Mark Ready</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handlePrLifecycleAction(pr.number, 'close')}
                        className="px-2.5 py-1 rounded-lg border border-rose-300 dark:border-rose-700/80 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition disabled:opacity-50"
                      >
                        <X className="w-3 h-3" />
                        <span>Close PR</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Continuous GitHub Actions Workflow Installer */}
        <section className="lg:col-span-6 bg-white dark:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800/80 rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-emerald-950 dark:text-white flex items-center gap-2">
              <Code2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Continuous GitHub Actions Automation</span>
            </h3>
            <p className="text-xs text-emerald-800 dark:text-emerald-200/80 leading-relaxed">
              Install <span className="font-mono">.github/workflows/ai-draft-pr.yml</span> in your repository so GitHub automatically opens Draft PRs whenever an issue is labeled <span className="font-mono">ai-draft-pr</span> or triggered manually.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCommitWorkflowAsDraftPr}
              disabled={isInstallingWorkflow}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-950 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition disabled:opacity-50"
            >
              {isInstallingWorkflow ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Opening Workflow Draft PR...</span>
                </>
              ) : (
                <>
                  <GitBranch className="w-3.5 h-3.5" />
                  <span>Install Workflow via Draft PR</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyYaml}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-100 hover:bg-emerald-100 dark:hover:bg-emerald-800 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
            >
              {copiedYaml ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedYaml ? 'YAML Copied' : 'Copy YAML'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowActionsYaml((v) => !v)}
              className="min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:underline whitespace-nowrap shrink-0"
            >
              {showActionsYaml ? 'Hide YAML' : 'Preview YAML'}
            </button>
          </div>

          {workflowInstallError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-700 text-xs text-rose-800 dark:text-rose-200">
              {workflowInstallError}
            </div>
          )}

          {workflowInstallResult && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-400 dark:border-emerald-600 flex items-center justify-between gap-2 text-xs">
              <span className="text-emerald-950 dark:text-white font-semibold">
                Workflow Draft PR #{workflowInstallResult.prNumber} opened!
              </span>
              <a
                href={workflowInstallResult.prUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-700 dark:text-emerald-300 font-bold hover:underline inline-flex items-center gap-1 shrink-0"
              >
                <span>View PR</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {showActionsYaml && (
            <pre className="max-h-64 overflow-auto p-3.5 rounded-xl bg-slate-950 text-slate-200 font-mono text-[11px] leading-5 border border-slate-800">
              <code>{actionsYaml}</code>
            </pre>
          )}
        </section>
      </div>
    </div>
  );
};
