import type { MeaningErrorFlag, RiskLevel, Segment } from '@/shared/api/contracts';
import type { BadgeTone } from '@/shared/ui';

/** Pure business logic of the transcript view: easy to unit-test, no React. */

export type WordMark = 'flag-pending' | 'flag-confirmed' | 'flag-rejected' | 'low-confidence' | 'none';

export interface MarkedWord {
  index: number;
  text: string;
  lang: 'kk' | 'ru';
  confidence: number;
  mark: WordMark;
  flagId?: string;
  /** last word of a flagged span: the place to show the correction */
  isFlagEnd: boolean;
}

export function markSegmentWords(
  segment: Segment,
  flags: MeaningErrorFlag[],
  opts: { threshold: number; showLowConfidence: boolean },
): MarkedWord[] {
  const segmentFlags = flags.filter((f) => f.segmentId === segment.id);
  return segment.words.map((w, index) => {
    const flag = segmentFlags.find((f) => index >= f.wordStart && index <= f.wordEnd);
    let mark: WordMark = 'none';
    if (flag) mark = `flag-${flag.status}` as WordMark;
    else if (opts.showLowConfidence && w.confidence < opts.threshold) mark = 'low-confidence';
    return { index, ...w, mark, flagId: flag?.id, isFlagEnd: Boolean(flag && flag.wordEnd === index) };
  });
}

/** Flags in reading order (by segment position, then by word position). */
export function orderFlags(flags: MeaningErrorFlag[], segments: Segment[]): MeaningErrorFlag[] {
  const pos = new Map(segments.map((s, i) => [s.id, i]));
  return [...flags].sort((a, b) => (pos.get(a.segmentId) ?? 0) - (pos.get(b.segmentId) ?? 0) || a.wordStart - b.wordStart);
}

/** Next pending flag after `currentId`, wrapping around; null if nothing is pending. */
export function nextPendingFlagId(ordered: MeaningErrorFlag[], currentId: string | null): string | null {
  const pending = ordered.filter((f) => f.status === 'pending' && f.id !== currentId);
  if (pending.length === 0) return null;
  const currentIdx = ordered.findIndex((f) => f.id === currentId);
  const after = pending.find((f) => ordered.indexOf(f) > currentIdx);
  return (after ?? pending[0])!.id;
}

export function languageStats(segments: Segment[]) {
  let kk = 0;
  let ru = 0;
  let switches = 0;
  for (const s of segments) {
    s.words.forEach((w, i) => {
      if (w.lang === 'kk') kk++;
      else ru++;
      if (i > 0 && s.words[i - 1]!.lang !== w.lang) switches++;
    });
  }
  const total = Math.max(1, kk + ru);
  return { kkShare: kk / total, ruShare: ru / total, switches, words: kk + ru };
}

export const RISK_TONE: Record<RiskLevel, BadgeTone> = { low: 'success', medium: 'warning', high: 'danger' };
