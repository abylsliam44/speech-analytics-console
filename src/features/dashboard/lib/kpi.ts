import type { DashboardStats } from '@/shared/api/contracts';
import { IMPACT_LABELS, TOPIC_LABELS, formatPercent, formatShortDate } from '@/shared/lib/format';

/** Pure view-model builders: turn API stats into what the charts and tiles need. */

export interface Kpi {
  id: string;
  label: string;
  value: string;
  hint: string;
  tone?: 'default' | 'warning' | 'danger' | 'success';
}

export function buildKpis(stats: DashboardStats): Kpi[] {
  const t = stats.totals;
  const reviewedShare = t.flags ? (t.confirmed + t.rejected) / t.flags : 0;
  const precision = t.confirmed + t.rejected ? t.confirmed / (t.confirmed + t.rejected) : 0;
  return [
    { id: 'calls', label: 'Calls processed', value: String(t.calls), hint: `${t.flaggedCalls} with suspected meaning errors` },
    { id: 'pending', label: 'Flags awaiting review', value: String(t.pending), hint: `${formatPercent(reviewedShare)} of ${t.flags} flags reviewed`, tone: t.pending > 20 ? 'warning' : 'default' },
    { id: 'rate', label: 'Meaning error rate', value: `${t.meaningErrorRate.toFixed(1)}`, hint: 'confirmed errors per 100 utterances', tone: t.meaningErrorRate > 3 ? 'danger' : 'default' },
    { id: 'precision', label: 'Detector precision', value: formatPercent(precision), hint: 'confirmed ÷ reviewed flags', tone: precision >= 0.8 ? 'success' : 'default' },
  ];
}

export function buildDailySeries(stats: DashboardStats) {
  return stats.daily.map((d) => ({ ...d, label: formatShortDate(d.date) }));
}

export function buildImpactSeries(stats: DashboardStats) {
  return stats.byImpact.map((d) => ({ name: IMPACT_LABELS[d.impact], value: d.count }));
}

export function buildTopicSeries(stats: DashboardStats) {
  return stats.byTopic.map((d) => ({
    name: TOPIC_LABELS[d.topic],
    calls: d.calls,
    share: d.calls ? Math.round((d.flagged / d.calls) * 100) : 0,
  }));
}

export function buildLanguageSeries(stats: DashboardStats) {
  return stats.languageMix.map((d) => ({ name: d.bucket, calls: d.calls, rate: Math.round(d.flagRate * 100) }));
}
