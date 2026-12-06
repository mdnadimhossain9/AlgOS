import { useMemo, useState } from 'react';
import { TopBar } from '../../components/layout/TopBar';
import { MetricStrip } from '../../components/shared/MetricStrip';
import { PlaybackBar } from '../../components/shared/PlaybackBar';
import { TerminalLog } from '../../components/shared/TerminalLog';
import { ValidationBanner } from '../../components/shared/ValidationBanner';
import {
  PAGING_ALGORITHM_LABELS,
  comparePagingAlgorithms,
  parseReferenceString,
  runBeladyDemo,
  simulatePaging,
  validatePagingInputs,
} from '../../core/paging/algorithms';
import { PAGING_PRESETS } from '../../core/paging/presets';
import type { PagingAlgorithm } from '../../core/paging/types';
import { usePlayback } from '../../hooks/usePlayback';
import { FrameGrid } from './FrameGrid';
import { PagingCompareView } from './PagingCompareView';

const ALGORITHMS: PagingAlgorithm[] = ['fifo', 'lru', 'optimal'];

export function PagingModule({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const initial = PAGING_PRESETS[0];
  const [presetId, setPresetId] = useState(initial.id);
  const [algorithm, setAlgorithm] = useState<PagingAlgorithm>('fifo');
  const [frameCount, setFrameCount] = useState<number>(initial.frameCount);
  const [refText, setRefText] = useState<string>(initial.referenceString.join(' '));
  const [viewMode, setViewMode] = useState<'simulate' | 'compare'>('simulate');

  const parsed = useMemo(() => parseReferenceString(refText), [refText]);

  const errors = useMemo(() => {
    const list: string[] = [];
    if (parsed.error) list.push(parsed.error);
    list.push(...validatePagingInputs(parsed.pages, frameCount));
    return list;
  }, [parsed, frameCount]);

  const simulation = useMemo(() => {
    if (errors.length > 0) return null;
    return simulatePaging(parsed.pages, frameCount, algorithm);
  }, [errors, parsed.pages, frameCount, algorithm]);

  const comparison = useMemo(() => {
    if (errors.length > 0) return null;
    return comparePagingAlgorithms(parsed.pages, frameCount);
  }, [errors, parsed.pages, frameCount]);

  const belady = useMemo(() => runBeladyDemo(), []);

  const playback = usePlayback(
    simulation?.steps.length ?? 1,
    viewMode === 'simulate' && simulation !== null
  );

  const currentStep = simulation?.steps[playback.stepIndex];

  const handleLoadPreset = (id: string) => {
    const p = PAGING_PRESETS.find((item) => item.id === id);
    if (!p) return;
    setPresetId(p.id);
    setFrameCount(p.frameCount);
    setRefText(p.referenceString.join(' '));
  };

  const commandStr = `run paging --algo ${algorithm} --frames ${frameCount} --len ${parsed.pages.length}`;

  return (
    <>
      <TopBar
        title="Page Replacement"
        command={commandStr}
        onOpenMobileMenu={onOpenMobileMenu}
        rightControls={
          <>
            <select
              className="select"
              value={presetId}
              onChange={(e) => handleLoadPreset(e.target.value)}
              aria-label="Load paging example"
            >
              {PAGING_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  Example: {p.name}
                </option>
              ))}
            </select>

            <div className="segmented">
              <button
                type="button"
                className={`segmented-btn ${viewMode === 'simulate' ? 'active' : ''}`}
                onClick={() => setViewMode('simulate')}
              >
                Simulate
              </button>
              <button
                type="button"
                className={`segmented-btn ${viewMode === 'compare' ? 'active' : ''}`}
                onClick={() => setViewMode('compare')}
              >
                Compare &amp; Belady
              </button>
            </div>
          </>
        }
      />

      <div className="content-body">
        <ValidationBanner errors={errors} />

        <div className="panel">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
            <div className="algo-tabs">
              {ALGORITHMS.map((algo) => (
                <button
                  key={algo}
                  type="button"
                  className={`algo-tab ${algorithm === algo ? 'active' : ''}`}
                  onClick={() => setAlgorithm(algo)}
                >
                  {PAGING_ALGORITHM_LABELS[algo]}
                </button>
              ))}
            </div>

            <label className="mono" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
              Frames (1–16):
              <input
                type="number"
                min={1}
                max={16}
                className="input input-compact"
                value={frameCount}
                onChange={(e) => setFrameCount(Number(e.target.value))}
              />
            </label>
          </div>

          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              Reference String (space or comma separated integers):
            </label>
            <input
              type="text"
              className="input"
              style={{ width: '100%' }}
              value={refText}
              onChange={(e) => setRefText(e.target.value)}
              placeholder="e.g. 7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1"
            />
          </div>
        </div>

        {viewMode === 'compare' && comparison ? (
          <PagingCompareView rows={comparison} belady={belady} />
        ) : (
          simulation &&
          currentStep && (
            <>
              <PlaybackBar
                playback={playback}
                totalSteps={simulation.steps.length}
                stepLabel={
                  currentStep.page !== null
                    ? `Access #${playback.stepIndex + 1} (Page ${currentStep.page})`
                    : 'Empty String'
                }
              />

              <MetricStrip
                items={[
                  { label: 'Page Faults', value: `${simulation.pageFaults}`, tone: 'rose' },
                  { label: 'Page Hits', value: `${simulation.pageHits}`, tone: 'emerald' },
                  {
                    label: 'Fault Rate',
                    value: `${simulation.faultRate.toFixed(1)}%`,
                    barPercent: simulation.faultRate,
                    tone: 'rose',
                  },
                  {
                    label: 'Hit Ratio',
                    value: `${simulation.hitRatio.toFixed(1)}%`,
                    barPercent: simulation.hitRatio,
                    tone: 'emerald',
                  },
                ]}
              />

              <FrameGrid
                referenceString={simulation.referenceString}
                steps={simulation.steps}
                currentIndex={playback.stepIndex}
                frameCount={simulation.frameCount}
              />

              {/* Context insight for LRU recency or Optimal lookahead */}
              {simulation.referenceString.length > 0 && (
                <div className="panel">
                  <div className="panel-header">
                    <h2 className="panel-title">
                      {algorithm === 'lru'
                        ? 'LRU Recency Order (Most Recent → Least Recent)'
                        : algorithm === 'optimal'
                          ? 'Optimal Future Lookahead (Next Reference Index)'
                          : 'FIFO Replacement Queue Order'}
                    </h2>
                  </div>

                  {algorithm === 'lru' && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                      {currentStep.lruOrder.map((pg, idx) => (
                        <span
                          key={`${pg}-${idx}`}
                          className={`badge ${
                            idx === currentStep.lruOrder.length - 1
                              ? 'badge-amber'
                              : 'badge-accent'
                          }`}
                        >
                          {idx === 0 ? 'MRU: ' : idx === currentStep.lruOrder.length - 1 ? 'LRU Victim Next: ' : ''}
                          Page {pg}
                        </span>
                      ))}
                    </div>
                  )}

                  {algorithm === 'optimal' && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {Object.entries(currentStep.optimalNextUse).map(([pg, nextIdx]) => (
                        <span
                          key={pg}
                          className={`badge ${nextIdx === null ? 'badge-rose' : 'badge-accent'}`}
                        >
                          Page {pg} →{' '}
                          {nextIdx === null ? 'never used again' : `next @ step ${nextIdx + 1}`}
                        </span>
                      ))}
                    </div>
                  )}

                  {algorithm === 'fifo' && (
                    <div className="os-note">
                      FIFO replaces the page that entered memory earliest, regardless of how frequently or recently it was accessed. Switch to <strong>Compare &amp; Belady</strong> to see Belady&apos;s anomaly live.
                    </div>
                  )}
                </div>
              )}

              <TerminalLog
                command={commandStr}
                entries={simulation.steps.map((s) => ({
                  label: s.page === null ? 'EMPTY' : `p=${s.page}`,
                  reason: s.reason,
                }))}
                currentIndex={playback.stepIndex}
                onSelectStep={(idx) => {
                  playback.pause();
                  playback.setStepIndex(idx);
                }}
              />
            </>
          )
        )}
      </div>
    </>
  );
}
