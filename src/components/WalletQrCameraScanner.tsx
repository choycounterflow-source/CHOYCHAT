import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { motion } from 'motion/react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Flashlight,
  FlashlightOff,
  Focus,
  ImageUp,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  SwitchCamera,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

interface BarcodeDetectorConstructorLike {
  new (options?: { formats?: string[] }): BarcodeDetectorLike;
}

export interface WalletQrCameraScannerProps {
  onDetected: (walletQrCode: string) => void;
  onClose?: () => void;
  keepPreviewAfterDetect?: boolean;
  rescanSignal?: number;
}

const VALID_WALLET_QR_REGEX = /^WQR-[A-Z0-9]{6,12}$/;
const MAX_QR_IMAGE_BYTES = 10 * 1024 * 1024;
const AUTO_FOCUS_INTERVAL_MS = 3000;

export function parseStrictWalletQrPayload(raw: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed.length > 2048) return null;

  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const parsed = new URL(trimmed);
      const param = (parsed.searchParams.get('wallet_qr') || '').trim().toUpperCase();
      if (VALID_WALLET_QR_REGEX.test(param)) {
        return param;
      }
    }
  } catch {
    // Fall through to direct code match
  }

  const direct = trimmed.toUpperCase();
  if (VALID_WALLET_QR_REGEX.test(direct)) {
    return direct;
  }

  const embedded = direct.match(/\bWQR-[A-Z0-9]{6,12}\b/);
  return embedded ? embedded[0] : null;
}

export const WalletQrCameraScanner: React.FC<WalletQrCameraScannerProps> = ({
  onDetected,
  onClose,
  keepPreviewAfterDetect = false,
  rescanSignal = 0,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScanTsRef = useRef<number>(0);
  const detectedRef = useRef<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [status, setStatus] = useState<'starting' | 'scanning' | 'paused' | 'detected' | 'error'>('starting');
  const [detectedCode, setDetectedCode] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [invalidHint, setInvalidHint] = useState<string>('');
  const [torchSupported, setTorchSupported] = useState<boolean>(false);
  const [torchOn, setTorchOn] = useState<boolean>(false);
  const [torchMode, setTorchMode] = useState<'off' | 'hardware' | 'screen'>('off');
  const [torchBusy, setTorchBusy] = useState<boolean>(false);
  const [autoFocusEnabled, setAutoFocusEnabled] = useState<boolean>(true);
  const [isFocusing, setIsFocusing] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [decodingImage, setDecodingImage] = useState<boolean>(false);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [restartTick, setRestartTick] = useState<number>(0);

  const torchModeRef = useRef<'off' | 'hardware' | 'screen'>('off');
  const soundEnabledRef = useRef<boolean>(true);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const focusPulseTimerRef = useRef<number | null>(null);
  const focusRestoreTimerRef = useRef<number | null>(null);

  useEffect(() => {
    torchModeRef.current = torchMode;
  }, [torchMode]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      const ctx = audioCtxRef.current;
      audioCtxRef.current = null;
      if (ctx && ctx.state !== 'closed') {
        void ctx.close().catch(() => {});
      }
    };
  }, []);

  const getOrCreateAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    const AudioCtxCtor =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (typeof AudioCtxCtor !== 'function') return null;

    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      try {
        audioCtxRef.current = new AudioCtxCtor();
      } catch {
        return null;
      }
    }
    return audioCtxRef.current;
  }, []);

  const playScanPingSound = useCallback(() => {
    if (!soundEnabledRef.current) return;
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;

    const triggerTone = () => {
      try {
        const now = ctx.currentTime;

        // Primary subtle crystal ping tone (C6 -> gentle harmonic decay)
        const oscMain = ctx.createOscillator();
        const gainMain = ctx.createGain();
        oscMain.type = 'sine';
        oscMain.frequency.setValueAtTime(1046.5, now);
        oscMain.frequency.exponentialRampToValueAtTime(1318.5, now + 0.045);

        gainMain.gain.setValueAtTime(0.0001, now);
        gainMain.gain.linearRampToValueAtTime(0.11, now + 0.008);
        gainMain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

        oscMain.connect(gainMain);
        gainMain.connect(ctx.destination);
        oscMain.start(now);
        oscMain.stop(now + 0.25);

        // Soft upper overtone shimmer for crisp POS wallet feedback
        const oscOver = ctx.createOscillator();
        const gainOver = ctx.createGain();
        oscOver.type = 'triangle';
        oscOver.frequency.setValueAtTime(2093.0, now + 0.02);

        gainOver.gain.setValueAtTime(0.0001, now + 0.02);
        gainOver.gain.linearRampToValueAtTime(0.035, now + 0.03);
        gainOver.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);

        oscOver.connect(gainOver);
        gainOver.connect(ctx.destination);
        oscOver.start(now + 0.02);
        oscOver.stop(now + 0.2);
      } catch {
        // Ignore Web Audio errors on restricted devices
      }
    };

    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(triggerTone)
        .catch(() => {});
    } else {
      triggerTone();
    }
  }, [getOrCreateAudioContext]);

  const clearFocusTimers = useCallback(() => {
    if (focusPulseTimerRef.current !== null) {
      window.clearTimeout(focusPulseTimerRef.current);
      focusPulseTimerRef.current = null;
    }
    if (focusRestoreTimerRef.current !== null) {
      window.clearTimeout(focusRestoreTimerRef.current);
      focusRestoreTimerRef.current = null;
    }
    setIsFocusing(false);
  }, []);

  const stopCamera = useCallback(() => {
    clearFocusTimers();
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const activeStream = streamRef.current;
    if (activeStream) {
      activeStream.getTracks().forEach((track) => {
        try {
          if (track.kind === 'video' && typeof track.applyConstraints === 'function') {
            void track
              .applyConstraints({ advanced: [{ torch: false } as MediaTrackConstraintSet] })
              .catch(() => {});
          }
          track.stop();
        } catch {
          // Ignore track stop failures
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchOn(false);
    setTorchMode('off');
    setTorchSupported(false);
  }, [clearFocusTimers]);

  const handleDecodedRaw = useCallback(
    (rawValue: string) => {
      if (detectedRef.current) return;
      const validCode = parseStrictWalletQrPayload(rawValue);
      if (!validCode) {
        setInvalidHint('Not a Choy Chat Wallet QR code — align a member Wallet QR inside the frame.');
        return;
      }
      detectedRef.current = true;
      setInvalidHint('');
      setDetectedCode(validCode);
      playScanPingSound();
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(200);
        } catch {
          // Ignore vibration errors on unsupported or restricted browsers
        }
      }
      stopCamera();
      if (keepPreviewAfterDetect) {
        setStatus('detected');
      }
      onDetected(validCode);
    },
    [keepPreviewAfterDetect, onDetected, playScanPingSound, stopCamera]
  );

  // Re-arm scanner cleanly when parent requests a new scan
  useEffect(() => {
    if (rescanSignal <= 0) return;
    detectedRef.current = false;
    setDetectedCode(null);
    setInvalidHint('');
    setRestartTick((t) => t + 1);
  }, [rescanSignal]);

  useEffect(() => {
    if (status === 'paused' || status === 'detected') {
      return;
    }

    let cancelled = false;
    detectedRef.current = false;
    setStatus('starting');
    setErrorMessage('');
    setInvalidHint('');

    const startCameraAndLoop = async () => {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (!cancelled) {
          setStatus('error');
          setErrorMessage(
            'Live camera preview is unavailable in this browser. Drop a QR screenshot here or tap "Scan Image" below.'
          );
        }
        return;
      }

      let stream: MediaStream | null = null;
      const videoConstraints: MediaTrackConstraints = selectedDeviceId
        ? {
            deviceId: { exact: selectedDeviceId },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          }
        : {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          };

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });
      } catch {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        } catch (err: unknown) {
          if (cancelled) return;
          const errName = err instanceof Error ? err.name : '';
          setStatus('error');
          if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
            setErrorMessage(
              'Camera permission was denied. Allow camera access in your browser settings to activate the live preview, or drop/upload a QR photo below.'
            );
          } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
            setErrorMessage(
              'No camera device detected. Drag and drop a Wallet QR screenshot onto this preview area or click "Scan Image".'
            );
          } else if (errName === 'NotReadableError') {
            setErrorMessage('Camera is currently busy in another app or tab. Close the other camera stream and retry.');
          } else {
            setErrorMessage(
              'Could not open live camera preview. Retry camera access or upload a QR image to scan.'
            );
          }
          return;
        }
      }

      if (cancelled || !stream) {
        stream?.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;

      // Enumerate available video cameras for quick switching
      if (typeof navigator.mediaDevices.enumerateDevices === 'function') {
        try {
          const allDevices = await navigator.mediaDevices.enumerateDevices();
          if (!cancelled) {
            setCameras(allDevices.filter((d) => d.kind === 'videoinput'));
          }
        } catch {
          // Ignore enumerateDevices errors
        }
      }

      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
        try {
          const caps = videoTrack.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
          setTorchSupported(Boolean(caps.torch));
        } catch {
          setTorchSupported(false);
        }
      }

      const videoEl = videoRef.current;
      if (!videoEl) {
        stopCamera();
        return;
      }

      videoEl.srcObject = stream;
      try {
        await videoEl.play();
      } catch {
        // Autoplay resolves once metadata arrives
      }

      if (cancelled) {
        stopCamera();
        return;
      }

      setStatus('scanning');

      let nativeDetector: BarcodeDetectorLike | null = null;
      const BarcodeDetectorCtor = (
        window as Window & { BarcodeDetector?: BarcodeDetectorConstructorLike }
      ).BarcodeDetector;
      if (typeof BarcodeDetectorCtor === 'function') {
        try {
          nativeDetector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
        } catch {
          nativeDetector = null;
        }
      }

      const scanFrame = async (timestamp: number) => {
        if (cancelled || detectedRef.current) return;

        if (timestamp - lastScanTsRef.current >= 160) {
          lastScanTsRef.current = timestamp;
          const v = videoRef.current;
          const c = canvasRef.current;

          if (v && v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0) {
            let decodedText: string | null = null;

            if (nativeDetector) {
              try {
                const hits = await nativeDetector.detect(v);
                if (hits.length > 0 && typeof hits[0].rawValue === 'string' && hits[0].rawValue.trim()) {
                  decodedText = hits[0].rawValue;
                }
              } catch {
                nativeDetector = null;
              }
            }

            if (!decodedText && c) {
              const maxSide = 640;
              const scale = Math.min(1, maxSide / Math.max(v.videoWidth, v.videoHeight));
              const w = Math.max(1, Math.round(v.videoWidth * scale));
              const h = Math.max(1, Math.round(v.videoHeight * scale));
              if (c.width !== w) c.width = w;
              if (c.height !== h) c.height = h;
              const ctx = c.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(v, 0, 0, w, h);
                const imageData = ctx.getImageData(0, 0, w, h);
                const result = jsQR(imageData.data, w, h, { inversionAttempts: 'attemptBoth' });
                if (result && result.data) {
                  decodedText = result.data;
                }
              }
            }

            if (decodedText && !cancelled) {
              handleDecodedRaw(decodedText);
              if (detectedRef.current) return;
            }
          }
        }

        if (!cancelled && !detectedRef.current) {
          rafRef.current = window.requestAnimationFrame((ts) => {
            void scanFrame(ts);
          });
        }
      };

      rafRef.current = window.requestAnimationFrame((ts) => {
        void scanFrame(ts);
      });
    };

    void startCameraAndLoop();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [facingMode, selectedDeviceId, restartTick, handleDecodedRaw, stopCamera]);

  const handleToggleTorch = async () => {
    if (torchBusy) return;
    setTorchBusy(true);
    try {
      const track = streamRef.current?.getVideoTracks()[0];

      if (torchOn) {
        if (torchMode === 'hardware' && track && typeof track.applyConstraints === 'function') {
          try {
            await track.applyConstraints({
              advanced: [{ torch: false } as MediaTrackConstraintSet],
            });
          } catch {
            try {
              await track.applyConstraints({ torch: false } as MediaTrackConstraints);
            } catch {
              // Ignore torch off errors
            }
          }
        }
        setTorchOn(false);
        setTorchMode('off');
        return;
      }

      // Attempt native hardware LED torch when a live camera track is active
      if (track && typeof track.applyConstraints === 'function') {
        let hardwareEnabled = false;
        try {
          await track.applyConstraints({
            advanced: [{ torch: true } as MediaTrackConstraintSet],
          });
          hardwareEnabled = true;
        } catch {
          try {
            await track.applyConstraints({ torch: true } as MediaTrackConstraints);
            hardwareEnabled = true;
          } catch {
            hardwareEnabled = false;
          }
        }

        if (hardwareEnabled) {
          setTorchSupported(true);
          setTorchOn(true);
          setTorchMode('hardware');
          return;
        }
      }

      // Fallback for devices/cameras without hardware LED flash: Screen Fill-Light boost
      setTorchSupported(false);
      setTorchOn(true);
      setTorchMode('screen');
    } finally {
      setTorchBusy(false);
    }
  };

  const triggerCameraAutoFocus = useCallback(async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || track.readyState !== 'live') return;

    // Trigger subtle visual focus lock pulse on the viewfinder reticle
    if (focusPulseTimerRef.current !== null) {
      window.clearTimeout(focusPulseTimerRef.current);
    }
    setIsFocusing(true);
    focusPulseTimerRef.current = window.setTimeout(() => {
      setIsFocusing(false);
      focusPulseTimerRef.current = null;
    }, 550);

    if (typeof track.applyConstraints !== 'function') return;

    const keepTorch = torchModeRef.current === 'hardware';
    let focusModes: string[] = [];
    if (typeof track.getCapabilities === 'function') {
      try {
        const caps = track.getCapabilities() as MediaTrackCapabilities & { focusMode?: string[] };
        if (Array.isArray(caps.focusMode)) {
          focusModes = caps.focusMode;
        }
      } catch {
        focusModes = [];
      }
    }

    try {
      if (focusModes.includes('single-shot')) {
        await track.applyConstraints({
          advanced: [
            {
              focusMode: 'single-shot',
              ...(keepTorch ? { torch: true } : {}),
            } as MediaTrackConstraintSet,
          ],
        });
        if (focusModes.includes('continuous')) {
          if (focusRestoreTimerRef.current !== null) {
            window.clearTimeout(focusRestoreTimerRef.current);
          }
          focusRestoreTimerRef.current = window.setTimeout(() => {
            focusRestoreTimerRef.current = null;
            const liveTrack = streamRef.current?.getVideoTracks()[0];
            if (!liveTrack || liveTrack.readyState !== 'live') return;
            void liveTrack
              .applyConstraints({
                advanced: [
                  {
                    focusMode: 'continuous',
                    ...(torchModeRef.current === 'hardware' ? { torch: true } : {}),
                  } as MediaTrackConstraintSet,
                ],
              })
              .catch(() => {});
          }, 450);
        }
      } else if (focusModes.includes('continuous') || focusModes.length === 0) {
        await track.applyConstraints({
          advanced: [
            {
              focusMode: 'continuous',
              ...(keepTorch ? { torch: true } : {}),
            } as MediaTrackConstraintSet,
          ],
        });
      }
    } catch {
      // Some desktop webcams / Safari do not support programmatic focusMode constraints
    }
  }, []);

  // Periodic 3-second auto-focus loop while live camera scanning is active
  useEffect(() => {
    if (status !== 'scanning' || !autoFocusEnabled) {
      clearFocusTimers();
      return;
    }

    const intervalId = window.setInterval(() => {
      void triggerCameraAutoFocus();
    }, AUTO_FOCUS_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
      clearFocusTimers();
    };
  }, [status, autoFocusEnabled, triggerCameraAutoFocus, clearFocusTimers]);

  const handlePauseResume = () => {
    if (status === 'scanning') {
      stopCamera();
      setStatus('paused');
    } else {
      detectedRef.current = false;
      setDetectedCode(null);
      setStatus('starting');
      setRestartTick((t) => t + 1);
    }
  };

  const handleScanImageFile = async (file: File | undefined) => {
    if (!file) return;
    setInvalidHint('');

    if (!file.type.startsWith('image/')) {
      setInvalidHint('Select a valid image file (PNG, JPG, or WebP) containing a Wallet QR code.');
      return;
    }
    if (file.size > MAX_QR_IMAGE_BYTES) {
      setInvalidHint('QR image is too large (max 10 MB).');
      return;
    }

    setDecodingImage(true);
    try {
      const bitmapUrl = URL.createObjectURL(file);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('Could not read the selected image.'));
          el.src = bitmapUrl;
        });

        const maxSide = 1024;
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
        const offscreen = document.createElement('canvas');
        offscreen.width = w;
        offscreen.height = h;
        const ctx = offscreen.getContext('2d', { willReadFrequently: true });
        if (!ctx) throw new Error('Canvas image decoding is unavailable.');

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const result = jsQR(imageData.data, w, h, { inversionAttempts: 'attemptBoth' });
        if (!result || !result.data) {
          setInvalidHint('No QR code found in that image. Make sure the QR code is sharp and uncropped.');
          return;
        }
        detectedRef.current = false;
        handleDecodedRaw(result.data);
      } finally {
        URL.revokeObjectURL(bitmapUrl);
      }
    } catch (err: unknown) {
      setInvalidHint(err instanceof Error ? err.message : 'Failed to decode QR image.');
    } finally {
      setDecodingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleScanImageFile(file);
    }
  };

  return (
    <div className="rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-xl">
      {/* Scanner Top Toolbar */}
      <div className="px-4 py-3 bg-slate-900/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#2563EB]/20 border border-[#2563EB]/40 text-sky-400 flex items-center justify-center shrink-0">
            <Camera className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-white truncate flex items-center gap-2">
              <span>Live Camera Preview</span>
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider ${
                  status === 'scanning'
                    ? 'text-sky-400'
                    : status === 'detected'
                    ? 'text-amber-300'
                    : status === 'paused'
                    ? 'text-slate-400'
                    : status === 'starting'
                    ? 'text-sky-300'
                    : 'text-amber-400'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    status === 'scanning'
                      ? 'bg-sky-400 animate-pulse'
                      : status === 'detected'
                      ? 'bg-amber-400'
                      : status === 'error'
                      ? 'bg-amber-500'
                      : 'bg-slate-500'
                  }`}
                />
                {status === 'scanning'
                  ? 'Scanning'
                  : status === 'detected'
                  ? 'QR Detected'
                  : status === 'paused'
                  ? 'Paused'
                  : status === 'starting'
                  ? 'Connecting'
                  : 'Standby'}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {status === 'scanning'
                ? torchOn
                  ? torchMode === 'hardware'
                    ? 'Flashlight ON · Align member Wallet QR inside markers'
                    : 'Screen Fill Light ON · Brightening low-light preview'
                  : 'Align another member’s Wallet QR inside the viewfinder'
                : status === 'detected' && detectedCode
                ? `Detected ${detectedCode} — confirm payment on the right`
                : status === 'paused'
                ? 'Camera preview paused — tap Resume to scan again'
                : status === 'starting'
                ? 'Initializing camera stream...'
                : 'Allow camera access or drop a Wallet QR photo onto the frame'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {cameras.length > 1 && (
            <div className="relative hidden sm:flex items-center">
              <Video className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <select
                aria-label="Select camera"
                value={selectedDeviceId}
                onChange={(e) => setSelectedDeviceId(e.target.value)}
                className="pl-7 pr-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 max-w-[140px] truncate focus:outline-none focus:border-sky-500"
              >
                <option value="">Auto Camera</option>
                {cameras.map((cam, idx) => (
                  <option key={cam.deviceId || idx} value={cam.deviceId}>
                    {cam.label || `Camera ${idx + 1}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Always-Accessible Flashlight Toggle Button */}
          <button
            type="button"
            aria-pressed={torchOn}
            disabled={torchBusy || status === 'detected'}
            onClick={() => void handleToggleTorch()}
            title={
              torchOn
                ? torchMode === 'hardware'
                  ? 'Turn off flashlight'
                  : 'Turn off screen fill light'
                : torchSupported
                ? 'Turn on camera flashlight'
                : 'Turn on low-light flashlight / screen fill light'
            }
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 disabled:opacity-45 ${
              torchOn
                ? 'bg-amber-400 border-amber-300 text-slate-950 shadow-[0_0_14px_rgba(251,191,36,0.45)]'
                : 'bg-slate-800 border-slate-700 text-slate-100 hover:border-amber-400/70 hover:text-amber-200'
            }`}
          >
            {torchOn ? <Flashlight className="w-3.5 h-3.5 shrink-0" /> : <FlashlightOff className="w-3.5 h-3.5 shrink-0" />}
            <span>{torchOn ? 'Flash On' : 'Flash'}</span>
          </button>

          {/* Subtle Scan Ping Sound Toggle */}
          <button
            type="button"
            aria-pressed={soundEnabled}
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) {
                const ctx = getOrCreateAudioContext();
                if (ctx && ctx.state === 'suspended') {
                  void ctx.resume().catch(() => {});
                }
              }
            }}
            title={soundEnabled ? 'Mute scan ping sound' : 'Enable scan ping sound'}
            className={`p-2 rounded-lg border transition ${
              soundEnabled
                ? 'bg-slate-800 border-slate-700 text-sky-300 hover:border-sky-500'
                : 'bg-slate-800/70 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {status === 'scanning' && (
            <button
              type="button"
              onClick={() => {
                setSelectedDeviceId('');
                setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
              }}
              title="Flip camera"
              className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 hover:border-sky-500 transition"
            >
              <SwitchCamera className="w-4 h-4" />
            </button>
          )}

          {(status === 'scanning' || status === 'paused') && (
            <button
              type="button"
              onClick={handlePauseResume}
              title={status === 'scanning' ? 'Pause camera' : 'Resume camera'}
              className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 hover:border-sky-500 transition"
            >
              {status === 'scanning' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          )}

          {onClose && (
            <button
              type="button"
              onClick={() => {
                stopCamera();
                onClose();
              }}
              title="Close scanner"
              className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Camera Preview Area (Always Visible Visual Viewfinder) */}
      <div
        onClick={() => {
          if (status === 'scanning') {
            void triggerCameraAutoFocus();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`relative aspect-[4/3] sm:aspect-[16/10] w-full bg-[#050A18] overflow-hidden flex items-center justify-center border-y border-sky-400/25 transition ${
          status === 'scanning' ? 'cursor-crosshair' : ''
        } ${
          isDragOver
            ? 'ring-2 ring-inset ring-sky-400'
            : torchOn && torchMode === 'screen'
            ? 'ring-[10px] ring-inset ring-white/95 shadow-[inset_0_0_52px_rgba(255,255,255,0.65)]'
            : 'ring-1 ring-inset ring-white/20'
        }`}
      >
        {/* Low-Light Screen Fill-Light Soft Illumination Overlay */}
        {torchOn && torchMode === 'screen' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-radial from-transparent via-white/10 to-white/45"
          />
        )}

        {/* Subtle technical viewfinder grid visible when camera is inactive */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(56,189,248,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.18) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />

        {/* Subtle High-Contrast Outer Viewport Corner Markers */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-3 z-10">
          <span className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-white/55 drop-shadow-[0_1px_3px_rgba(2,6,23,0.95)] rounded-tl-sm" />
          <span className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-white/55 drop-shadow-[0_1px_3px_rgba(2,6,23,0.95)] rounded-tr-sm" />
          <span className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-white/55 drop-shadow-[0_1px_3px_rgba(2,6,23,0.95)] rounded-bl-sm" />
          <span className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-white/55 drop-shadow-[0_1px_3px_rgba(2,6,23,0.95)] rounded-br-sm" />
        </div>

        {/* Live Video Stream */}
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`w-full h-full object-cover transition-all duration-300 ${
            status === 'scanning' ? 'opacity-100' : 'opacity-0'
          } ${torchOn && torchMode === 'screen' ? 'brightness-125 contrast-110' : ''}`}
        />
        <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

        {/* Always-Present High-Contrast Viewfinder Frame & Precision Corner Markers */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <div
            className={`w-52 h-52 sm:w-60 sm:h-60 relative rounded-2xl border transition-all duration-200 ${
              status === 'detected'
                ? 'border-amber-300/80 ring-1 ring-slate-950/75 shadow-[0_0_0_9999px_rgba(2,6,23,0.68)]'
                : status === 'scanning'
                ? 'border-white/45 ring-1 ring-slate-950/70 shadow-[0_0_0_9999px_rgba(2,6,23,0.48)]'
                : 'border-white/30 ring-1 ring-slate-950/60'
            }`}
          >
            {/* High-Contrast Precision Corner L-Markers (dark drop shadow + bright edge) */}
            <span
              className={`absolute -top-0.5 -left-0.5 w-10 h-10 border-t-[4px] border-l-[4px] rounded-tl-xl drop-shadow-[0_0_6px_rgba(2,6,23,0.95)] transition-colors ${
                status === 'detected' ? 'border-amber-300' : 'border-white'
              }`}
            >
              <span
                className={`absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full ${
                  status === 'detected' ? 'bg-amber-300' : 'bg-sky-400'
                }`}
              />
            </span>
            <span
              className={`absolute -top-0.5 -right-0.5 w-10 h-10 border-t-[4px] border-r-[4px] rounded-tr-xl drop-shadow-[0_0_6px_rgba(2,6,23,0.95)] transition-colors ${
                status === 'detected' ? 'border-amber-300' : 'border-white'
              }`}
            >
              <span
                className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${
                  status === 'detected' ? 'bg-amber-300' : 'bg-sky-400'
                }`}
              />
            </span>
            <span
              className={`absolute -bottom-0.5 -left-0.5 w-10 h-10 border-b-[4px] border-l-[4px] rounded-bl-xl drop-shadow-[0_0_6px_rgba(2,6,23,0.95)] transition-colors ${
                status === 'detected' ? 'border-amber-300' : 'border-white'
              }`}
            >
              <span
                className={`absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full ${
                  status === 'detected' ? 'bg-amber-300' : 'bg-sky-400'
                }`}
              />
            </span>
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-10 h-10 border-b-[4px] border-r-[4px] rounded-br-xl drop-shadow-[0_0_6px_rgba(2,6,23,0.95)] transition-colors ${
                status === 'detected' ? 'border-amber-300' : 'border-white'
              }`}
            >
              <span
                className={`absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${
                  status === 'detected' ? 'bg-amber-300' : 'bg-sky-400'
                }`}
              />
            </span>

            {/* Subtle Center Reticle Crosshair & 3-Second Auto-Focus Lock Pulse */}
            {status === 'scanning' && (
              <div
                aria-hidden="true"
                className="absolute inset-0 flex items-center justify-center"
              >
                {isFocusing && (
                  <motion.div
                    initial={{ scale: 1.45, opacity: 0.95 }}
                    animate={{ scale: 1, opacity: 0 }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className="absolute w-14 h-14 rounded-xl border-2 border-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.85)]"
                  />
                )}
                <div className={`relative w-5 h-5 transition-opacity ${isFocusing ? 'opacity-95' : 'opacity-50'}`}>
                  <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1.5px] bg-white/85 drop-shadow-[0_1px_2px_rgba(2,6,23,0.95)]" />
                  <span className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1.5px] bg-white/85 drop-shadow-[0_1px_2px_rgba(2,6,23,0.95)]" />
                </div>
              </div>
            )}

            {/* Smooth GPU-Accelerated Scanning Line & Luminous Glow Trail when Active */}
            {(status === 'scanning' || status === 'starting' || decodingImage) && (
              <div className="absolute inset-1.5 overflow-hidden rounded-xl">
                <motion.div
                  aria-hidden="true"
                  initial={{ y: -24, opacity: 0.75 }}
                  animate={{ y: [-24, 212, -24], opacity: [0.75, 1, 0.75] }}
                  transition={{
                    duration: 2.2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="absolute inset-x-0 top-0 will-change-transform"
                >
                  {/* Soft luminous scanner trail */}
                  <div className="h-8 w-full bg-gradient-to-b from-sky-400/0 via-sky-400/18 to-sky-400/35" />
                  {/* Crisp laser core line */}
                  <div className="h-[2.5px] w-full bg-gradient-to-r from-sky-400/10 via-sky-300 to-sky-400/10 shadow-[0_0_18px_2px_rgba(56,189,248,0.95)]" />
                  {/* Subtle downward glow */}
                  <div className="h-4 w-full bg-gradient-to-b from-sky-400/25 to-transparent" />
                </motion.div>
              </div>
            )}
          </div>

          {/* High-Contrast Alignment Guide Caption while Live Scanning */}
          {status === 'scanning' && !invalidHint && (
            <div className="mt-3 px-3 py-1 rounded-lg bg-slate-950/75 border border-white/15 text-[11px] font-semibold text-white/90 tracking-tight shadow">
              Center Wallet QR inside corner markers
            </div>
          )}
        </div>

        {/* Starting State Overlay */}
        {status === 'starting' && (
          <div className="relative z-10 flex flex-col items-center justify-center gap-2.5 text-slate-200 px-4 text-center">
            <Loader2 className="w-7 h-7 animate-spin text-sky-400" />
            <span className="text-xs font-bold tracking-tight">Opening camera preview...</span>
          </div>
        )}

        {/* Paused State Overlay */}
        {status === 'paused' && (
          <div className="relative z-10 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-900/90 border border-slate-700 text-sky-400 flex items-center justify-center">
              <Pause className="w-5 h-5" />
            </div>
            <div className="text-xs font-bold text-slate-200">Camera preview paused</div>
            <button
              type="button"
              onClick={handlePauseResume}
              className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow transition whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              Resume Live Camera
            </button>
          </div>
        )}

        {/* Detected Success Overlay */}
        {status === 'detected' && detectedCode && (
          <div className="relative z-10 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="w-13 h-13 rounded-2xl bg-[#2563EB] text-white flex items-center justify-center shadow-lg">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                Wallet QR Captured
              </div>
              <div className="font-mono text-base font-black text-white mt-0.5">{detectedCode}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                detectedRef.current = false;
                setDetectedCode(null);
                setStatus('starting');
                setRestartTick((t) => t + 1);
              }}
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Scan Another Wallet QR
            </button>
          </div>
        )}

        {/* Camera Unavailable / Permission Denied Overlay (inside visual viewfinder) */}
        {status === 'error' && (
          <div className="relative z-10 flex flex-col items-center justify-center gap-3 px-6 text-center max-w-sm">
            <div className="w-11 h-11 rounded-2xl bg-slate-900/90 border border-amber-500/45 text-amber-400 flex items-center justify-center shadow">
              <AlertCircle className="w-5 h-5" />
            </div>
            <p className="text-xs text-slate-200 leading-relaxed bg-slate-950/75 px-3 py-2 rounded-xl border border-slate-800">
              {errorMessage}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setStatus('starting');
                  setRestartTick((t) => t + 1);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Enable Camera
              </button>
              <button
                type="button"
                disabled={decodingImage}
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap"
              >
                {decodingImage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageUp className="w-3.5 h-3.5 text-sky-400" />}
                Upload QR Image
              </button>
            </div>
          </div>
        )}

        {/* Drag-and-Drop Overlay */}
        {isDragOver && (
          <div className="absolute inset-0 z-20 bg-[#2563EB]/30 backdrop-blur-[2px] flex items-center justify-center">
            <div className="px-4 py-2.5 rounded-xl bg-slate-950/90 border border-sky-400 text-xs font-extrabold text-white">
              Drop Wallet QR image to scan
            </div>
          </div>
        )}

        {/* Non-blocking Warning for Unrelated QR Codes */}
        {invalidHint && (
          <div
            role="status"
            className="absolute bottom-3 inset-x-3 z-20 mx-auto max-w-md rounded-xl bg-slate-950/95 border border-amber-400/50 px-3 py-2 text-[11px] font-semibold text-amber-200 flex items-center gap-2 shadow-lg"
          >
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{invalidHint}</span>
          </div>
        )}
      </div>

      {/* Bottom Utility Strip */}
      <div className="px-4 py-3 bg-slate-900/95 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-slate-400">
          {status === 'scanning' && autoFocusEnabled
            ? isFocusing
              ? 'Focusing camera lens...'
              : 'Auto-focus active every 3s · Tap preview to refocus'
            : 'Supports live camera or drag-and-drop QR PNG · Auto-reads WQR-…'}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-pressed={autoFocusEnabled}
            onClick={() => {
              const next = !autoFocusEnabled;
              setAutoFocusEnabled(next);
              if (next && status === 'scanning') {
                void triggerCameraAutoFocus();
              }
            }}
            title={autoFocusEnabled ? 'Auto-focus triggers every 3s (click to disable)' : 'Enable 3-second auto-focus'}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap ${
              autoFocusEnabled
                ? 'bg-[#2563EB]/20 border-[#2563EB]/60 text-sky-300'
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Focus className={`w-3.5 h-3.5 shrink-0 ${isFocusing ? 'animate-pulse text-sky-200' : ''}`} />
            <span>{autoFocusEnabled ? 'AF 3s' : 'AF Off'}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(e) => void handleScanImageFile(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={decodingImage}
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-100 inline-flex items-center gap-1.5 transition whitespace-nowrap disabled:opacity-50"
          >
            {decodingImage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageUp className="w-3.5 h-3.5 text-sky-400" />}
            <span>{decodingImage ? 'Reading QR...' : 'Scan from Image'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
