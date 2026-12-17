import type { Segment, Speaker } from '@/shared/api/contracts';

/**
 * Pure TypeScript synthesizer that builds a lightweight 8 kHz 16-bit mono PCM WAV
 * matching the call's exact segment timestamps and speaker cadence.
 *
 * No external audio files or backend streaming are required in mock mode: pressing
 * Play in the UI plays soft, distinct operator vs. client speech-cadence tones so
 * analysts can test seek, speed controls, and transcript synchronisation offline.
 */

export function findSegmentAtTime(segments: Segment[], timeSec: number): Segment | null {
  return segments.find((s) => timeSec >= s.start && timeSec <= s.end) ?? null;
}

export function speakerForBar(segments: Segment[], barIndex: number, totalBars: number, durationSec: number): Speaker | 'silence' {
  const t = ((barIndex + 0.5) / Math.max(1, totalBars)) * Math.max(1, durationSec);
  const seg = findSegmentAtTime(segments, t);
  return seg ? seg.speaker : 'silence';
}

export function buildMockCallWavBuffer(segments: Segment[], durationSec: number, sampleRate = 8000): ArrayBuffer {
  const safeDuration = Math.min(180, Math.max(1, durationSec));
  const numSamples = Math.floor(safeDuration * sampleRate);
  const dataBytes = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataBytes, true);

  // Subtle deterministic comfort noise across the line
  let noiseSeed = 1337;
  for (let i = 0; i < numSamples; i++) {
    noiseSeed = (noiseSeed * 1664525 + 1013904223) >>> 0;
    const noise = ((noiseSeed / 4294967296) * 2 - 1) * 0.008;
    view.setInt16(44 + i * 2, Math.round(noise * 32767), true);
  }

  for (const seg of segments) {
    const startSample = Math.max(0, Math.floor(seg.start * sampleRate));
    const endSample = Math.min(numSamples, Math.floor(seg.end * sampleRate));
    const span = Math.max(1, endSample - startSample);
    // Distinct warm registers: operator slightly higher formant pitch than client
    const baseFreq = seg.speaker === 'operator' ? 215 : 152;
    const wordCount = Math.max(1, seg.words.length);

    for (let i = startSample; i < endSample; i++) {
      const local = (i - startSample) / span;
      const t = i / sampleRate;

      // Word-level syllable cadence envelope so playback sounds rhythmic like speech turns
      const wordPhase = (local * wordCount) % 1;
      const syllableEnv = Math.sin(wordPhase * Math.PI) ** 0.7;
      const turnEdge = Math.min(1, local * 18, (1 - local) * 18);
      const pitchGlide = 1 + 0.07 * Math.sin(2 * Math.PI * 2.4 * t) + 0.03 * Math.cos(2 * Math.PI * 0.9 * t);
      const f0 = baseFreq * pitchGlide;

      // Soft formant-like harmonic blend
      const wave =
        0.55 * Math.sin(2 * Math.PI * f0 * t) +
        0.28 * Math.sin(2 * Math.PI * f0 * 2 * t + 0.4) +
        0.12 * Math.sin(2 * Math.PI * f0 * 3 * t + 0.9);

      const sample = wave * syllableEnv * turnEdge * 0.14;
      const existing = view.getInt16(44 + i * 2, true) / 32767;
      const mixed = Math.max(-0.95, Math.min(0.95, existing + sample));
      view.setInt16(44 + i * 2, Math.round(mixed * 32767), true);
    }
  }

  return buffer;
}

export function createMockCallAudioUrl(segments: Segment[], durationSec: number): string | null {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function' || typeof Blob === 'undefined') {
    return null;
  }
  const wav = buildMockCallWavBuffer(segments, durationSec);
  return URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
}

function writeAscii(view: DataView, offset: number, text: string) {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}
