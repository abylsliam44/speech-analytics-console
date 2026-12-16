import { useEffect, useState } from 'react';
import { Badge, Button, Card, EmptyState } from '@/shared/ui';
import type { MeaningErrorFlag } from '@/shared/api/contracts';
import { IMPACT_LABELS, formatPercent } from '@/shared/lib/format';
import { useHotkeys } from '@/shared/hooks';
import styles from './calls.module.css';

export interface FlagReviewPanelProps {
  flag: MeaningErrorFlag | null;
  position: { index: number; total: number; pending: number };
  isSaving: boolean;
  onConfirm: (correction: string) => void;
  onReject: () => void;
  onNext: () => void;
  onPrev: () => void;
}

const STATUS_TONE = { pending: 'warning', confirmed: 'danger', rejected: 'neutral' } as const;
const STATUS_TEXT = { pending: 'Pending review', confirmed: 'Error confirmed', rejected: 'Rejected (no meaning change)' } as const;

/** Presenter: decision panel for one detector flag. Keyboard: C confirm, R reject, J/K navigate. */
export function FlagReviewPanel({ flag, position, isSaving, onConfirm, onReject, onNext, onPrev }: FlagReviewPanelProps) {
  const [correction, setCorrection] = useState('');
  useEffect(() => setCorrection(flag?.correction ?? flag?.suggestion ?? ''), [flag?.id, flag?.correction, flag?.suggestion]);

  useHotkeys(
    {
      c: () => flag && !isSaving && onConfirm(correction),
      r: () => flag && !isSaving && onReject(),
      j: onNext,
      k: onPrev,
    },
    Boolean(flag),
  );

  if (!flag) {
    return (
      <Card title="Review">
        <EmptyState title="No flags in this call" text="The detector found no recognition errors that change the meaning." />
      </Card>
    );
  }

  return (
    <Card
      title={`Flag ${position.index + 1} of ${position.total}`}
      actions={
        <>
          <Button variant="ghost" size="sm" onClick={onPrev} aria-label="Previous flag" title="Previous (K)">
            ‹
          </Button>
          <Button variant="ghost" size="sm" onClick={onNext} aria-label="Next flag" title="Next (J)">
            ›
          </Button>
        </>
      }
    >
      <div className={styles.review}>
        <div className={styles.reviewBadges}>
          <Badge tone={STATUS_TONE[flag.status]}>{STATUS_TEXT[flag.status]}</Badge>
          <Badge tone="info">{IMPACT_LABELS[flag.impact]}</Badge>
        </div>

        <div className={styles.diff}>
          <div>
            <span className={styles.diffLabel}>ASR heard</span>
            <span className={styles.diffHyp}>{flag.hypothesis}</span>
          </div>
          <span className={styles.diffArrow} aria-hidden>→</span>
          <div>
            <span className={styles.diffLabel}>Likely said</span>
            <span className={styles.diffRef}>{flag.suggestion}</span>
          </div>
        </div>

        <p className={styles.explanation}>{flag.explanation}</p>

        <div className={styles.score}>
          <span className={styles.diffLabel}>Detector confidence</span>
          <div className={styles.scoreTrack}>
            <span style={{ width: formatPercent(flag.detectorScore) }} />
          </div>
          <span className={styles.scoreValue}>{formatPercent(flag.detectorScore)}</span>
        </div>

        <label className="ui-field">
          <span className="ui-field__label">Correct transcription</span>
          <input className="ui-input" value={correction} onChange={(e) => setCorrection(e.target.value)} disabled={isSaving} />
        </label>

        <div className={styles.reviewActions}>
          <Button variant="danger" onClick={() => onConfirm(correction)} loading={isSaving} title="Confirm (C)">
            Confirm error
          </Button>
          <Button variant="secondary" onClick={onReject} disabled={isSaving} title="Reject (R)">
            Not an error
          </Button>
        </div>

        {flag.reviewedBy && (
          <p className={styles.muted}>
            Last decision by {flag.reviewedBy}
            {flag.reviewedAt ? ` · ${new Date(flag.reviewedAt).toLocaleString('en-GB')}` : ''}
          </p>
        )}
        <p className={styles.shortcuts}>
          <kbd>C</kbd> confirm · <kbd>R</kbd> reject · <kbd>J</kbd>/<kbd>K</kbd> next/prev · {position.pending} pending
        </p>
      </div>
    </Card>
  );
}
