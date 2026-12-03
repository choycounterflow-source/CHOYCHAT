// Promo Music Synthesizer & AI Voiceover Utility
// Generates upbeat multi-instrument background beats via Web Audio API
// and fetches cached server-side Gemini TTS voiceover WAVs for ad scripts & video export.

export type PromoMusicStyle =
  | 'jingle_pop'
  | 'rap_anthem'
  | 'upbeat_pop'
  | 'warm_cafe'
  | 'hype_beat'
  | 'none';
export type PromoVoiceId = 'Kore' | 'Puck' | 'Zephyr' | 'Fenrir';

export const PROMO_MUSIC_OPTIONS: Array<{
  id: PromoMusicStyle;
  label: string;
  bpmLabel: string;
}> = [
  { id: 'jingle_pop', label: 'Choy Chat Song Jingle', bpmLabel: '120 BPM' },
  { id: 'rap_anthem', label: 'Choy Chat Rap Anthem', bpmLabel: '104 BPM' },
  { id: 'upbeat_pop', label: 'Upbeat Promo Pop', bpmLabel: '116 BPM' },
  { id: 'warm_cafe', label: 'Warm Cafe Chill', bpmLabel: '98 BPM' },
  { id: 'hype_beat', label: 'TikTok Hype Beat', bpmLabel: '124 BPM' },
  { id: 'none', label: 'No Background Music', bpmLabel: 'Voice Only' },
];

export const PROMO_VOICE_OPTIONS: Array<{
  id: PromoVoiceId;
  label: string;
  role: string;
}> = [
  { id: 'Kore', label: 'Kore', role: 'Warm & Persuasive' },
  { id: 'Puck', label: 'Puck', role: 'Upbeat Male Host' },
  { id: 'Zephyr', label: 'Zephyr', role: 'Bright Presenter' },
  { id: 'Fenrir', label: 'Fenrir', role: 'Bold Announcer' },
];

const clientVoiceCache = new Map<string, ArrayBuffer>();

export function prepareSpeakablePromoText(rawScript: string): string {
  return rawScript
    .replace(/\[[^\]]+\]/g, ' ')
    .replace(/https?:\/\/\S+/gi, 'the link below')
    .replace(/[·•|]/g, ', ')
    .replace(/^[-\s]+/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 950);
}

export async function fetchPromoVoiceoverWav(params: {
  text: string;
  voiceName: PromoVoiceId;
  style?: string;
  authToken?: string | null;
}): Promise<{ wavBuffer: ArrayBuffer | null; error?: string }> {
  const cleanText = prepareSpeakablePromoText(params.text);
  if (!cleanText) {
    return { wavBuffer: null, error: 'Script text is empty.' };
  }
  const style = params.style || 'Upbeat, friendly, persuasive commercial narrator';
  const cacheKey = `${params.voiceName}|${style}|${cleanText}`;
  const cached = clientVoiceCache.get(cacheKey);
  if (cached) {
    return { wavBuffer: cached.slice(0) };
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (params.authToken) {
        headers.Authorization = `Bearer ${params.authToken}`;
      }

      const res = await fetch('/api/tts/promo-voice', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          text: cleanText,
          voiceName: params.voiceName,
          style,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('audio')) {
        let msg = 'AI Voiceover is unavailable right now.';
        try {
          const errJson = (await res.json()) as { error?: string };
          if (errJson?.error) msg = errJson.error;
        } catch {
          // ignore JSON parse error
        }
        if (attempt === 0 && res.status >= 500) {
          await new Promise((r) => setTimeout(r, 500));
          continue;
        }
        return { wavBuffer: null, error: msg };
      }

      const wavBuffer = await res.arrayBuffer();
      if (wavBuffer.byteLength < 200) {
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 400));
          continue;
        }
        return { wavBuffer: null, error: 'Empty audio returned.' };
      }

      if (clientVoiceCache.size >= 24) {
        const oldestKey = clientVoiceCache.keys().next().value;
        if (oldestKey) clientVoiceCache.delete(oldestKey);
      }
      clientVoiceCache.set(cacheKey, wavBuffer.slice(0));
      return { wavBuffer };
    } catch (err: unknown) {
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 450));
        continue;
      }
      return {
        wavBuffer: null,
        error: err instanceof Error ? err.message : 'Network error loading voiceover.',
      };
    }
  }
  return { wavBuffer: null, error: 'AI Voiceover is unavailable right now.' };
}

/**
 * Fetches multiple promo voiceover WAV segments sequentially or in small batches
 * so long combined scripts (e.g. all 6 promo scripts combined) are never truncated.
 */
export async function fetchMultiPartPromoVoiceoverWavs(params: {
  segments: string[];
  voiceName: PromoVoiceId;
  style?: string;
  authToken?: string | null;
}): Promise<{ wavBuffers: ArrayBuffer[]; error?: string }> {
  const cleanSegments = params.segments.map((s) => prepareSpeakablePromoText(s)).filter(Boolean);
  if (cleanSegments.length === 0) {
    return { wavBuffers: [], error: 'Script text is empty.' };
  }

  const results = await Promise.all(
    cleanSegments.map((seg) =>
      fetchPromoVoiceoverWav({
        text: seg,
        voiceName: params.voiceName,
        style: params.style,
        authToken: params.authToken,
      })
    )
  );

  const wavBuffers: ArrayBuffer[] = [];
  let firstError: string | undefined;
  for (const r of results) {
    if (r.wavBuffer) {
      wavBuffers.push(r.wavBuffer);
    } else if (!firstError && r.error) {
      firstError = r.error;
    }
  }
  return { wavBuffers, error: firstError };
}

let browserSpeechRunId = 0;

export function speakBrowserAdFallback(text: string, onEnd?: () => void): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }
  try {
    browserSpeechRunId += 1;
    const runId = browserSpeechRunId;
    window.speechSynthesis.cancel();
    const cleaned = prepareSpeakablePromoText(text);
    // Split into clean sentences so Chrome/Android never hits the 14-second utterance cutoff bug
    const rawSentences = cleaned
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const chunks = rawSentences.length > 0 ? rawSentences : [cleaned];

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => /en/i.test(v.lang) && /natural|google|samantha|aria|zira/i.test(v.name)) ||
      voices.find((v) => /en/i.test(v.lang));

    let idx = 0;
    const speakNext = () => {
      if (runId !== browserSpeechRunId) return;
      if (idx >= chunks.length) {
        onEnd?.();
        return;
      }
      const utterance = new SpeechSynthesisUtterance(chunks[idx]);
      idx += 1;
      utterance.lang = 'en-US';
      utterance.rate = 1.02;
      utterance.pitch = 1.02;
      if (preferred) utterance.voice = preferred;
      utterance.onend = () => speakNext();
      utterance.onerror = () => speakNext();
      window.speechSynthesis.speak(utterance);
    };
    speakNext();
  } catch {
    onEnd?.();
  }
}

export function stopBrowserSpeech(): void {
  browserSpeechRunId += 1;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

// Create a small white noise buffer once per AudioContext for crisp hats & shakers
function createNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * 0.12);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function triggerKick(
  ctx: BaseAudioContext,
  dest: AudioNode,
  time: number,
  gainAmount: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(145, time);
  osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(gainAmount, time + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
  osc.connect(gain);
  gain.connect(dest);
  osc.start(time);
  osc.stop(time + 0.24);
}

function triggerHatOrSnare(
  ctx: BaseAudioContext,
  dest: AudioNode,
  noiseBuffer: AudioBuffer,
  time: number,
  isSnare: boolean,
  gainAmount: number
) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;

  const filter = ctx.createBiquadFilter();
  filter.type = isSnare ? 'bandpass' : 'highpass';
  filter.frequency.setValueAtTime(isSnare ? 1900 : 6200, time);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainAmount, time);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + (isSnare ? 0.11 : 0.045));

  src.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  src.start(time);
  src.stop(time + (isSnare ? 0.12 : 0.05));
}

function triggerPluckOrPad(
  ctx: BaseAudioContext,
  dest: AudioNode,
  freq: number,
  time: number,
  duration: number,
  type: OscillatorType,
  gainAmount: number
) {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, time);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2400, time);
  filter.frequency.exponentialRampToValueAtTime(650, time + duration);

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(gainAmount, time + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  osc.start(time);
  osc.stop(time + duration + 0.03);
}

/**
 * Schedules a real multi-instrument promotional background music bed from
 * `startTime` for `durationSec` onto `destination` inside any AudioContext.
 * Returns the master music GainNode so callers can stop/duck smoothly.
 */
export function schedulePromoMusicTrack(
  ctx: BaseAudioContext,
  destination: AudioNode,
  startTime: number,
  durationSec: number,
  style: PromoMusicStyle,
  volume = 0.28
): GainNode | null {
  if (style === 'none' || durationSec <= 0.1) return null;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, startTime);
  master.gain.exponentialRampToValueAtTime(Math.max(0.02, volume), startTime + 0.18);
  master.gain.setValueAtTime(Math.max(0.02, volume), Math.max(startTime + 0.2, startTime + durationSec - 0.35));
  master.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);
  master.connect(destination);

  const noiseBuffer = createNoiseBuffer(ctx);

  const bpm =
    style === 'jingle_pop'
      ? 120
      : style === 'rap_anthem'
      ? 104
      : style === 'warm_cafe'
      ? 98
      : style === 'hype_beat'
      ? 124
      : 116;
  const stepSec = 60 / bpm / 2; // eighth-note grid

  // 4-bar chord progressions (freqs in Hz)
  const chordsUpbeat = [
    [261.63, 329.63, 392.0], // C
    [196.0, 246.94, 293.66], // G
    [220.0, 261.63, 329.63], // Am
    [174.61, 220.0, 261.63], // F
  ];
  const bassUpbeat = [130.81, 98.0, 110.0, 87.31];

  const chordsCafe = [
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [164.81, 196.0, 246.94, 293.66], // Em7
    [146.83, 174.61, 220.0, 261.63], // Dm7
    [130.81, 164.81, 196.0, 246.94], // Cmaj7
  ];
  const bassCafe = [87.31, 82.41, 73.42, 65.41];

  const chordsHype = [
    [220.0, 261.63, 329.63], // Am
    [174.61, 220.0, 261.63], // F
    [261.63, 329.63, 392.0], // C
    [196.0, 246.94, 293.66], // G
  ];
  const bassHype = [110.0, 87.31, 130.81, 98.0];

  // Catchy bright pop jingle melody notes (C5-E5-G5-A5-G5-E5 hook!)
  const jingleHook = [523.25, 659.25, 783.99, 783.99, 880.0, 783.99, 659.25, 587.33];
  const rapHook = [440.0, 0, 523.25, 587.33, 659.25, 0, 523.25, 440.0];

  const chords =
    style === 'warm_cafe'
      ? chordsCafe
      : style === 'hype_beat' || style === 'rap_anthem'
      ? chordsHype
      : chordsUpbeat;
  const bass =
    style === 'warm_cafe'
      ? bassCafe
      : style === 'hype_beat' || style === 'rap_anthem'
      ? bassHype
      : bassUpbeat;

  const totalSteps = Math.floor(durationSec / stepSec);

  for (let step = 0; step < totalSteps; step++) {
    const t = startTime + step * stepSec;
    const barIdx = Math.floor(step / 8) % chords.length;
    const stepInBar = step % 8;
    const chord = chords[barIdx];
    const bassFreq = bass[barIdx];

    if (style === 'jingle_pop') {
      // Bouncy commercial song jingle: 4-on-floor kick, hand-clap snare, bubbly bass, and singable synth hook
      if (stepInBar % 2 === 0) {
        triggerKick(ctx, master, t, 0.52);
      }
      if (stepInBar === 2 || stepInBar === 6) {
        triggerHatOrSnare(ctx, master, noiseBuffer, t, true, 0.24);
      } else {
        triggerHatOrSnare(ctx, master, noiseBuffer, t, false, 0.09);
      }
      if (stepInBar === 0 || stepInBar === 2 || stepInBar === 4 || stepInBar === 6) {
        triggerPluckOrPad(ctx, master, bassFreq, t, stepSec * 1.4, 'triangle', 0.34);
      }
      if (stepInBar === 0 || stepInBar === 4) {
        chord.forEach((f) => triggerPluckOrPad(ctx, master, f, t, stepSec * 3.4, 'sine', 0.14));
      }
      const melodyFreq = jingleHook[stepInBar] * (barIdx === 3 ? 0.8909 : 1);
      triggerPluckOrPad(ctx, master, melodyFreq, t, stepSec * 0.9, 'triangle', 0.14);
    } else if (style === 'rap_anthem') {
      // Rhythmic anthem beat: deep sub kick, crisp boom-bap clap, rolling hats & brassy hook
      if (stepInBar === 0 || stepInBar === 3 || stepInBar === 5) {
        triggerKick(ctx, master, t, 0.68);
      }
      if (stepInBar === 2 || stepInBar === 6) {
        triggerHatOrSnare(ctx, master, noiseBuffer, t, true, 0.3);
      } else {
        triggerHatOrSnare(ctx, master, noiseBuffer, t, false, stepInBar % 2 === 1 ? 0.12 : 0.07);
      }
      if (stepInBar === 0 || stepInBar === 3) {
        triggerPluckOrPad(ctx, master, bassFreq * 0.75, t, stepSec * 2.5, 'sine', 0.42);
      }
      if (stepInBar === 0 || stepInBar === 4) {
        chord.forEach((f) => triggerPluckOrPad(ctx, master, f, t, stepSec * 2.2, 'triangle', 0.11));
      }
      const hookFreq = rapHook[stepInBar];
      if (hookFreq > 0) {
        triggerPluckOrPad(ctx, master, hookFreq, t, stepSec * 0.95, 'sawtooth', 0.065);
      }
    } else if (style === 'upbeat_pop') {
      if (stepInBar === 0 || stepInBar === 4 || stepInBar === 6) {
        triggerKick(ctx, master, t, 0.55);
      }
      if (stepInBar === 2 || stepInBar === 6) {
        triggerHatOrSnare(ctx, master, noiseBuffer, t, true, 0.22);
      } else if (step % 2 === 1) {
        triggerHatOrSnare(ctx, master, noiseBuffer, t, false, 0.1);
      }
      if (stepInBar === 0 || stepInBar === 3 || stepInBar === 6) {
        triggerPluckOrPad(ctx, master, bassFreq, t, stepSec * 2.2, 'triangle', 0.34);
      }
      if (stepInBar === 0) {
        chord.forEach((f) => triggerPluckOrPad(ctx, master, f, t, stepSec * 4.5, 'sine', 0.14));
      }
      const arpNote = chord[step % chord.length] * 2;
      if (stepInBar % 2 === 0 || stepInBar === 5) {
        triggerPluckOrPad(ctx, master, arpNote, t, stepSec * 0.85, 'triangle', 0.12);
      }
    } else if (style === 'warm_cafe') {
      if (stepInBar === 0 || stepInBar === 5) {
        triggerKick(ctx, master, t, 0.42);
      }
      if (stepInBar === 2 || stepInBar === 6) {
        triggerHatOrSnare(ctx, master, noiseBuffer, t, false, 0.08);
      }
      if (stepInBar === 0) {
        triggerPluckOrPad(ctx, master, bassFreq, t, stepSec * 6.5, 'sine', 0.28);
        chord.forEach((f) => triggerPluckOrPad(ctx, master, f, t, stepSec * 7.2, 'sine', 0.13));
      }
      if (stepInBar === 3 || stepInBar === 6) {
        const chime = chord[(barIdx + stepInBar) % chord.length] * 2;
        triggerPluckOrPad(ctx, master, chime, t, stepSec * 1.4, 'sine', 0.09);
      }
    } else {
      // hype_beat
      if (stepInBar === 0 || stepInBar === 3 || stepInBar === 4) {
        triggerKick(ctx, master, t, 0.65);
      }
      if (stepInBar === 2 || stepInBar === 6) {
        triggerHatOrSnare(ctx, master, noiseBuffer, t, true, 0.28);
      } else {
        triggerHatOrSnare(ctx, master, noiseBuffer, t, false, 0.12);
      }
      if (stepInBar === 0 || stepInBar === 3 || stepInBar === 6) {
        triggerPluckOrPad(ctx, master, bassFreq, t, stepSec * 2.0, 'sawtooth', 0.2);
      }
      if (stepInBar === 0 || stepInBar === 4) {
        chord.forEach((f) => triggerPluckOrPad(ctx, master, f, t, stepSec * 2.1, 'triangle', 0.12));
      }
      const lead = chord[step % chord.length] * (stepInBar === 7 ? 4 : 2);
      triggerPluckOrPad(ctx, master, lead, t, stepSec * 0.7, 'square', 0.055);
    }
  }

  return master;
}

function encodeAudioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = length * blockAlign;
  const arrayBuf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuf);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i] || 0));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuf], { type: 'audio/wav' });
}

/**
 * Mixes a voiceover WAV ArrayBuffer with the selected synthesized background music
 * using OfflineAudioContext into a downloadable stereo WAV Blob.
 */
export async function mixVoiceoverAndMusicToWavBlob(
  voiceWavBuffer: ArrayBuffer,
  musicStyle: PromoMusicStyle
): Promise<Blob> {
  if (musicStyle === 'none' || typeof OfflineAudioContext === 'undefined') {
    return new Blob([voiceWavBuffer], { type: 'audio/wav' });
  }

  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const tempCtx = new AudioCtor();
  let decodedVoice: AudioBuffer;
  try {
    decodedVoice = await tempCtx.decodeAudioData(voiceWavBuffer.slice(0));
  } finally {
    void tempCtx.close().catch(() => {});
  }

  const sampleRate = 44100;
  const totalSec = Math.max(2, decodedVoice.duration + 0.9);
  const offline = new OfflineAudioContext(2, Math.ceil(totalSec * sampleRate), sampleRate);

  schedulePromoMusicTrack(offline, offline.destination, 0, totalSec, musicStyle, 0.16);

  const voiceGain = offline.createGain();
  voiceGain.gain.setValueAtTime(1.15, 0.1);
  voiceGain.connect(offline.destination);

  const voiceSource = offline.createBufferSource();
  voiceSource.buffer = decodedVoice;
  voiceSource.connect(voiceGain);
  voiceSource.start(0.1);

  const rendered = await offline.startRendering();
  return encodeAudioBufferToWavBlob(rendered);
}

/**
 * Mixes one or more sequential voiceover WAV buffers with background music
 * using OfflineAudioContext into a single continuous downloadable stereo WAV Blob.
 */
export async function mixMultiVoiceoverAndMusicToWavBlob(
  voiceWavBuffers: ArrayBuffer[],
  musicStyle: PromoMusicStyle
): Promise<Blob> {
  if (voiceWavBuffers.length === 1 && (musicStyle === 'none' || typeof OfflineAudioContext === 'undefined')) {
    return new Blob([voiceWavBuffers[0]], { type: 'audio/wav' });
  }

  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const tempCtx = new AudioCtor();
  const decodedSegments: AudioBuffer[] = [];
  try {
    for (const raw of voiceWavBuffers) {
      decodedSegments.push(await tempCtx.decodeAudioData(raw.slice(0)));
    }
  } finally {
    void tempCtx.close().catch(() => {});
  }

  const gapSec = 0.35;
  const totalVoiceSec = decodedSegments.reduce(
    (acc, buf, idx) => acc + buf.duration + (idx < decodedSegments.length - 1 ? gapSec : 0),
    0
  );
  const sampleRate = 44100;
  const totalSec = Math.max(2, totalVoiceSec + 0.95);
  const offline = new OfflineAudioContext(2, Math.ceil(totalSec * sampleRate), sampleRate);

  if (musicStyle !== 'none') {
    schedulePromoMusicTrack(offline, offline.destination, 0, totalSec, musicStyle, 0.14);
  }

  let cursor = 0.12;
  for (const seg of decodedSegments) {
    let peak = 0;
    for (let ch = 0; ch < seg.numberOfChannels; ch++) {
      const data = seg.getChannelData(ch);
      for (let i = 0; i < data.length; i += 4) {
        const abs = Math.abs(data[i]);
        if (abs > peak) peak = abs;
      }
    }
    const gainAmt = peak > 0.0005 ? Math.min(2.4, Math.max(1.0, 0.88 / peak)) : 1.15;
    const voiceGain = offline.createGain();
    voiceGain.gain.setValueAtTime(gainAmt, cursor);
    voiceGain.connect(offline.destination);

    const voiceSource = offline.createBufferSource();
    voiceSource.buffer = seg;
    voiceSource.connect(voiceGain);
    voiceSource.start(cursor);
    cursor += seg.duration + gapSec;
  }

  const rendered = await offline.startRendering();
  return encodeAudioBufferToWavBlob(rendered);
}

function findActiveAudioBounds(buffer: AudioBuffer, threshold = 0.008): { startSec: number; durationSec: number } {
  const sr = buffer.sampleRate;
  const len = buffer.length;
  const ch0 = buffer.getChannelData(0);
  let first = 0;
  let last = len - 1;
  while (first < len && Math.abs(ch0[first]) < threshold) first += 1;
  while (last > first && Math.abs(ch0[last]) < threshold) last -= 1;
  // Keep a small 40ms breath margin at start/end so words are never clipped
  const padSamples = Math.floor(sr * 0.04);
  const startSample = Math.max(0, first - padSamples);
  const endSample = Math.min(len, last + padSamples);
  const activeSamples = Math.max(Math.floor(sr * 0.1), endSample - startSample);
  return {
    startSec: startSample / sr,
    durationSec: activeSamples / sr,
  };
}

/**
 * Renders a pre-mixed stereo AudioBuffer containing one or more normalized AI Voiceover
 * segments concatenated seamlessly (with dead-air trimming, soft micro-fades, and studio
 * dynamics compression) plus ducked background music at the export sampleRate.
 */
export async function renderCommercialSoundtrackBuffer(params: {
  voiceBuffers: AudioBuffer[];
  musicStyle: PromoMusicStyle;
  targetDurationSec: number;
  targetSampleRate: number;
  gapSec?: number;
}): Promise<{
  mixedBuffer: AudioBuffer;
  voiceDetectedInMix: boolean;
  segmentTimingsMs: Array<{ startMs: number; endMs: number }>;
}> {
  const sampleRate = Math.max(24000, Math.min(48000, params.targetSampleRate || 48000));
  const gapSec = params.gapSec ?? 0.22;
  const validBuffers = params.voiceBuffers.filter((b) => b && b.length > 0);
  const trimmedMeta = validBuffers.map((b) => ({
    buf: b,
    ...findActiveAudioBounds(b),
  }));

  const voiceSpanSec = trimmedMeta.reduce(
    (acc, item, idx) => acc + item.durationSec + (idx < trimmedMeta.length - 1 ? gapSec : 0),
    0
  );
  const totalSec = Math.max(2, params.targetDurationSec, voiceSpanSec + 0.9);
  const frameCount = Math.ceil(totalSec * sampleRate);
  const offline = new OfflineAudioContext(2, frameCount, sampleRate);

  // Studio master limiter/compressor prevents clipping & keeps voice consistently smooth
  const compressor = offline.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-14, 0);
  compressor.knee.setValueAtTime(18, 0);
  compressor.ratio.setValueAtTime(3.2, 0);
  compressor.attack.setValueAtTime(0.004, 0);
  compressor.release.setValueAtTime(0.18, 0);
  compressor.connect(offline.destination);

  if (params.musicStyle !== 'none') {
    schedulePromoMusicTrack(
      offline,
      compressor,
      0,
      totalSec,
      params.musicStyle,
      trimmedMeta.length > 0 ? 0.105 : 0.26
    );
  }

  let hasVoice = false;
  let cursorSec = 0.15;
  const segmentTimingsMs: Array<{ startMs: number; endMs: number }> = [];

  for (const item of trimmedMeta) {
    const seg = item.buf;
    let peak = 0;
    for (let ch = 0; ch < seg.numberOfChannels; ch++) {
      const data = seg.getChannelData(ch);
      for (let i = 0; i < data.length; i += 4) {
        const abs = Math.abs(data[i]);
        if (abs > peak) peak = abs;
      }
    }

    const startMs = Math.round(cursorSec * 1000);
    const endMs = Math.round((cursorSec + item.durationSec) * 1000);
    segmentTimingsMs.push({ startMs, endMs });

    if (peak > 0.0005) {
      hasVoice = true;
      const voiceGainAmt = Math.min(2.2, Math.max(1.0, 0.88 / peak));
      const voiceGain = offline.createGain();
      const fadeSec = Math.min(0.02, item.durationSec * 0.1);
      voiceGain.gain.setValueAtTime(0.001, cursorSec);
      voiceGain.gain.linearRampToValueAtTime(voiceGainAmt, cursorSec + fadeSec);
      voiceGain.gain.setValueAtTime(voiceGainAmt, Math.max(cursorSec + fadeSec, cursorSec + item.durationSec - fadeSec));
      voiceGain.gain.linearRampToValueAtTime(0.001, cursorSec + item.durationSec);
      voiceGain.connect(compressor);

      const voiceSrc = offline.createBufferSource();
      voiceSrc.buffer = seg;
      voiceSrc.connect(voiceGain);
      voiceSrc.start(cursorSec, item.startSec, item.durationSec);
    }

    cursorSec += item.durationSec + gapSec;
  }

  const mixedBuffer = await offline.startRendering();
  return { mixedBuffer, voiceDetectedInMix: hasVoice, segmentTimingsMs };
}

