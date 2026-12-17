import { describe, expect, it } from 'vitest';
import type { Segment } from '@/shared/api/contracts';
import { buildMockCallWavBuffer, findSegmentAtTime, speakerForBar } from '@/features/calls/lib/audioSynth';

const segments: Segment[] = [
  {
    id: 's0',
    speaker: 'client',
    start: 1.0,
    end: 3.5,
    words: [
      { text: 'Сәлеметсіз', lang: 'kk', confidence: 0.92 },
      { text: 'бе', lang: 'kk', confidence: 0.89 },
    ],
  },
  {
    id: 's1',
    speaker: 'operator',
    start: 4.5,
    end: 7.0,
    words: [
      { text: 'Здравствуйте', lang: 'ru', confidence: 0.96 },
    ],
  },
];

describe('audioSynth', () => {
  it('builds a valid RIFF/WAVE 16-bit PCM buffer matching the call duration', () => {
    const buf = buildMockCallWavBuffer(segments, 8, 8000);
    const view = new DataView(buf);
    const riff = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
    const wave = String.fromCharCode(view.getUint8(8), view.getUint8(9), view.getUint8(10), view.getUint8(11));
    expect(riff).toBe('RIFF');
    expect(wave).toBe('WAVE');
    expect(buf.byteLength).toBe(44 + 8 * 8000 * 2);
  });

  it('finds the active segment and speaker for timeline bars', () => {
    expect(findSegmentAtTime(segments, 2.0)?.id).toBe('s0');
    expect(findSegmentAtTime(segments, 4.0)).toBeNull();
    expect(speakerForBar(segments, 20, 80, 8)).toBe('client');
    expect(speakerForBar(segments, 55, 80, 8)).toBe('operator');
    expect(speakerForBar(segments, 0, 80, 8)).toBe('silence');
  });
});
