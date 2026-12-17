import clsx from 'clsx';
import { memo } from 'react';
import type { MeaningErrorFlag, Segment } from '@/shared/api/contracts';
import { formatTimestamp } from '@/shared/lib/format';
import type { TranscriptSettings } from '@/features/settings';
import { markSegmentWords } from '../lib/transcript';
import styles from './calls.module.css';

export interface TranscriptViewProps {
  segments: Segment[];
  flags: MeaningErrorFlag[];
  activeFlagId: string | null;
  settings: TranscriptSettings;
  onSelectFlag: (id: string) => void;
  currentTime?: number;
  isPlaying?: boolean;
  onSeek?: (sec: number) => void;
}

/** Presenter: speaker-separated transcript with language, confidence, audio sync and error marks. */
export const TranscriptView = memo(function TranscriptView({
  segments,
  flags,
  activeFlagId,
  settings,
  onSelectFlag,
  currentTime,
  isPlaying = false,
  onSeek,
}: TranscriptViewProps) {
  return (
    <div className={styles.transcript}>
      <div className={styles.legend} aria-label="Legend">
        {settings.highlightLanguages && (
          <>
            <span className={clsx(styles.legendItem, styles.legendKk)}>Kazakh</span>
            <span className={clsx(styles.legendItem, styles.legendRu)}>Russian</span>
          </>
        )}
        <span className={clsx(styles.legendItem, styles.legendFlag)}>Meaning error (pending)</span>
        <span className={clsx(styles.legendItem, styles.legendConfirmed)}>Confirmed</span>
        {settings.showLowConfidence && <span className={clsx(styles.legendItem, styles.legendLow)}>Low confidence</span>}
      </div>

      <ol className={styles.segments}>
        {segments.map((segment) => {
          const words = markSegmentWords(segment, flags, { threshold: settings.confidenceThreshold, showLowConfidence: settings.showLowConfidence });
          const segmentFlags = flags.filter((f) => f.segmentId === segment.id);
          const isActiveSegment =
            currentTime !== undefined && currentTime >= segment.start && currentTime <= segment.end && (isPlaying || currentTime > 0);
          return (
            <li
              key={segment.id}
              className={clsx(styles.segment, styles[segment.speaker], isActiveSegment && styles.segmentActive)}
            >
              <div className={styles.segMeta}>
                <span className={styles.speaker}>{segment.speaker === 'operator' ? 'Operator' : 'Client'}</span>
                {onSeek ? (
                  <button
                    type="button"
                    className={clsx(styles.tsBtn, isActiveSegment && styles.tsBtnActive)}
                    onClick={() => onSeek(segment.start)}
                    title={`Play from ${formatTimestamp(segment.start)}`}
                  >
                    {isActiveSegment && isPlaying ? '❚❚' : '▶'} {formatTimestamp(segment.start)}
                  </button>
                ) : (
                  <span className={styles.ts}>{formatTimestamp(segment.start)}</span>
                )}
              </div>
              <p className={styles.utterance}>
                {words.map((w) => {
                  const flag = w.flagId ? segmentFlags.find((f) => f.id === w.flagId) : undefined;
                  const className = clsx(
                    styles.word,
                    settings.highlightLanguages && styles[`lang_${w.lang}`],
                    w.mark !== 'none' && styles[w.mark],
                    w.flagId && w.flagId === activeFlagId && styles.activeWord,
                  );
                  const title = `${w.lang.toUpperCase()} · confidence ${Math.round(w.confidence * 100)}%`;
                  const showFix = flag && flag.status === 'confirmed' && w.isFlagEnd && flag.correction && flag.correction !== flag.hypothesis;
                  return (
                    <span key={w.index}>
                      {w.flagId ? (
                        <button type="button" className={className} title={title} onClick={() => onSelectFlag(w.flagId!)}>
                          {w.text}
                        </button>
                      ) : (
                        <span className={className} title={title}>
                          {w.text}
                        </span>
                      )}
                      {showFix && <span className={styles.correction}>→ {flag.correction}</span>}{' '}
                    </span>
                  );
                })}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
});
