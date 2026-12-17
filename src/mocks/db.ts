import type {
  AppNotification,
  CallDetail,
  CallMetrics,
  CallSummary,
  CallsQuery,
  DashboardStats,
  ErrorImpact,
  Paginated,
  ReviewFlagRequest,
  RiskLevel,
  Sentiment,
  Topic,
  User,
} from '@/shared/api/contracts';
import { generateCalls, type StoredCall } from './data/generate';

/**
 * In-memory "backend" used by the MSW handlers. It owns the data and the business
 * rules a real server would own (risk scoring, aggregation), so the frontend only
 * talks to it over HTTP.
 */

const USERS: (User & { password: string })[] = [
  { id: 'u1', name: 'Aliya Nurlanovna', email: 'analyst@example.com', password: 'demo', role: 'analyst', team: 'Speech Analytics', initials: 'AN' },
  { id: 'u2', name: 'Bauyrzhan Omarov', email: 'supervisor@example.com', password: 'demo', role: 'supervisor', team: 'Contact Centre QA', initials: 'BO' },
];

interface DbState {
  calls: StoredCall[];
  notifications: AppNotification[];
  lastGeneratedAt: number;
}

let state: DbState = createInitialState();

function createInitialState(now = Date.now()): DbState {
  const calls = generateCalls(96, 20261216, now);
  const highRisk = calls.filter((c) => riskOf(c) === 'high').length;
  return {
    calls,
    lastGeneratedAt: now,
    notifications: [
      {
        id: 'n-3',
        kind: 'high_risk',
        title: 'High-risk calls need review',
        message: `${highRisk} calls contain likely meaning-changing recognition errors.`,
        createdAt: new Date(now - 25 * 60_000).toISOString(),
        read: false,
        link: '/calls?risk=high',
      },
      {
        id: 'n-2',
        kind: 'system',
        title: 'ASR model updated',
        message: 'Recogniser v2.3 with improved kk-ru code-switching is now processing new calls.',
        createdAt: new Date(now - 5 * 3_600_000).toISOString(),
        read: false,
      },
      {
        id: 'n-1',
        kind: 'review_done',
        title: 'Weekly QA sample closed',
        message: 'All flags in last week’s QA sample were reviewed.',
        createdAt: new Date(now - 2 * 86_400_000).toISOString(),
        read: true,
      },
    ],
  };
}

export function resetDb(now?: number): void {
  state = createInitialState(now);
}

/* ---------- auth ---------- */
const tokenFor = (u: User) => `mock-token.${u.id}`;

export function login(email: string, password: string) {
  const user = USERS.find((u) => u.email.toLowerCase() === email.toLowerCase().trim() && u.password === password);
  if (!user) return null;
  const { password: _pw, ...publicUser } = user;
  void _pw;
  return { token: tokenFor(publicUser), user: publicUser };
}

export function userByToken(authHeader: string | null): User | null {
  const token = authHeader?.replace(/^Bearer\s+/i, '');
  const found = USERS.find((u) => tokenFor(u) === token);
  if (!found) return null;
  const { password: _pw, ...publicUser } = found;
  void _pw;
  return publicUser;
}

export function updateUser(id: string, patch: Partial<Pick<User, 'name' | 'team'>>): User | null {
  const user = USERS.find((u) => u.id === id);
  if (!user) return null;
  if (patch.name?.trim()) user.name = patch.name.trim();
  if (patch.team?.trim()) user.team = patch.team.trim();
  user.initials = user.name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
  const { password: _pw, ...publicUser } = user;
  void _pw;
  return publicUser;
}

/* ---------- calls ---------- */
function riskOf(call: StoredCall): RiskLevel {
  const pending = call.flags.filter((f) => f.status === 'pending');
  if (pending.length === 0) return 'low';
  if (pending.length >= 2 || pending.some((f) => f.detectorScore >= 0.85)) return 'high';
  return 'medium';
}

function currentTopic(call: StoredCall): Topic {
  const distorting = call.flags.find((f) => f.topicAsr && f.status !== 'confirmed' && f.isRealError);
  return distorting?.topicAsr ?? call.referenceTopic;
}

function currentSentiment(call: StoredCall): Sentiment {
  const distorting = call.flags.find((f) => f.sentimentAsr && f.status !== 'confirmed' && f.isRealError);
  return distorting?.sentimentAsr ?? call.referenceSentiment;
}

function asrTopic(call: StoredCall): Topic {
  return call.flags.find((f) => f.topicAsr && f.isRealError)?.topicAsr ?? call.referenceTopic;
}

function asrSentiment(call: StoredCall): Sentiment {
  return call.flags.find((f) => f.sentimentAsr && f.isRealError)?.sentimentAsr ?? call.referenceSentiment;
}

function toSummary(call: StoredCall): CallSummary {
  const words = call.segments.flatMap((s) => s.words);
  const kk = words.filter((w) => w.lang === 'kk').length;
  const avg = words.reduce((sum, w) => sum + w.confidence, 0) / Math.max(1, words.length);
  return {
    id: call.id,
    startedAt: call.startedAt,
    durationSec: call.durationSec,
    operatorName: call.operatorName,
    channel: call.channel,
    topic: currentTopic(call),
    sentiment: currentSentiment(call),
    kkShare: Math.round((kk / Math.max(1, words.length)) * 100) / 100,
    avgConfidence: Math.round(avg * 100) / 100,
    flagsTotal: call.flags.length,
    flagsPending: call.flags.filter((f) => f.status === 'pending').length,
    flagsConfirmed: call.flags.filter((f) => f.status === 'confirmed').length,
    riskLevel: riskOf(call),
  };
}

export function listCalls(q: CallsQuery): Paginated<CallSummary> {
  const page = Math.max(1, q.page ?? 1);
  const pageSize = Math.min(50, Math.max(5, q.pageSize ?? 10));
  const search = q.search?.trim().toLowerCase();
  let items = state.calls.map(toSummary);
  if (search) {
    items = items.filter((c) => {
      if (c.id.toLowerCase().includes(search) || c.operatorName.toLowerCase().includes(search)) return true;
      const full = state.calls.find((s) => s.id === c.id);
      return full?.segments.some((s) => s.words.some((w) => w.text.toLowerCase().includes(search)));
    });
  }
  if (q.risk && q.risk !== 'all') items = items.filter((c) => c.riskLevel === q.risk);
  if (q.topic && q.topic !== 'all') items = items.filter((c) => c.topic === q.topic);
  if (q.status === 'needs_review') items = items.filter((c) => c.flagsPending > 0);
  if (q.status === 'reviewed') items = items.filter((c) => c.flagsTotal > 0 && c.flagsPending === 0);
  const total = items.length;
  return { items: items.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize };
}

function computeCallMetrics(call: StoredCall): CallMetrics {
  const words = call.segments.flatMap((s) => s.words);
  const totalWords = Math.max(1, words.length);
  const opSegs = call.segments.filter((s) => s.speaker === 'operator');
  const clSegs = call.segments.filter((s) => s.speaker === 'client');

  const opDur = opSegs.reduce((sum, s) => sum + Math.max(0.2, s.end - s.start), 0);
  const clDur = clSegs.reduce((sum, s) => sum + Math.max(0.2, s.end - s.start), 0);
  const talkDur = Math.max(0.5, opDur + clDur);
  const totalDur = Math.max(talkDur, call.durationSec);

  const opWords = opSegs.reduce((sum, s) => sum + s.words.length, 0);
  const clWords = clSegs.reduce((sum, s) => sum + s.words.length, 0);

  const operatorTalkShare = Math.round((opDur / totalDur) * 100) / 100;
  const clientTalkShare = Math.round((clDur / totalDur) * 100) / 100;
  const silenceShare = Math.max(0, Math.round((1 - operatorTalkShare - clientTalkShare) * 100) / 100);

  let switches = 0;
  for (const s of call.segments) {
    for (let i = 1; i < s.words.length; i++) {
      if (s.words[i - 1]!.lang !== s.words[i]!.lang) switches++;
    }
  }

  const lowConfidenceWords = words.filter((w) => w.confidence < 0.75).length;
  const minConfidence = words.reduce((m, w) => Math.min(m, w.confidence), 1);
  const activeFlags = call.flags.filter((f) => f.status !== 'rejected');
  const flaggedWords = activeFlags.reduce((sum, f) => sum + (f.wordEnd - f.wordStart + 1), 0);
  const estimatedWer = Math.min(0.65, Math.round(((flaggedWords + lowConfidenceWords * 0.35) / totalWords) * 100) / 100);
  const meaningErrorDensity = Math.round((activeFlags.length / totalWords) * 1000) / 10;
  const codeSwitchRatePerMin = Math.round((switches / (totalDur / 60)) * 10) / 10;

  return {
    speechRateWpm: Math.round((totalWords / talkDur) * 60),
    clientWpm: clDur > 0 ? Math.round((clWords / clDur) * 60) : 0,
    operatorWpm: opDur > 0 ? Math.round((opWords / opDur) * 60) : 0,
    operatorTalkShare,
    clientTalkShare,
    silenceShare,
    interruptions: call.interruptions,
    estimatedWer,
    meaningErrorDensity,
    codeSwitchRatePerMin,
    lowConfidenceWords,
    minConfidence: Math.round(minConfidence * 100) / 100,
    queue: call.queue,
    clientPhone: call.clientPhone,
  };
}

export function getCall(id: string): CallDetail | null {
  const call = state.calls.find((c) => c.id === id);
  if (!call) return null;
  return {
    ...toSummary(call),
    segments: call.segments,
    flags: call.flags.map(({ topicAsr: _t, sentimentAsr: _s, isRealError: _r, ...flag }) => {
      void _t; void _s; void _r;
      return flag;
    }),
    analyticsImpact: {
      topicAsr: asrTopic(call),
      topicCorrected: currentTopic(call),
      sentimentAsr: asrSentiment(call),
      sentimentCorrected: currentSentiment(call),
    },
    audio: {
      sampleRateHz: 8000,
      channels: 2,
      codec: 'PCM 16-bit',
      snrDb: call.snrDb,
      waveform: call.waveform,
    },
    metrics: computeCallMetrics(call),
  };
}

export function reviewFlag(req: ReviewFlagRequest, reviewer: string): { call: CallDetail; impact: ErrorImpact } | null {
  const call = state.calls.find((c) => c.id === req.callId);
  const flag = call?.flags.find((f) => f.id === req.flagId);
  if (!call || !flag) return null;
  const wasPending = call.flags.some((f) => f.status === 'pending');
  flag.status = req.status;
  flag.reviewedBy = reviewer;
  flag.reviewedAt = new Date().toISOString();
  flag.correction = req.status === 'confirmed' ? req.correction?.trim() || flag.suggestion : undefined;

  if (wasPending && call.flags.every((f) => f.status !== 'pending')) {
    const confirmed = call.flags.filter((f) => f.status === 'confirmed').length;
    state.notifications.unshift({
      id: `n-${Date.now()}`,
      kind: 'review_done',
      title: `Call ${call.id} fully reviewed`,
      message: `${confirmed} meaning error(s) confirmed. Analytics for this call were recalculated.`,
      createdAt: new Date().toISOString(),
      read: false,
      link: `/calls/${call.id}`,
    });
  }
  return { call: getCall(call.id)!, impact: flag.impact };
}

/* ---------- stats ---------- */
export function getDashboardStats(days = 14, now = Date.now()): DashboardStats {
  const from = new Date(now);
  from.setHours(0, 0, 0, 0);
  from.setDate(from.getDate() - (days - 1));
  const calls = state.calls.filter((c) => new Date(c.startedAt) >= from);
  const flags = calls.flatMap((c) => c.flags);
  const segmentsTotal = calls.reduce((n, c) => n + c.segments.length, 0);
  const summaries = calls.map(toSummary);

  const daily = Array.from({ length: days }, (_, i) => {
    const d = new Date(from);
    d.setDate(from.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const dayCalls = calls.filter((c) => sameLocalDay(c.startedAt, d));
    return {
      date: key,
      calls: dayCalls.length,
      flagged: dayCalls.filter((c) => c.flags.length > 0).length,
      confirmed: dayCalls.reduce((n, c) => n + c.flags.filter((f) => f.status === 'confirmed').length, 0),
    };
  });

  const topics = [...new Set(calls.map((c) => c.referenceTopic))];
  const byTopic = topics
    .map((topic) => {
      const tc = calls.filter((c) => c.referenceTopic === topic);
      return { topic, calls: tc.length, flagged: tc.filter((c) => c.flags.some((f) => f.status !== 'rejected')).length };
    })
    .sort((a, b) => b.calls - a.calls);

  const impacts: ErrorImpact[] = ['negation', 'entity', 'intent', 'sentiment'];
  const byImpact = impacts.map((impact) => ({
    impact,
    count: flags.filter((f) => f.impact === impact && f.status !== 'rejected').length,
  }));

  const buckets = [
    { bucket: '< 52% Kazakh', min: 0, max: 0.52 },
    { bucket: '52–60% Kazakh', min: 0.52, max: 0.6 },
    { bucket: '≥ 60% Kazakh', min: 0.6, max: 1.01 },
  ];
  const languageMix = buckets.map(({ bucket, min, max }) => {
    const inBucket = summaries.filter((s) => s.kkShare >= min && s.kkShare < max);
    // a call counts as affected if it has at least one flag that was not rejected
    const flagged = inBucket.filter((s) => s.flagsPending + s.flagsConfirmed > 0).length;
    return { bucket, calls: inBucket.length, flagRate: inBucket.length ? Math.round((flagged / inBucket.length) * 100) / 100 : 0 };
  });

  const reviewed = calls.filter((c) => c.flags.length > 0 && c.flags.every((f) => f.status !== 'pending'));
  const confirmedCount = flags.filter((f) => f.status === 'confirmed').length;
  const words = calls.flatMap((c) => c.segments.flatMap((s) => s.words));

  return {
    totals: {
      calls: calls.length,
      flaggedCalls: calls.filter((c) => c.flags.length > 0).length,
      flags: flags.length,
      pending: flags.filter((f) => f.status === 'pending').length,
      confirmed: confirmedCount,
      rejected: flags.filter((f) => f.status === 'rejected').length,
      meaningErrorRate: segmentsTotal ? Math.round((confirmedCount / segmentsTotal) * 1000) / 10 : 0,
      avgConfidence: words.length ? Math.round((words.reduce((s, w) => s + w.confidence, 0) / words.length) * 100) / 100 : 0,
    },
    daily,
    byTopic,
    byImpact,
    languageMix,
    analyticsDistortion: {
      reviewedCalls: reviewed.length,
      topicChanged: calls.filter((c) => c.flags.some((f) => f.status === 'confirmed' && f.topicAsr)).length,
      sentimentChanged: calls.filter((c) => c.flags.some((f) => f.status === 'confirmed' && f.sentimentAsr)).length,
    },
  };
}

function sameLocalDay(iso: string, day: Date): boolean {
  const d = new Date(iso);
  return d.getFullYear() === day.getFullYear() && d.getMonth() === day.getMonth() && d.getDate() === day.getDate();
}

/* ---------- notifications ---------- */
export function listNotifications(now = Date.now()): AppNotification[] {
  // Simulates the backend pushing new work: every ~2 minutes a new batch alert appears.
  if (now - state.lastGeneratedAt > 120_000) {
    state.lastGeneratedAt = now;
    const pending = state.calls.filter((c) => riskOf(c) === 'high').length;
    state.notifications.unshift({
      id: `n-${now}`,
      kind: 'high_risk',
      title: 'New batch processed',
      message: `${pending} high-risk calls are waiting for review.`,
      createdAt: new Date(now).toISOString(),
      read: false,
      link: '/calls?risk=high',
    });
  }
  return state.notifications.slice(0, 30);
}

export function markNotificationRead(id: string): boolean {
  const n = state.notifications.find((x) => x.id === id);
  if (!n) return false;
  n.read = true;
  return true;
}

export function markAllNotificationsRead(): void {
  state.notifications.forEach((n) => (n.read = true));
}
