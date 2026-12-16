import { describe, expect, it } from 'vitest';
import type { MeaningErrorFlag, Segment } from '@/shared/api/contracts';
import { languageStats, markSegmentWords, nextPendingFlagId, orderFlags } from '@/features/calls/lib/transcript';

const seg = (id: string, words: [string, 'kk' | 'ru', number][]): Segment => ({
  id,
  speaker: 'client',
  start: 0,
  end: 1,
  words: words.map(([text, lang, confidence]) => ({ text, lang, confidence })),
});

const flag = (id: string, segmentId: string, wordStart: number, status: MeaningErrorFlag['status'] = 'pending'): MeaningErrorFlag => ({
  id,
  segmentId,
  wordStart,
  wordEnd: wordStart,
  hypothesis: 'x',
  suggestion: 'y',
  impact: 'negation',
  detectorScore: 0.9,
  explanation: '',
  status,
});

const s1 = seg('s1', [['Жоқ,', 'kk', 0.95], ['маған', 'kk', 0.7], ['кредит', 'kk', 0.9], ['керек', 'kk', 0.5]]);
const s2 = seg('s2', [['я', 'ru', 0.99], ['согласен', 'ru', 0.6]]);

describe('markSegmentWords', () => {
  it('marks flagged words with their review status and low-confidence words separately', () => {
    const marks = markSegmentWords(s1, [flag('f1', 's1', 3)], { threshold: 0.75, showLowConfidence: true });
    expect(marks.map((m) => m.mark)).toEqual(['none', 'low-confidence', 'none', 'flag-pending']);
    expect(marks[3]).toMatchObject({ flagId: 'f1', isFlagEnd: true });
  });

  it('does not mark low-confidence words when the setting is off', () => {
    const marks = markSegmentWords(s1, [], { threshold: 0.75, showLowConfidence: false });
    expect(marks.every((m) => m.mark === 'none')).toBe(true);
  });

  it('ignores flags that belong to other segments', () => {
    const marks = markSegmentWords(s1, [flag('f2', 's2', 1)], { threshold: 0.1, showLowConfidence: true });
    expect(marks.some((m) => m.flagId)).toBe(false);
  });
});

describe('flag navigation', () => {
  const flags = [flag('b', 's2', 1), flag('a2', 's1', 3), flag('a1', 's1', 1, 'confirmed')];
  const ordered = orderFlags(flags, [s1, s2]);

  it('orders flags by reading position', () => {
    expect(ordered.map((f) => f.id)).toEqual(['a1', 'a2', 'b']);
  });

  it('finds the next pending flag and wraps around', () => {
    expect(nextPendingFlagId(ordered, null)).toBe('a2');
    expect(nextPendingFlagId(ordered, 'a2')).toBe('b');
    expect(nextPendingFlagId(ordered, 'b')).toBe('a2');
  });

  it('returns null when nothing is pending', () => {
    const done = ordered.map((f) => ({ ...f, status: 'rejected' as const }));
    expect(nextPendingFlagId(done, 'a1')).toBeNull();
  });
});

describe('languageStats', () => {
  it('counts language shares and code switches', () => {
    const mixed = seg('m', [['маған', 'kk', 1], ['кредит', 'ru', 1], ['керек', 'kk', 1], ['емес', 'kk', 1]]);
    const stats = languageStats([mixed]);
    expect(stats.kkShare).toBe(0.75);
    expect(stats.switches).toBe(2);
  });
});
