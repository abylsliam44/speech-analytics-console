import type { ErrorImpact, RiskLevel, Sentiment, Topic } from '@/shared/api/contracts';

export function formatDuration(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = Math.round(totalSec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatTimestamp(sec: number): string {
  return formatDuration(sec);
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

export function formatRelative(iso: string, now: number = Date.now()): string {
  const diffMin = Math.round((now - new Date(iso).getTime()) / 60_000);
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin} min ago`;
  const h = Math.round(diffMin / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
}

export function formatPercent(value: number, digits = 0): string {
  return `${(value * 100).toFixed(digits)}%`;
}

export const TOPIC_LABELS: Record<Topic, string> = {
  card_blocking: 'Card blocking',
  loan: 'Loan offer',
  transfer: 'Transfers',
  deposit: 'Deposits',
  mobile_app: 'Mobile app',
  complaint: 'Complaint',
  other: 'Other',
};

export const IMPACT_LABELS: Record<ErrorImpact, string> = {
  negation: 'Negation lost / added',
  entity: 'Wrong entity (amount, date)',
  intent: 'Intent inverted',
  sentiment: 'Sentiment shifted',
};

export const SENTIMENT_LABELS: Record<Sentiment, string> = {
  positive: 'Positive',
  neutral: 'Neutral',
  negative: 'Negative',
};

export const RISK_LABELS: Record<RiskLevel, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};
