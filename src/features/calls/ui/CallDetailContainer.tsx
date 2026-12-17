import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Badge, Card, QueryState, Skeleton } from '@/shared/ui';
import { useAppSelector } from '@/app/store/hooks';
import { selectTranscriptSettings } from '@/features/settings';
import { formatDateTime, formatDuration, formatPercent, RISK_LABELS } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks';
import type { CallDetail } from '@/shared/api/contracts';
import { useGetCallQuery } from '../api/callsApi';
import { useFlagReview } from '../hooks/useFlagReview';
import { languageStats, RISK_TONE } from '../lib/transcript';
import { selectSessionProgress } from '../model/reviewSlice';
import { AudioPlayerCard } from './AudioPlayerCard';
import { CallMetricsCard } from './CallMetricsCard';
import { TranscriptView } from './TranscriptView';
import { FlagReviewPanel } from './FlagReviewPanel';
import { FlagsList } from './FlagsList';
import { AnalyticsImpactCard } from './AnalyticsImpactCard';
import { LanguageBar } from './LanguageBar';
import styles from './calls.module.css';

export function CallDetailContainer() {
  const { callId = '' } = useParams();
  useDocumentTitle(`Call ${callId}`);
  const { data, isLoading, isFetching, error, refetch } = useGetCallQuery(callId);

  return (
    <>
      <Link to="/calls" className={styles.back}>
        ← All calls
      </Link>
      <QueryState
        data={data}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        loading={
          <div className={styles.detailGrid}>
            <Card>
              <Skeleton height={22} count={10} />
            </Card>
            <Card>
              <Skeleton height={22} count={6} />
            </Card>
          </div>
        }
      >
        {(call) => <CallDetailView call={call} isRefreshing={isFetching} />}
      </QueryState>
    </>
  );
}

function CallDetailView({ call, isRefreshing }: { call: CallDetail; isRefreshing: boolean }) {
  const settings = useAppSelector(selectTranscriptSettings);
  const progress = useAppSelector(selectSessionProgress);
  const { ordered, activeFlag, select, decide, isSaving } = useFlagReview(call);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    setCurrentTime(0);
    setIsPlaying(false);
  }, [call.id]);

  const lang = languageStats(call.segments);
  const idx = activeFlag ? ordered.indexOf(activeFlag) : -1;
  const pending = ordered.filter((f) => f.status === 'pending').length;
  const move = (step: number) => {
    if (!ordered.length) return;
    const nextIdx = (Math.max(0, idx) + step + ordered.length) % ordered.length;
    select(ordered[nextIdx]!.id);
  };

  const selectFlagAndSeek = (flagId: string) => {
    select(flagId);
    const flag = call.flags.find((f) => f.id === flagId);
    const seg = flag ? call.segments.find((s) => s.id === flag.segmentId) : undefined;
    if (seg) setCurrentTime(seg.start);
  };

  const handleSegmentSeek = (sec: number) => {
    setCurrentTime(sec);
    setIsPlaying(true);
  };

  return (
    <>
      <div className={styles.detailHeader}>
        <div>
          <h1 className={styles.detailTitle}>
            Call {call.id} <Badge tone={RISK_TONE[call.riskLevel]}>{RISK_LABELS[call.riskLevel]} risk</Badge>
            {isRefreshing && <span className={styles.syncing}>syncing…</span>}
          </h1>
          <p className={styles.muted}>
            {formatDateTime(call.startedAt)} · {formatDuration(call.durationSec)} · {call.channel} · operator {call.operatorName} · {call.metrics.queue}
          </p>
        </div>
        <dl className={styles.stats}>
          <div>
            <dt>Language mix</dt>
            <dd>
              <LanguageBar kkShare={lang.kkShare} />
            </dd>
          </div>
          <div>
            <dt>Code switches</dt>
            <dd>{lang.switches}</dd>
          </div>
          <div>
            <dt>Avg. ASR confidence</dt>
            <dd>{formatPercent(call.avgConfidence)}</dd>
          </div>
          <div>
            <dt>Reviewed this session</dt>
            <dd>{progress.reviewed}</dd>
          </div>
        </dl>
      </div>

      <div className={styles.audioSection}>
        <AudioPlayerCard
          callId={call.id}
          durationSec={call.durationSec}
          audio={call.audio}
          segments={call.segments}
          flags={call.flags}
          activeFlagId={activeFlag?.id ?? null}
          currentTime={currentTime}
          isPlaying={isPlaying}
          onTimeChange={setCurrentTime}
          onPlayingChange={setIsPlaying}
          onSelectFlag={select}
        />
      </div>

      <div className={styles.detailGrid}>
        <div className={styles.mainCol}>
          <Card title="Transcript" padded={false}>
            <TranscriptView
              segments={call.segments}
              flags={call.flags}
              activeFlagId={activeFlag?.id ?? null}
              settings={settings}
              onSelectFlag={selectFlagAndSeek}
              currentTime={currentTime}
              isPlaying={isPlaying}
              onSeek={handleSegmentSeek}
            />
          </Card>
          <CallMetricsCard
            metrics={call.metrics}
            audio={call.audio}
            avgConfidence={call.avgConfidence}
            codeSwitches={lang.switches}
            wordCount={lang.words}
          />
        </div>
        <aside className={styles.side}>
          <FlagReviewPanel
            flag={activeFlag}
            position={{ index: Math.max(0, idx), total: ordered.length, pending }}
            isSaving={isSaving}
            onConfirm={(correction) => decide('confirmed', correction)}
            onReject={() => decide('rejected')}
            onNext={() => move(1)}
            onPrev={() => move(-1)}
          />
          <FlagsList flags={ordered} activeId={activeFlag?.id ?? null} onSelect={selectFlagAndSeek} />
          <AnalyticsImpactCard impact={call.analyticsImpact} />
        </aside>
      </div>
    </>
  );
}
