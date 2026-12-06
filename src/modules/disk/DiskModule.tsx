import { useMemo, useState } from 'react';
import { TopBar } from '../../components/layout/TopBar';
import { MetricStrip } from '../../components/shared/MetricStrip';
import { PlaybackBar } from '../../components/shared/PlaybackBar';
import { TerminalLog } from '../../components/shared/TerminalLog';
import { ValidationBanner } from '../../components/shared/ValidationBanner';
import {
  compareDiskAlgorithms,
  parseDiskRequests,
  simulateDisk,
  validateDiskInputs,
} from '../../core/disk/algorithms';
import { DISK_PRESETS } from '../../core/disk/presets';
import type { DiskAlgorithm, DiskDirection } from '../../core/disk/types';
import { usePlayback } from '../../hooks/usePlayback';
import { DiskCompareView } from './DiskCompareView';
import { TrackVisualizer } from './TrackVisualizer';

const ALGORITHMS: DiskAlgorithm[] = ['fcfs', 'sstf', 'scan', 'c-scan', 'look', 'c-look'];

export function DiskModule({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const initial = DISK_PRESETS[0];
  const [presetId, setPresetId] = useState(initial.id);
  const [algorithm, setAlgorithm] = useState<DiskAlgorithm>('scan');
  const [reqText, setReqText] = useState(initial.requests.join(' '));
  const [initialHead, setInitialHead] = useState(initial.initialHead);
  const [maxCylinder, setMaxCylinder] = useState(initial.maxCylinder);
  const [direction, setDirection] = useState<DiskDirection>(initial.direction);
  const [seekTimePerCyl, setSeekTimePerCyl] = useState(initial.seekTimePerCylinder);
  const [countReturnSweep, setCountReturnSweep] = useState(true);
  const [viewMode, setViewMode] = useState<'simulate' | 'compare'>('simulate');

  const parsed = useMemo(() => parseDiskRequests(reqText), [reqText]);

  const errors = useMemo(() => {
    const list: string[] = [];
    if (parsed.error) list.push(parsed.error);
    else list.push(...validateDiskInputs(parsed.requests, initialHead, maxCylinder, seekTimePerCyl));
    return list;
  }, [parsed, initialHead, maxCylinder, seekTimePerCyl]);

  const simulation = useMemo(() => {
    if (errors.length > 0) return null;
    return simulateDisk(parsed.requests, algorithm, {
      initialHead,
      maxCylinder,
      direction,
      seekTimePerCylinder: seekTimePerCyl,
      countReturnSweep,
    });
  }, [errors, parsed.requests, algorithm, initialHead, maxCylinder, direction, seekTimePerCyl, countReturnSweep]);

  const comparison = useMemo(() => {
    if (errors.length > 0) return null;
    return compareDiskAlgorithms(parsed.requests, {
      initialHead,
      maxCylinder,
      direction,
      seekTimePerCylinder: seekTimePerCyl,
      countReturnSweep,
    });
  }, [errors, parsed.requests, initialHead, maxCylinder, direction, seekTimePerCyl, countReturnSweep]);

  const playback = usePlayback(
    simulation?.steps.length ?? 1,
    viewMode === 'simulate' && simulation !== null
  );

  const currentStep = simulation?.steps[playback.stepIndex];

  const handleLoadPreset = (id: string) => {
    const p = DISK_PRESETS.find((item) => item.id === id);
    if (!p) return;
    setPresetId(p.id);
    setReqText(p.requests.join(' '));
    setInitialHead(p.initialHead);
    setMaxCylinder(p.maxCylinder);
    setDirection(p.direction);
    setSeekTimePerCyl(p.seekTimePerCylinder);
  };

  const commandStr = `run disk --algo ${algorithm} --head ${initialHead} --dir ${direction}`;

  return (
    <>
      <TopBar
        title="Disk Scheduling"
        command={commandStr}
        onOpenMobileMenu={onOpenMobileMenu}
        rightControls={
          <>
            <select
              className="select"
              value={presetId}
              onChange={(e) => handleLoadPreset(e.target.value)}
              aria-label="Load disk example"
            >
              {DISK_PRESETS.map((p) => (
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
                Compare All 6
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
                  {algo.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="segmented">
              <button
                type="button"
                className={`segmented-btn ${direction === 'up' ? 'active' : ''}`}
                onClick={() => setDirection('up')}
              >
                Dir: Up (→ {maxCylinder})
              </button>
              <button
                type="button"
                className={`segmented-btn ${direction === 'down' ? 'active' : ''}`}
                onClick={() => setDirection('down')}
              >
                Dir: Down (→ 0)
              </button>
            </div>
          </div>

          <div
            style={{
              marginTop: 12,
              display: 'grid',
              gridTemplateColumns: 'minmax(220px, 2fr) repeat(3, minmax(110px, 0.8fr)) auto',
              gap: 10,
              alignItems: 'end',
            }}
          >
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Cylinder Requests
              </span>
              <input
                type="text"
                className="input"
                value={reqText}
                onChange={(e) => setReqText(e.target.value)}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Initial Head
              </span>
              <input
                type="number"
                min={0}
                max={maxCylinder}
                className="input"
                value={initialHead}
                onChange={(e) => setInitialHead(Number(e.target.value))}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Max Cylinder
              </span>
              <input
                type="number"
                min={1}
                className="input"
                value={maxCylinder}
                onChange={(e) => setMaxCylinder(Number(e.target.value))}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Seek (ms/cyl)
              </span>
              <input
                type="number"
                min={0.1}
                step={0.1}
                className="input"
                value={seekTimePerCyl}
                onChange={(e) => setSeekTimePerCyl(Number(e.target.value))}
              />
            </label>

            <label
              className="mono"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 11.5,
                paddingBottom: 6,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={countReturnSweep}
                onChange={(e) => setCountReturnSweep(e.target.checked)}
              />
              Count C-SCAN/C-LOOK return
            </label>
          </div>

          <div className="os-note" style={{ marginTop: 12 }}>
            <strong>Real-world OS note:</strong> Linux block-layer I/O schedulers like{' '}
            <span className="mono">mq-deadline</span> and <span className="mono">BFQ</span>{' '}
            use elevator sweeps descended from SCAN and LOOK to prevent starvation and minimize seek latency.
          </div>
        </div>

        {viewMode === 'compare' && comparison ? (
          <DiskCompareView rows={comparison} />
        ) : (
          simulation &&
          currentStep && (
            <>
              <PlaybackBar
                playback={playback}
                totalSteps={simulation.steps.length}
                stepLabel={`Hop ${playback.stepIndex}/${simulation.steps.length - 1}`}
              />

              <MetricStrip
                items={[
                  {
                    label: 'Movement So Far',
                    value: `${currentStep.cumulativeMovement} cyl`,
                    tone: 'accent',
                  },
                  {
                    label: 'Total Head Movement',
                    value: `${simulation.totalHeadMovement} cyl`,
                    tone: 'emerald',
                  },
                  {
                    label: 'Estimated Seek Time',
                    value: `${simulation.estimatedSeekTimeMs.toFixed(2)} ms`,
                  },
                  {
                    label: 'Serve Order',
                    value: `${simulation.serveSequence.length} requests`,
                  },
                ]}
              />

              <TrackVisualizer
                steps={simulation.steps}
                currentIndex={playback.stepIndex}
                maxCylinder={simulation.maxCylinder}
                requests={simulation.requests}
              />

              <div className="panel">
                <div className="panel-header">
                  <h2 className="panel-title">Serve Sequence</h2>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                  <span className="badge badge-accent">Head {simulation.initialHead}</span>
                  {simulation.serveSequence.map((cyl, idx) => (
                    <span key={`${cyl}-${idx}`} className="mono" style={{ fontSize: 12.5 }}>
                      → <strong>{cyl}</strong>
                    </span>
                  ))}
                </div>
              </div>

              <TerminalLog
                command={commandStr}
                entries={simulation.steps.map((s) => ({
                  label: s.stepIndex === 0 ? 'START' : `→ ${s.to}`,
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
