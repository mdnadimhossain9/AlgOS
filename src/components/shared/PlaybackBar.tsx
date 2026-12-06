import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import type { PlaybackControls } from '../../hooks/usePlayback';

interface PlaybackBarProps {
  playback: PlaybackControls;
  totalSteps: number;
  stepLabel?: string;
}

export function PlaybackBar({ playback, totalSteps, stepLabel }: PlaybackBarProps) {
  const maxIndex = Math.max(0, totalSteps - 1);
  const disabled = totalSteps <= 1;

  return (
    <div className="playback-bar">
      <div className="playback-buttons">
        <button
          type="button"
          className="btn btn-sm"
          onClick={playback.first}
          disabled={disabled || playback.stepIndex === 0}
          title="First step"
          aria-label="First step"
        >
          <SkipBack size={14} />
        </button>
        <button
          type="button"
          className="btn btn-sm"
          onClick={playback.prev}
          disabled={disabled || playback.stepIndex === 0}
          title="Previous step (Left Arrow)"
          aria-label="Previous step"
        >
          <ChevronLeft size={14} />
          Back
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={playback.playPause}
          disabled={disabled}
          title="Play / Pause (Space)"
        >
          {playback.isPlaying ? <Pause size={14} /> : <Play size={14} />}
          {playback.isPlaying ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          className="btn btn-sm"
          onClick={playback.next}
          disabled={disabled || playback.stepIndex >= maxIndex}
          title="Next step (Right Arrow)"
          aria-label="Next step"
        >
          Next
          <ChevronRight size={14} />
        </button>
        <button
          type="button"
          className="btn btn-sm"
          onClick={playback.last}
          disabled={disabled || playback.stepIndex >= maxIndex}
          title="Jump to final state"
          aria-label="Last step"
        >
          <SkipForward size={14} />
        </button>
      </div>

      <div className="playback-scrubber">
        <span className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)', minWidth: 88 }}>
          {stepLabel ?? `Step ${playback.stepIndex + 1}/${Math.max(1, totalSteps)}`}
        </span>
        <input
          type="range"
          className="playback-range"
          min={0}
          max={maxIndex}
          value={playback.stepIndex}
          disabled={disabled}
          onChange={(e) => {
            playback.pause();
            playback.setStepIndex(Number(e.target.value));
          }}
          aria-label="Step scrubber"
        />
      </div>

      <div className="playback-speed">
        <span>Speed</span>
        <select
          className="select"
          style={{ padding: '4px 7px', fontSize: 11.5 }}
          value={playback.speedMs}
          onChange={(e) => playback.setSpeedMs(Number(e.target.value))}
          aria-label="Playback speed"
        >
          <option value={1200}>0.5x</option>
          <option value={650}>1x</option>
          <option value={350}>2x</option>
          <option value={160}>4x</option>
        </select>
      </div>
    </div>
  );
}
