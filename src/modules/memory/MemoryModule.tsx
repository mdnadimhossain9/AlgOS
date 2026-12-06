import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { TopBar } from '../../components/layout/TopBar';
import { MetricStrip } from '../../components/shared/MetricStrip';
import { PlaybackBar } from '../../components/shared/PlaybackBar';
import { TerminalLog } from '../../components/shared/TerminalLog';
import { ValidationBanner } from '../../components/shared/ValidationBanner';
import {
  MEMORY_ALGORITHM_LABELS,
  compareMemoryAlgorithms,
  formatHexAddr,
  simulateMemory,
  validateMemoryInputs,
} from '../../core/memory/algorithms';
import { MEMORY_PRESETS } from '../../core/memory/presets';
import type {
  MemoryAlgorithm,
  MemoryBlockInput,
  MemoryMode,
  MemoryRequestInput,
} from '../../core/memory/types';
import { usePlayback } from '../../hooks/usePlayback';
import { getProcessColor } from '../../utils/colors';
import { MemoryCompareView } from './MemoryCompareView';
import { MemoryMap } from './MemoryMap';

const ALGORITHMS: MemoryAlgorithm[] = ['first-fit', 'best-fit', 'worst-fit'];

export function MemoryModule({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const initial = MEMORY_PRESETS[0];
  const [presetId, setPresetId] = useState(initial.id);
  const [algorithm, setAlgorithm] = useState<MemoryAlgorithm>('first-fit');
  const [mode, setMode] = useState<MemoryMode>(initial.mode);
  const [blocks, setBlocks] = useState<MemoryBlockInput[]>(initial.blocks.map((b) => ({ ...b })));
  const [requests, setRequests] = useState<MemoryRequestInput[]>(
    initial.requests.map((r) => ({ ...r }))
  );
  const [viewMode, setViewMode] = useState<'simulate' | 'compare'>('simulate');

  const errors = useMemo(() => validateMemoryInputs(blocks, requests), [blocks, requests]);

  const simulation = useMemo(() => {
    if (errors.length > 0) return null;
    return simulateMemory(blocks, requests, algorithm, mode);
  }, [errors, blocks, requests, algorithm, mode]);

  const comparison = useMemo(() => {
    if (errors.length > 0) return null;
    return compareMemoryAlgorithms(blocks, requests, mode);
  }, [errors, blocks, requests, mode]);

  const playback = usePlayback(
    simulation?.steps.length ?? 1,
    viewMode === 'simulate' && simulation !== null
  );

  const currentStep = simulation?.steps[playback.stepIndex];

  const handleLoadPreset = (id: string) => {
    const p = MEMORY_PRESETS.find((item) => item.id === id);
    if (!p) return;
    setPresetId(p.id);
    setMode(p.mode);
    setBlocks(p.blocks.map((b) => ({ ...b })));
    setRequests(p.requests.map((r) => ({ ...r })));
  };

  const commandStr = `run mem --algo ${algorithm} --mode ${mode} --blocks ${blocks.length}`;

  return (
    <>
      <TopBar
        title="Contiguous Memory Allocation"
        command={commandStr}
        onOpenMobileMenu={onOpenMobileMenu}
        rightControls={
          <>
            <select
              className="select"
              value={presetId}
              onChange={(e) => handleLoadPreset(e.target.value)}
              aria-label="Load memory example"
            >
              {MEMORY_PRESETS.map((p) => (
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
                Compare All 3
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
                  {MEMORY_ALGORITHM_LABELS[algo]}
                </button>
              ))}
            </div>

            <div className="segmented">
              <button
                type="button"
                className={`segmented-btn ${mode === 'fixed' ? 'active' : ''}`}
                onClick={() => setMode('fixed')}
              >
                Fixed Partitions
              </button>
              <button
                type="button"
                className={`segmented-btn ${mode === 'dynamic' ? 'active' : ''}`}
                onClick={() => setMode('dynamic')}
              >
                Dynamic Partitions
              </button>
            </div>
          </div>

          <div className="os-note" style={{ marginTop: 12 }}>
            <strong>Partition Mode:</strong>{' '}
            {mode === 'fixed'
              ? 'Fixed Partitions keep each block whole; unused space inside an allocated block becomes Internal Fragmentation.'
              : 'Dynamic Partitions split a free hole into [Allocated] + [Remaining Free Hole] with 0 Internal Fragmentation.'}
          </div>
        </div>

        <div className="split-grid">
          {/* Left: Blocks & Requests Inputs */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="panel">
              <div className="panel-header">
                <h2 className="panel-title">Memory Partitions / Holes (KB)</h2>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    setBlocks([...blocks, { id: `B${blocks.length + 1}`, size: 256 }])
                  }
                >
                  <Plus size={14} /> Add Block
                </button>
              </div>
              <div className="data-table-wrap">
                <table className="data-table mono">
                  <thead>
                    <tr>
                      <th>Block</th>
                      <th>Size (KB)</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {blocks.map((b, i) => (
                      <tr key={i}>
                        <td>
                          <input
                            type="text"
                            className="input"
                            style={{ width: 72, padding: '4px 6px' }}
                            value={b.id}
                            onChange={(e) =>
                              setBlocks((prev) =>
                                prev.map((row, idx) =>
                                  idx === i ? { ...row, id: e.target.value } : row
                                )
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={1}
                            className="input input-compact"
                            style={{ width: 92 }}
                            value={b.size}
                            onChange={(e) =>
                              setBlocks((prev) =>
                                prev.map((row, idx) =>
                                  idx === i ? { ...row, size: Number(e.target.value) } : row
                                )
                              )
                            }
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            disabled={blocks.length <= 1}
                            onClick={() => setBlocks((prev) => prev.filter((_, idx) => idx !== i))}
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="panel">
              <div className="panel-header">
                <h2 className="panel-title">Process Requests (KB)</h2>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    setRequests([
                      ...requests,
                      { id: `P${requests.length + 1}`, size: 128 },
                    ])
                  }
                >
                  <Plus size={14} /> Add Request
                </button>
              </div>
              <div className="data-table-wrap">
                <table className="data-table mono">
                  <thead>
                    <tr>
                      <th>PID</th>
                      <th>Size (KB)</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((r, i) => {
                      const color = getProcessColor(r.id || `P${i + 1}`);
                      return (
                        <tr key={i}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span
                                style={{
                                  width: 8,
                                  height: 18,
                                  borderRadius: 2,
                                  background: color.solid,
                                }}
                              />
                              <input
                                type="text"
                                className="input"
                                style={{ width: 64, padding: '4px 6px' }}
                                value={r.id}
                                onChange={(e) =>
                                  setRequests((prev) =>
                                    prev.map((row, idx) =>
                                      idx === i ? { ...row, id: e.target.value } : row
                                    )
                                  )
                                }
                              />
                            </div>
                          </td>
                          <td>
                            <input
                              type="number"
                              min={1}
                              className="input input-compact"
                              style={{ width: 92 }}
                              value={r.size}
                              onChange={(e) =>
                                setRequests((prev) =>
                                  prev.map((row, idx) =>
                                    idx === i ? { ...row, size: Number(e.target.value) } : row
                                  )
                                )
                              }
                            />
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              disabled={requests.length <= 1}
                              onClick={() =>
                                setRequests((prev) => prev.filter((_, idx) => idx !== i))
                              }
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right: Visualization */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {viewMode === 'compare' && comparison ? (
              <MemoryCompareView
                rows={comparison}
                blocks={blocks}
                requests={requests}
                mode={mode}
              />
            ) : (
              simulation &&
              currentStep && (
                <>
                  <PlaybackBar
                    playback={playback}
                    totalSteps={simulation.steps.length}
                    stepLabel={
                      currentStep.requestId
                        ? `Request ${currentStep.requestId} (${playback.stepIndex}/${simulation.steps.length - 1})`
                        : `Initial State (0/${simulation.steps.length - 1})`
                    }
                  />

                  <MetricStrip
                    items={[
                      {
                        label: 'Placed / Total',
                        value: `${simulation.allocatedCount}/${requests.length}`,
                        tone: simulation.failedCount === 0 ? 'emerald' : 'amber',
                      },
                      {
                        label: 'Internal Frag',
                        value: `${simulation.internalFragmentation} KB`,
                        tone: simulation.internalFragmentation > 0 ? 'amber' : 'emerald',
                      },
                      {
                        label: 'External Frag',
                        value: `${simulation.externalFragmentation} KB`,
                        tone: simulation.externalFragmentation > 0 ? 'rose' : 'emerald',
                      },
                      {
                        label: 'Total Free Space',
                        value: `${simulation.totalFreeSpace} KB`,
                      },
                      {
                        label: 'Utilization',
                        value: `${simulation.utilizationPercent.toFixed(1)}%`,
                        barPercent: simulation.utilizationPercent,
                        tone: 'accent',
                      },
                    ]}
                  />

                  <MemoryMap
                    segments={currentStep.segments}
                    totalMemory={simulation.totalMemory}
                    highlightBlockId={currentStep.chosenBlockId}
                  />

                  <div className="panel">
                    <div className="panel-header">
                      <h2 className="panel-title">Allocation Decisions</h2>
                    </div>
                    <div className="data-table-wrap">
                      <table className="data-table mono">
                        <thead>
                          <tr>
                            <th>Process</th>
                            <th>Req Size</th>
                            <th>Status</th>
                            <th>Block</th>
                            <th>Address Range</th>
                            <th>Int. Frag</th>
                          </tr>
                        </thead>
                        <tbody>
                          {simulation.placements.map((p, idx) => (
                            <tr
                              key={p.requestId}
                              className={
                                playback.stepIndex === idx + 1 ? 'row-highlight' : ''
                              }
                            >
                              <td style={{ fontWeight: 700, color: getProcessColor(p.requestId).solid }}>
                                {p.requestId}
                              </td>
                              <td>{p.requestSize} KB</td>
                              <td>
                                <span
                                  className={`badge ${
                                    p.allocated ? 'badge-emerald' : 'badge-rose'
                                  }`}
                                >
                                  {p.allocated ? 'ALLOCATED' : 'REJECTED'}
                                </span>
                              </td>
                              <td>{p.blockId ?? '—'}</td>
                              <td>
                                {p.startAddr !== null && p.endAddr !== null
                                  ? `${formatHexAddr(p.startAddr)}–${formatHexAddr(p.endAddr)}`
                                  : '—'}
                              </td>
                              <td>{p.internalFragmentation} KB</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )
            )}
          </div>
        </div>

        {viewMode === 'simulate' && simulation && (
          <TerminalLog
            command={commandStr}
            entries={simulation.steps.map((s) => ({
              label: s.requestId ?? 'INIT',
              reason: s.reason,
            }))}
            currentIndex={playback.stepIndex}
            onSelectStep={(idx) => {
              playback.pause();
              playback.setStepIndex(idx);
            }}
          />
        )}
      </div>
    </>
  );
}
