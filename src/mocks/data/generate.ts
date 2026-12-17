import type { Lang, MeaningErrorFlag, Segment, Sentiment, Speaker, Topic, Word } from '@/shared/api/contracts';
import { OPERATORS, SCENARIOS, TOPIC_QUEUES, type Injection, type Scenario } from './scenarios';

/** Deterministic PRNG so the demo data is the same on every start. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A flag as stored by the mock backend: carries the analytics effect of the error. */
export interface StoredFlag extends MeaningErrorFlag {
  topicAsr?: Topic;
  sentimentAsr?: Sentiment;
  isRealError: boolean;
}

export interface StoredCall {
  id: string;
  startedAt: string;
  durationSec: number;
  operatorName: string;
  channel: 'inbound' | 'outbound';
  referenceTopic: Topic;
  referenceSentiment: Sentiment;
  segments: Segment[];
  flags: StoredFlag[];
  snrDb: number;
  interruptions: number;
  queue: string;
  clientPhone: string;
  waveform: number[];
}

interface ParsedLine {
  speaker: Speaker;
  words: { text: string; lang: Lang; switchPoint: boolean }[];
}

function parseLine(line: string): ParsedLine {
  const speaker: Speaker = line.startsWith('O>') ? 'operator' : 'client';
  const words: ParsedLine['words'] = [];
  line
    .slice(2)
    .split('|')
    .forEach((chunk, chunkIdx) => {
      const lang: Lang = chunk.startsWith('k:') ? 'kk' : 'ru';
      const tokens = chunk.slice(2).trim().split(/\s+/).filter(Boolean);
      tokens.forEach((text, i) => words.push({ text, lang, switchPoint: chunkIdx > 0 && i === 0 }));
    });
  return { speaker, words };
}

function findSpan(words: { text: string }[], phrase: string): number {
  const target = phrase.split(/\s+/);
  for (let i = 0; i + target.length <= words.length; i++) {
    if (target.every((t, j) => words[i + j]?.text === t)) return i;
  }
  return -1;
}

const pad = (n: number, width = 4) => String(n).padStart(width, '0');
const KZ_PREFIXES = ['701', '702', '705', '707', '708', '747', '771', '775', '777'] as const;

function buildWaveform(segments: Segment[], durationSec: number, rnd: () => number, bars = 96): number[] {
  const safeDur = Math.max(1, durationSec);
  return Array.from({ length: bars }, (_, idx) => {
    const t = ((idx + 0.5) / bars) * safeDur;
    const active = segments.find((s) => t >= s.start && t <= s.end);
    if (!active) return round(0.06 + rnd() * 0.1, 2);
    const segProgress = (t - active.start) / Math.max(0.1, active.end - active.start);
    const envelope = Math.sin(segProgress * Math.PI);
    const speakerBoost = active.speaker === 'client' ? 0.12 : 0.04;
    const amp = 0.24 + envelope * 0.46 + speakerBoost + rnd() * 0.22;
    return round(Math.min(1, Math.max(0.12, amp)), 2);
  });
}

export function generateCalls(count = 96, seed = 20261216, now = Date.now()): StoredCall[] {
  const rnd = mulberry32(seed);
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rnd() * arr.length)] as T;
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const calls: StoredCall[] = [];
  for (let n = 0; n < count; n++) {
    const scenario: Scenario = pick(SCENARIOS);
    const dayOffset = Math.floor(rnd() * 14);
    const hour = 9 + rnd() * 9;
    const backoff = rnd(); // always consumed, so the data does not depend on the time of day
    const startedAt = new Date(startOfToday.getTime() - dayOffset * 86_400_000 + hour * 3_600_000);
    if (startedAt.getTime() > now) startedAt.setTime(now - (5 + backoff * 55) * 60_000);
    const id = `C-${pad(10421 + n)}`;

    // choose which realistic ASR errors happen in this call
    const roll = rnd();
    const errorCount = roll < 0.3 ? 0 : roll < 0.72 ? 1 : 2;
    const pool = [...scenario.injections].sort(() => rnd() - 0.5);
    const applied: Injection[] = pool.slice(0, Math.min(errorCount, pool.length));

    const segments: Segment[] = [];
    const flags: StoredFlag[] = [];
    let clock = 1.2;

    scenario.lines.forEach((rawLine, lineIdx) => {
      const parsed = parseLine(rawLine);
      let words = parsed.words.map((w) => ({ ...w, injected: false }));
      const segmentId = `${id}-s${lineIdx}`;

      for (const inj of applied.filter((a) => a.line === lineIdx)) {
        const at = findSpan(words, inj.find);
        if (at < 0) continue;
        const ref = words.slice(at, at + inj.find.split(/\s+/).length);
        const hyp = inj.replace.split(/\s+/).map((text, i) => ({
          text,
          lang: ref[Math.min(i, ref.length - 1)]?.lang ?? 'kk',
          switchPoint: false,
          injected: true,
        }));
        words = [...words.slice(0, at), ...hyp, ...words.slice(at + ref.length)];
        flags.push({
          id: `${segmentId}-f${flags.length}`,
          segmentId,
          wordStart: at,
          wordEnd: at + hyp.length - 1,
          hypothesis: inj.replace,
          suggestion: inj.find,
          impact: inj.impact,
          detectorScore: round(0.72 + rnd() * 0.26),
          explanation: inj.explanation,
          status: 'pending',
          topicAsr: inj.topicAsr,
          sentimentAsr: inj.sentimentAsr,
          isRealError: true,
        });
      }

      const asrWords: Word[] = words.map((w) => {
        const base = w.lang === 'ru' ? 0.9 + rnd() * 0.09 : 0.8 + rnd() * 0.17;
        const penalty = w.switchPoint ? 0.07 + rnd() * 0.08 : 0;
        const confidence = w.injected ? 0.42 + rnd() * 0.3 : base - penalty;
        return { text: w.text, lang: w.lang, confidence: round(Math.max(0.3, confidence)) };
      });

      const dur = asrWords.length * (0.32 + rnd() * 0.12);
      segments.push({ id: segmentId, speaker: parsed.speaker, start: round(clock, 1), end: round(clock + dur, 1), words: asrWords });
      clock += dur + 0.5 + rnd() * 1.2;
    });

    // detector false positive: low-confidence Kazakh word right after a language switch
    if (rnd() < 0.22) {
      const candidates = segments.flatMap((s) =>
        s.words
          .map((w, i) => ({ s, w, i }))
          .filter(({ w, i, s: seg }) => w.lang === 'kk' && w.confidence < 0.88 && !flags.some((f) => f.segmentId === seg.id && i >= f.wordStart && i <= f.wordEnd)),
      );
      if (candidates.length) {
        const c = pick(candidates);
        flags.push({
          id: `${c.s.id}-f${flags.length}`,
          segmentId: c.s.id,
          wordStart: c.i,
          wordEnd: c.i,
          hypothesis: c.w.text,
          suggestion: c.w.text,
          impact: 'intent',
          detectorScore: round(0.45 + rnd() * 0.17),
          explanation: 'Low confidence on a Kazakh word at a code-switch point. The detector is not sure the meaning changed.',
          status: 'pending',
          isRealError: false,
        });
      }
    }

    // older calls are partly reviewed already
    for (const f of flags) {
      const reviewRoll = rnd();
      if (dayOffset > 3 && reviewRoll < 0.75) {
        f.status = f.isRealError ? (rnd() < 0.9 ? 'confirmed' : 'rejected') : 'rejected';
        f.reviewedBy = pick(['Madina T.', 'Aruzhan M.', 'Ilyas Zh.']);
        f.reviewedAt = new Date(startedAt.getTime() + 86_400_000 * (1 + rnd())).toISOString();
        if (f.status === 'confirmed') f.correction = f.suggestion;
      }
    }

    const durationSec = Math.max(14, Math.round(clock + 1.4 + rnd() * 2.2));
    const hasNoise = flags.some((f) => f.isRealError);
    const snrDb = round(hasNoise ? 13.5 + rnd() * 9.5 : 19 + rnd() * 9.5, 1);
    const interruptions = scenario.sentiment === 'negative' ? Math.floor(rnd() * 4) : Math.floor(rnd() * 2);
    const prefix = pick(KZ_PREFIXES);
    const lastTwoA = String(10 + Math.floor(rnd() * 90));
    const lastTwoB = String(10 + Math.floor(rnd() * 90));
    const clientPhone = `+7 (${prefix}) ***-${lastTwoA}-${lastTwoB}`;

    calls.push({
      id,
      startedAt: startedAt.toISOString(),
      durationSec,
      operatorName: pick(OPERATORS),
      channel: scenario.channel,
      referenceTopic: scenario.topic,
      referenceSentiment: scenario.sentiment,
      segments,
      flags,
      snrDb,
      interruptions,
      queue: TOPIC_QUEUES[scenario.topic],
      clientPhone,
      waveform: buildWaveform(segments, durationSec, rnd),
    });
  }
  return calls.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

function round(v: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}
