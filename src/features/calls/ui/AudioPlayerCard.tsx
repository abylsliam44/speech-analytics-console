import clsx from 'clsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Button, Card } from '@/shared/ui';
import type { CallAudioMeta, MeaningErrorFlag, Segment } from '@/shared/api/contracts';
import { formatTimestamp } from '@/shared/lib/format';
import { createMockCallAudioUrl, findSegmentAtTime, speakerForBar } from '../lib/audioSynth';
import styles from './calls.module.css';

const SPEEDS = [0.75, 1, 1.25, 1.5] as const;

export interface AudioPlayerCardProps {
  callId: string;
  durationSec: number;
  audio: CallAudioMeta;
  segments: Segment[];
  flags: MeaningErrorFlag[];
  activeFlagId: string | null;
  currentTime: number;
  isPlaying: boolean;
  onTimeChange: (sec: number) => void;
  onPlayingChange: (playing: boolean) => void;
  onSelectFlag: (flagId: string) => void;
}

/**
 * Interactive mock call audio player with speaker-coloured waveform,
 * clickable meaning-error markers, playback speed controls, and live transcript sync.
 */
export function AudioPlayerCard({
  callId,
  durationSec,
  audio,
  segments,
  flags,
  activeFlagId,
  currentTime,
  isPlaying,
  onTimeChange,
  onPlayingChange,
  onSelectFlag,
}: AudioPlayerCardProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [muted, setMuted] = useState(false);
  const [fallbackClock, setFallbackClock] = useState(false);
  const timeRef = useRef(currentTime);
  timeRef.current = currentTime;

  const audioUrl = useMemo(() => createMockCallAudioUrl(segments, durationSec), [segments, durationSec]);

  useEffect(() => {
    return () => {
      if (audioUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  // Reset fallback clock when switching calls
  useEffect(() => {
    setFallbackClock(false);
  }, [callId]);

  // Keep native <audio> element in sync with speed / mute
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = speed;
    el.muted = muted;
  }, [speed, muted, audioUrl]);

  // Sync external seeks (e.g. clicking a transcript segment or flag marker) into <audio>
  useEffect(() => {
    const el = audioRef.current;
    if (!el || fallbackClock) return;
    if (Math.abs(el.currentTime - currentTime) > 0.35) {
      try {
        el.currentTime = Math.max(0, Math.min(durationSec, currentTime));
      } catch {
        // Ignore if metadata is not yet loaded in test environments
      }
    }
  }, [currentTime, durationSec, fallbackClock]);

  // Drive playback either through HTMLAudioElement or a fallback interval timer (for jsdom / blocked autoplay)
  useEffect(() => {
    const el = audioRef.current;
    if (!isPlaying) {
      if (el && !el.paused) el.pause();
      return;
    }

    if (el && audioUrl && !fallbackClock) {
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setFallbackClock(true);
        });
      }
      return;
    }

    const timer = window.setInterval(() => {
      const next = timeRef.current + 0.1 * speed;
      if (next >= durationSec) {
        onTimeChange(0);
        onPlayingChange(false);
      } else {
        onTimeChange(next);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [isPlaying, audioUrl, fallbackClock, speed, durationSec, onTimeChange, onPlayingChange]);

  const activeSegment = findSegmentAtTime(segments, currentTime);
  const progressRatio = Math.min(1, Math.max(0, currentTime / Math.max(1, durationSec)));

  const flagMarkers = useMemo(() => {
    const segMap = new Map(segments.map((s) => [s.id, s]));
    return flags
      .map((f) => {
        const seg = segMap.get(f.segmentId);
        if (!seg) return null;
        const wordRatio = seg.words.length > 1 ? f.wordStart / seg.words.length : 0.3;
        const atSec = seg.start + (seg.end - seg.start) * wordRatio;
        const leftPct = Math.min(98, Math.max(2, (atSec / Math.max(1, durationSec)) * 100));
        return { flag: f, atSec, leftPct };
      })
      .filter((x): x is { flag: MeaningErrorFlag; atSec: number; leftPct: number } => x !== null);
  }, [flags, segments, durationSec]);

  const seek = (nextSec: number) => {
    const clamped = Math.max(0, Math.min(durationSec, nextSec));
    onTimeChange(clamped);
    const el = audioRef.current;
    if (el && !fallbackClock) {
      try {
        el.currentTime = clamped;
      } catch {
        // ignore
      }
    }
  };

  const togglePlay = () => {
    if (!isPlaying && currentTime >= durationSec - 0.2) {
      seek(0);
    }
    onPlayingChange(!isPlaying);
  };

  const cycleSpeed = () => {
    const idx = SPEEDS.indexOf(speed);
    setSpeed(SPEEDS[(idx + 1) % SPEEDS.length]!);
  };

  const handleWaveformClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    seek(ratio * durationSec);
  };

  const speakerTone =
    activeSegment?.speaker === 'operator' ? 'info' : activeSegment?.speaker === 'client' ? 'kk' : 'neutral';
  const speakerLabel =
    activeSegment?.speaker === 'operator' ? 'Operator speaking' : activeSegment?.speaker === 'client' ? 'Client speaking' : 'Pause';

  return (
    <Card
      title="Call audio recording"
      actions={
        <div className={styles.audioBadges}>
          <Badge tone={speakerTone}>{speakerLabel}</Badge>
          <span className={styles.audioTech}>
            {Math.round(audio.sampleRateHz / 1000)} kHz · {audio.codec} · SNR {audio.snrDb} dB
          </span>
        </div>
      }
    >
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          preload="metadata"
          onTimeUpdate={(e) => {
            if (!fallbackClock) onTimeChange(e.currentTarget.currentTime);
          }}
          onEnded={() => {
            onPlayingChange(false);
            onTimeChange(0);
          }}
          aria-hidden="true"
        />
      )}

      <div className={styles.playerControls}>
        <div className={styles.playerButtons}>
          <Button variant="primary" size="sm" onClick={togglePlay} aria-label={isPlaying ? 'Pause audio' : 'Play audio'}>
            {isPlaying ? '❚❚ Pause' : '▶ Play call'}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => seek(currentTime - 5)} aria-label="Rewind 5 seconds">
            -5s
          </Button>
          <Button variant="secondary" size="sm" onClick={() => seek(currentTime + 5)} aria-label="Forward 5 seconds">
            +5s
          </Button>
        </div>

        <div className={styles.playerTime} aria-label="Playback time">
          <strong>{formatTimestamp(currentTime)}</strong>
          <span className={styles.muted}> / {formatTimestamp(durationSec)}</span>
        </div>

        <div className={styles.playerButtons}>
          <Button variant="ghost" size="sm" onClick={cycleSpeed} aria-label="Playback speed" title="Cycle playback speed">
            {speed}×
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Unmute audio' : 'Mute audio'}>
            {muted ? 'Muted' : 'Sound on'}
          </Button>
        </div>
      </div>

      <div className={styles.waveformWrap}>
        <div
          className={styles.waveform}
          role="slider"
          tabIndex={0}
          aria-label="Audio timeline"
          aria-valuemin={0}
          aria-valuemax={durationSec}
          aria-valuenow={Math.round(currentTime)}
          onClick={handleWaveformClick}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') seek(currentTime + 2);
            if (e.key === 'ArrowLeft') seek(currentTime - 2);
            if (e.key === ' ') {
              e.preventDefault();
              togglePlay();
            }
          }}
        >
          {audio.waveform.map((amp, i) => {
            const barPos = (i + 0.5) / audio.waveform.length;
            const played = barPos <= progressRatio;
            const speaker = speakerForBar(segments, i, audio.waveform.length, durationSec);
            return (
              <span
                key={i}
                className={clsx(
                  styles.waveBar,
                  styles[`wave_${speaker}`],
                  played && styles.wavePlayed,
                )}
                style={{ height: `${Math.round(Math.max(12, amp * 100))}%` }}
              />
            );
          })}
          <span className={styles.playhead} style={{ left: `${progressRatio * 100}%` }} aria-hidden="true" />
        </div>

        {flagMarkers.length > 0 && (
          <div className={styles.markerTrack} aria-label="Flagged error timestamps">
            {flagMarkers.map(({ flag, atSec, leftPct }) => (
              <button
                key={flag.id}
                type="button"
                className={clsx(
                  styles.flagMarker,
                  styles[`marker_${flag.status}`],
                  flag.id === activeFlagId && styles.flagMarkerActive,
                )}
                style={{ left: `${leftPct}%` }}
                title={`${formatTimestamp(atSec)} · "${flag.hypothesis}" → "${flag.suggestion}" (${flag.status})`}
                onClick={() => {
                  seek(atSec);
                  onSelectFlag(flag.id);
                }}
              >
                <span className={styles.srOnly}>Jump to flag at {formatTimestamp(atSec)}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={styles.waveLegend}>
        <span className={clsx(styles.waveLegendItem, styles.wlOperator)}>Operator</span>
        <span className={clsx(styles.waveLegendItem, styles.wlClient)}>Client</span>
        <span className={clsx(styles.waveLegendItem, styles.wlFlag)}>Meaning-error flag (click to jump)</span>
        <span className={styles.muted}>Synthetic dual-speaker demo audio · click any transcript timestamp to jump</span>
      </div>
    </Card>
  );
}
