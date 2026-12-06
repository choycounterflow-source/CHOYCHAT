import React, { useState } from 'react';
import { Check, Copy, Download, Share2, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  fullWidth?: boolean;
}

const PUBLIC_PWA_LINK = 'https://choychat.onrender.com';

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  fullWidth = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (isInstalled) {
    return null;
  }

  const isInIframe = (() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();

  const isAiStudioHost =
    typeof window !== 'undefined' &&
    (window.location.hostname.includes('ais-dev-') ||
      window.location.hostname.includes('ais-pre-'));

  const activeShareLink = (() => {
    if (typeof window === 'undefined') return PUBLIC_PWA_LINK;
    const origin = window.location.origin || '';
    if (!origin || isAiStudioHost) {
      return PUBLIC_PWA_LINK;
    }
    return origin;
  })();

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard?.writeText(activeShareLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard blocked
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Choy Chat App',
          text: 'Open this link in Chrome or Safari and tap Install App / Add to Home Screen:',
          url: activeShareLink,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopyShareLink();
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`${fullWidth ? 'w-full' : ''} ${
          compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs'
        } rounded-xl bg-[#EA580C] hover:bg-[#DC4F08] text-white font-bold flex items-center justify-center gap-1.5 shadow shrink-0 transition`}
        title="Install Choy Chat App"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{isInstallable ? 'Install App' : 'Install PWA'}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040717]/75 dark:bg-[#040717]/88 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-[#1E325C] p-5 shadow-2xl space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1A294B] pb-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/pwa-192x192.png"
                  alt="Choy Chat"
                  className="w-9 h-9 rounded-lg border border-blue-500/60 object-cover shadow-xs"
                />
                <div>
                  <h3 className="text-sm font-bold text-slate-950 dark:text-white leading-tight">
                    Install Choy Chat PWA
                  </h3>
                  <p className="text-[11px] text-blue-700 dark:text-sky-400">
                    Home Screen App via Share Link
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="text-slate-500 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white p-1"
                aria-label="Close install guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(isInIframe || isAiStudioHost) && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-300/70 dark:border-amber-500/30 p-3 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <Smartphone className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  AI Studio preview links sit behind a Google login gate, so Android Chrome blocks native APK install on{' '}
                  <code className="font-mono">ais-pre</code> URLs. Open the public link below in{' '}
                  <strong>Google Chrome</strong> (Android) or <strong>Safari</strong> (iPhone) for 1-tap Install App, or use Chrome <strong>⋮ → Add to Home screen → Create shortcut</strong>.
                </span>
              </div>
            )}

            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 p-2.5 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Public Installable PWA Link
              </div>
              <div className="text-[11px] font-mono text-slate-800 dark:text-sky-300 break-all select-all">
                {activeShareLink}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="py-1.5 px-2.5 rounded-lg bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="py-1.5 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share Link</span>
                </button>
              </div>
            </div>

            {isIOS ? (
              <ol className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-decimal list-inside">
                <li>Open the Share Link directly in <strong>Safari</strong>.</li>
                <li>Tap the <strong>Share</strong> icon at the bottom toolbar.</li>
                <li>Tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</li>
              </ol>
            ) : (
              <ol className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-decimal list-inside">
                <li>Open the Share Link directly in <strong>Google Chrome</strong> (not Messenger/FB in-app browser).</li>
                <li>Tap the <strong>Install App</strong> button or Chrome menu <strong>(⋮)</strong>.</li>
                <li>Select <strong>Install app</strong> / <strong>Add to Home screen</strong>.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white text-xs font-bold transition"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
