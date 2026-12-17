/**
 * REST API contract between the frontend and the speech-analytics backend.
 * The mock server (src/mocks) implements exactly this contract, so switching to a
 * real backend only requires changing VITE_API_BASE_URL.
 */

export type Lang = 'kk' | 'ru';
export type Speaker = 'operator' | 'client';
export type Sentiment = 'positive' | 'neutral' | 'negative';
export type RiskLevel = 'low' | 'medium' | 'high';
export type ReviewStatus = 'pending' | 'confirmed' | 'rejected';
export type Topic = 'card_blocking' | 'loan' | 'transfer' | 'deposit' | 'mobile_app' | 'complaint' | 'other';

/** How a misrecognised fragment distorts the meaning of the utterance. */
export type ErrorImpact = 'negation' | 'entity' | 'intent' | 'sentiment';

export type UserRole = 'analyst' | 'supervisor' | 'annotator';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  team: string;
  initials: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface Word {
  text: string;
  lang: Lang;
  /** ASR posterior confidence, 0..1 */
  confidence: number;
}

export interface Segment {
  id: string;
  speaker: Speaker;
  /** seconds from call start */
  start: number;
  end: number;
  words: Word[];
}

/** A recognition error that the detector believes changes the meaning of a segment. */
export interface MeaningErrorFlag {
  id: string;
  segmentId: string;
  /** inclusive word range inside segment.words that holds the suspicious hypothesis */
  wordStart: number;
  wordEnd: number;
  hypothesis: string;
  suggestion: string;
  impact: ErrorImpact;
  /** detector probability that meaning is distorted, 0..1 */
  detectorScore: number;
  explanation: string;
  status: ReviewStatus;
  correction?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface AnalyticsImpact {
  topicAsr: Topic;
  topicCorrected: Topic;
  sentimentAsr: Sentiment;
  sentimentCorrected: Sentiment;
}

export interface CallAudioMeta {
  sampleRateHz: number;
  channels: number;
  codec: string;
  snrDb: number;
  /** Normalised 0..1 amplitude peaks across the call timeline for the waveform player */
  waveform: number[];
}

export interface CallMetrics {
  /** Overall speaking rate in words per minute */
  speechRateWpm: number;
  clientWpm: number;
  operatorWpm: number;
  /** Share of call duration spent speaking by operator / client / silence (sum ≈ 1) */
  operatorTalkShare: number;
  clientTalkShare: number;
  silenceShare: number;
  interruptions: number;
  /** Estimated word error rate (0..1) */
  estimatedWer: number;
  /** Meaning-changing flags per 100 words */
  meaningErrorDensity: number;
  codeSwitchRatePerMin: number;
  lowConfidenceWords: number;
  minConfidence: number;
  queue: string;
  clientPhone: string;
}

export interface CallSummary {
  id: string;
  startedAt: string;
  durationSec: number;
  operatorName: string;
  channel: 'inbound' | 'outbound';
  topic: Topic;
  sentiment: Sentiment;
  /** share of Kazakh words in the transcript, 0..1 */
  kkShare: number;
  avgConfidence: number;
  flagsTotal: number;
  flagsPending: number;
  flagsConfirmed: number;
  riskLevel: RiskLevel;
}

export interface CallDetail extends CallSummary {
  segments: Segment[];
  flags: MeaningErrorFlag[];
  analyticsImpact: AnalyticsImpact;
  audio: CallAudioMeta;
  metrics: CallMetrics;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CallsQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  risk?: RiskLevel | 'all';
  topic?: Topic | 'all';
  status?: 'all' | 'needs_review' | 'reviewed';
}

export interface ReviewFlagRequest {
  callId: string;
  flagId: string;
  status: Exclude<ReviewStatus, 'pending'>;
  correction?: string;
}

export interface DashboardStats {
  totals: {
    calls: number;
    flaggedCalls: number;
    flags: number;
    pending: number;
    confirmed: number;
    rejected: number;
    /** confirmed meaning errors per 100 segments */
    meaningErrorRate: number;
    avgConfidence: number;
  };
  daily: { date: string; calls: number; flagged: number; confirmed: number }[];
  byTopic: { topic: Topic; calls: number; flagged: number }[];
  byImpact: { impact: ErrorImpact; count: number }[];
  languageMix: { bucket: string; calls: number; flagRate: number }[];
  analyticsDistortion: { topicChanged: number; sentimentChanged: number; reviewedCalls: number };
}

export type NotificationKind = 'high_risk' | 'review_done' | 'system';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  link?: string;
}

export interface ApiError {
  status: number | string;
  message: string;
}
