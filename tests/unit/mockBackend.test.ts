import { describe, expect, it } from 'vitest';
import * as db from '@/mocks/db';
import { buildKpis } from '@/features/dashboard/lib/kpi';

describe('mock backend', () => {
  it('generates the same data on every start (deterministic seed)', () => {
    const a = db.listCalls({ pageSize: 50 }).items.map((c) => c.id + c.flagsTotal);
    db.resetDb();
    const b = db.listCalls({ pageSize: 50 }).items.map((c) => c.id + c.flagsTotal);
    expect(a).toEqual(b);
  });

  it('filters calls that need review', () => {
    const page = db.listCalls({ status: 'needs_review', pageSize: 50 });
    expect(page.total).toBeGreaterThan(0);
    expect(page.items.every((c) => c.flagsPending > 0)).toBe(true);
  });

  it('recomputes risk and stats after a review decision', () => {
    const call = db.listCalls({ status: 'needs_review', pageSize: 50 }).items[0]!;
    const detail = db.getCall(call.id)!;
    const before = db.getDashboardStats().totals.pending;
    for (const f of detail.flags.filter((x) => x.status === 'pending')) {
      db.reviewFlag({ callId: call.id, flagId: f.id, status: 'confirmed' }, 'Tester');
    }
    expect(db.getCall(call.id)!.riskLevel).toBe('low');
    expect(db.getDashboardStats().totals.pending).toBe(before - call.flagsPending);
  });

  it('builds dashboard KPIs from stats', () => {
    const kpis = buildKpis(db.getDashboardStats());
    expect(kpis.map((k) => k.id)).toEqual(['calls', 'pending', 'rate', 'precision']);
    expect(kpis[0]!.value).toBe(String(db.getDashboardStats().totals.calls));
  });

  it('includes audio waveform and speech metrics on call detail', () => {
    const first = db.listCalls({ pageSize: 10 }).items[0]!;
    const detail = db.getCall(first.id)!;
    expect(detail.audio.waveform).toHaveLength(96);
    expect(detail.audio.snrDb).toBeGreaterThan(10);
    expect(detail.metrics.speechRateWpm).toBeGreaterThan(0);
    expect(detail.metrics.operatorTalkShare + detail.metrics.clientTalkShare + detail.metrics.silenceShare).toBeCloseTo(1, 1);
    expect(detail.metrics.clientPhone).toMatch(/^\+7 \(\d{3}\)/);
  });
});
