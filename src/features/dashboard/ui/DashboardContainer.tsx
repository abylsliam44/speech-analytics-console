import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, QueryState, Skeleton } from '@/shared/ui';
import { useGetDashboardStatsQuery } from '../api/dashboardApi';
import { buildDailySeries, buildImpactSeries, buildKpis, buildLanguageSeries, buildTopicSeries } from '../lib/kpi';
import { KpiGrid } from './KpiGrid';
import { ColumnChart, DailyTrendChart, HorizontalBarChart } from './charts';
import styles from './dashboard.module.css';
import type { DashboardStats } from '@/shared/api/contracts';

const RANGES = [7, 14] as const;

/** Container: owns the date range, fetches stats, maps them to view models. */
export function DashboardContainer() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(14);
  const { data, isLoading, isFetching, error, refetch, fulfilledTimeStamp } = useGetDashboardStatsQuery({ days });

  return (
    <>
      <div className={styles.toolbar}>
        <div className={styles.segmented} role="group" aria-label="Date range">
          {RANGES.map((r) => (
            <button key={r} className={r === days ? styles.segActive : undefined} onClick={() => setDays(r)} aria-pressed={r === days}>
              Last {r} days
            </button>
          ))}
        </div>
        <div className={styles.toolbarRight}>
          {fulfilledTimeStamp && <span className={styles.updated}>Updated {new Date(fulfilledTimeStamp).toLocaleTimeString('en-GB')}</span>}
          <Button variant="secondary" size="sm" onClick={() => refetch()} loading={isFetching && !isLoading}>
            Refresh
          </Button>
        </div>
      </div>

      <QueryState
        data={data}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error}
        onRetry={refetch}
        loading={<DashboardSkeleton />}
      >
        {(stats) => <DashboardView stats={stats} />}
      </QueryState>
    </>
  );
}

function DashboardView({ stats }: { stats: DashboardStats }) {
  const kpis = useMemo(() => buildKpis(stats), [stats]);
  const daily = useMemo(() => buildDailySeries(stats), [stats]);
  const impact = useMemo(() => buildImpactSeries(stats), [stats]);
  const topics = useMemo(() => buildTopicSeries(stats), [stats]);
  const language = useMemo(() => buildLanguageSeries(stats), [stats]);
  const d = stats.analyticsDistortion;

  return (
    <div className={styles.grid}>
      <KpiGrid items={kpis} />

      <Card title="Processed calls vs. calls with suspected meaning errors" className={styles.wide}>
        <DailyTrendChart data={daily} />
      </Card>

      <Card title="How errors distort meaning" actions={<span className={styles.cardNote}>confirmed + pending flags</span>}>
        <HorizontalBarChart data={impact} dataKey="value" label="Flags" />
      </Card>

      <Card title="Share of affected calls by topic">
        <HorizontalBarChart data={topics} dataKey="share" unit="%" label="Calls with flags" />
      </Card>

      <Card title="Calls with flags by share of Kazakh speech" actions={<span className={styles.cardNote}>calls with flags</span>}>
        <ColumnChart data={language} dataKey="rate" unit="%" label="Calls with flags" />
      </Card>

      <Card title="Impact on contact-centre analytics">
        <div className={styles.distortion}>
          <div>
            <span className={styles.bigNumber}>{d.topicChanged}</span>
            <span className={styles.kpiHint}>calls had the wrong topic before correction</span>
          </div>
          <div>
            <span className={styles.bigNumber}>{d.sentimentChanged}</span>
            <span className={styles.kpiHint}>calls had the wrong sentiment before correction</span>
          </div>
          <div>
            <span className={styles.bigNumber}>{d.reviewedCalls}</span>
            <span className={styles.kpiHint}>flagged calls fully reviewed</span>
          </div>
        </div>
        <Link to="/calls?status=needs_review&risk=high" className={styles.cta}>
          Review high-risk calls →
        </Link>
      </Card>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className={styles.grid}>
      <div className={styles.kpis}>
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={styles.kpi}>
            <Skeleton height={14} width="60%" />
            <Skeleton height={30} width="40%" />
          </div>
        ))}
      </div>
      <Card className={styles.wide}>
        <Skeleton height={240} />
      </Card>
    </div>
  );
}
