import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { TopBar } from '../../components/layout/TopBar';
import { MetricStrip } from '../../components/shared/MetricStrip';
import { PlaybackBar } from '../../components/shared/PlaybackBar';
import { TerminalLog } from '../../components/shared/TerminalLog';
import { ValidationBanner } from '../../components/shared/ValidationBanner';
import {
  CPU_SHORT_LABELS,
  compareCpuAlgorithms,
  simulateCpu,
  validateCpuInputs,
} from '../../core/cpu/algorithms';
import { CPU_PRESETS } from '../../core/cpu/presets';
import type { CpuAlgorithm, CpuProcessInput, PriorityOrder } from '../../core/cpu/types';
import { usePlayback } from '../../hooks/usePlayback';
import { getProcessColor } from '../../utils/colors';
import { CpuCompareView } from './CpuCompareView';
import { GanttChart } from './GanttChart';
import { ProcessStateDiagram } from './ProcessStateDiagram';
import { ReadyQueueBar } from './ReadyQueueBar';

const ALGORITHMS: CpuAlgorithm[] = ['fcfs', 'sjf', 'srtf', 'priority-np', 'priority-p', 'rr'];

export function CpuModule({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const initialPreset = CPU_PRESETS[0];
  const [selectedPresetId, setSelectedPresetId] = useState<string>(initialPreset.id);
  const [processes, setProcesses] = useState<CpuProcessInput[]>(
    initialPreset.processes.map((p) => ({ ...p }))
  );
  const [algorithm, setAlgorithm] = useState<CpuAlgorithm>(initialPreset.recommendedAlgorithm);
  const [quantum, setQuantum] = useState<number>(initialPreset.quantum);
  const [priorityOrder, setPriorityOrder] = useState<PriorityOrder>(initialPreset.priorityOrder);
  const [viewMode, setViewMode] = useState<'simulate' | 'compare'>('simulate');

  const errors = useMemo(
    () => validateCpuInputs(processes, quantum, algorithm),
    [processes, quantum, algorithm]
  );

  const simulation = useMemo(() => {
    if (errors.length > 0) return null;
    return simulateCpu(processes, algorithm, { quantum, priorityOrder });
  }, [errors, processes, algorithm, quantum, priorityOrder]);

  const comparison = useMemo(() => {
    const compareErrors = validateCpuInputs(processes, Math.max(1, quantum), 'rr');
    if (compareErrors.length > 0) return null;
    return compareCpuAlgorithms(processes, Math.max(1, quantum), priorityOrder);
  }, [processes, quantum, priorityOrder]);

  const playback = usePlayback(
    simulation?.steps.length ?? 1,
    viewMode === 'simulate' && simulation !== null
  );

  const currentStep = simulation?.steps[playback.stepIndex];

  const handleLoadPreset = (presetId: string) => {
    const preset = CPU_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setProcesses(preset.processes.map((p) => ({ ...p })));
    setAlgorithm(preset.recommendedAlgorithm);
    setQuantum(preset.quantum);
    setPriorityOrder(preset.priorityOrder);
  };

  const handleAddProcess = () => {
    const nextNum =
      processes.reduce((max, p) => {
        const m = p.id.match(/\d+/);
        return m ? Math.max(max, Number(m[0])) : max;
      }, processes.length) + 1;
    setProcesses([...processes, { id: `P${nextNum}`, arrivalTime: 0, burstTime: 4, priority: 1 }]);
  };

  const handleUpdateProcess = (
    idx: number,
    field: keyof CpuProcessInput,
    raw: string
  ) => {
    setProcesses((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        if (field === 'id') return { ...row, id: raw };
        const parsed = raw === '' ? 0 : Number(raw);
        return { ...row, [field]: Number.isNaN(parsed) ? 0 : parsed };
      })
    );
  };

  const commandStr =
    algorithm === 'rr'
      ? `run cpu --algo rr --quantum ${quantum} --procs ${processes.length}`
      : `run cpu --algo ${algorithm} --prio ${priorityOrder === 'lower-is-higher' ? 'asc' : 'desc'}`;

  return (
    <>
      <TopBar
        title="CPU Scheduling"
        command={commandStr}
        onOpenMobileMenu={onOpenMobileMenu}
        rightControls={
          <>
            <select
              className="select"
              value={selectedPresetId}
              onChange={(e) => handleLoadPreset(e.target.value)}
              aria-label="Load textbook example"
            >
              {CPU_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  Example: {preset.name}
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

        {/* Algorithm & Policy Controls */}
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
                  {CPU_SHORT_LABELS[algo]}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              {(algorithm === 'rr' || viewMode === 'compare') && (
                <label className="mono" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                  Quantum:
                  <input
                    type="number"
                    min={1}
                    className="input input-compact"
                    value={quantum}
                    onChange={(e) => setQuantum(Number(e.target.value))}
                  />
                </label>
              )}

              {(algorithm === 'priority-np' || algorithm === 'priority-p' || viewMode === 'compare') && (
                <select
                  className="select"
                  value={priorityOrder}
                  onChange={(e) => setPriorityOrder(e.target.value as PriorityOrder)}
                  aria-label="Priority convention"
                >
                  <option value="lower-is-higher">Priority: Lower # = Higher</option>
                  <option value="higher-is-higher">Priority: Higher # = Higher</option>
                </select>
              )}

              <span className="badge badge-accent">Tie-break: Arrival → PID</span>
            </div>
          </div>

          <div className="os-note" style={{ marginTop: 12 }}>
            <strong>Real-world OS note:</strong> Linux&apos;s Completely Fair Scheduler (CFS) / EEVDF and Windows thread schedulers combine dynamic priority boosting with time-sliced preemption inspired by Round Robin and SRTF fairness.
          </div>
        </div>

        <div className="split-grid">
          {/* Left: Editable Process Table */}
          <div className="panel">
            <div className="panel-header">
              <h2 className="panel-title">Process Table</h2>
              <button type="button" className="btn btn-sm" onClick={handleAddProcess}>
                <Plus size={14} /> Add Process
              </button>
            </div>
            <div className="data-table-wrap">
              <table className="data-table mono">
                <thead>
                  <tr>
                    <th>PID</th>
                    <th>Arrival</th>
                    <th>Burst</th>
                    <th>Prio</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {processes.map((proc, idx) => {
                    const color = getProcessColor(proc.id || `P${idx + 1}`);
                    return (
                      <tr key={idx}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span
                              style={{
                                width: 8,
                                height: 18,
                                borderRadius: 2,
                                background: color.solid,
                                flexShrink: 0,
                              }}
                            />
                            <input
                              type="text"
                              className="input"
                              style={{ width: 58, padding: '4px 6px' }}
                              value={proc.id}
                              onChange={(e) => handleUpdateProcess(idx, 'id', e.target.value)}
                              aria-label={`Process ${idx + 1} ID`}
                            />
                          </div>
                        </td>
                        <td>
                          <input
                            type="number"
                            min={0}
                            className="input input-compact"
                            value={proc.arrivalTime}
                            onChange={(e) => handleUpdateProcess(idx, 'arrivalTime', e.target.value)}
                            aria-label={`${proc.id} arrival time`}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={1}
                            className="input input-compact"
                            value={proc.burstTime}
                            onChange={(e) => handleUpdateProcess(idx, 'burstTime', e.target.value)}
                            aria-label={`${proc.id} burst time`}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={0}
                            className="input input-compact"
                            value={proc.priority}
                            onChange={(e) => handleUpdateProcess(idx, 'priority', e.target.value)}
                            aria-label={`${proc.id} priority`}
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            disabled={processes.length <= 1}
                            onClick={() =>
                              setProcesses((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label={`Remove ${proc.id}`}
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

          {/* Right: Visualization */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {viewMode === 'compare' && comparison ? (
              <CpuCompareView rows={comparison} />
            ) : (
              simulation &&
              currentStep && (
                <>
                  <PlaybackBar
                    playback={playback}
                    totalSteps={simulation.steps.length}
                    stepLabel={`t = ${currentStep.time} / ${simulation.makespan}`}
                  />

                  <MetricStrip
                    items={[
                      {
                        label: 'Avg Waiting Time',
                        value: `${simulation.avgWaitingTime.toFixed(2)} u`,
                        tone: 'accent',
                      },
                      {
                        label: 'Avg Turnaround',
                        value: `${simulation.avgTurnaroundTime.toFixed(2)} u`,
                      },
                      {
                        label: 'Avg Response',
                        value: `${simulation.avgResponseTime.toFixed(2)} u`,
                      },
                      {
                        label: 'Context Switches',
                        value: `${simulation.contextSwitches}`,
                        tone: 'amber',
                      },
                      {
                        label: 'CPU Utilization',
                        value: `${simulation.cpuUtilization.toFixed(1)}%`,
                        barPercent: simulation.cpuUtilization,
                        tone: 'emerald',
                      },
                      {
                        label: 'Throughput',
                        value: `${simulation.throughput.toFixed(3)} /u`,
                      },
                    ]}
                  />

                  <GanttChart
                    segments={currentStep.ganttSoFar}
                    totalMakespan={simulation.makespan}
                    currentTime={currentStep.time}
                  />

                  <ReadyQueueBar
                    running={currentStep.running}
                    readyQueue={currentStep.readyQueue}
                    remainingByPid={currentStep.remainingByPid}
                    time={currentStep.time}
                  />

                  <ProcessStateDiagram
                    processStates={currentStep.processStates}
                    remainingByPid={currentStep.remainingByPid}
                  />
                </>
              )
            )}
          </div>
        </div>

        {viewMode === 'simulate' && simulation && currentStep && (
          <>
            <div className="panel">
              <div className="panel-header">
                <h2 className="panel-title">Process Metrics Table</h2>
                <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                  Context switches count direct non-idle process-to-process transitions on CPU
                </span>
              </div>
              <div className="data-table-wrap">
                <table className="data-table mono">
                  <thead>
                    <tr>
                      <th>PID</th>
                      <th>Arrival</th>
                      <th>Burst</th>
                      <th>Prio</th>
                      <th>First Run</th>
                      <th>Completion</th>
                      <th>Turnaround (CT-AT)</th>
                      <th>Waiting (TAT-BT)</th>
                      <th>Response</th>
                    </tr>
                  </thead>
                  <tbody>
                    {simulation.processResults.map((r) => (
                      <tr
                        key={r.id}
                        className={currentStep.running === r.id ? 'row-highlight' : ''}
                      >
                        <td style={{ fontWeight: 700, color: getProcessColor(r.id).solid }}>
                          {r.id}
                        </td>
                        <td>{r.arrivalTime}</td>
                        <td>{r.burstTime}</td>
                        <td>{r.priority}</td>
                        <td>{r.firstStartTime}</td>
                        <td>{r.completionTime}</td>
                        <td>{r.turnaroundTime}</td>
                        <td>{r.waitingTime}</td>
                        <td>{r.responseTime}</td>
                      </tr>
                    ))}
                    <tr style={{ background: 'var(--bg-elevated)', fontWeight: 700 }}>
                      <td colSpan={6}>AVERAGE</td>
                      <td>{simulation.avgTurnaroundTime.toFixed(2)}</td>
                      <td>{simulation.avgWaitingTime.toFixed(2)}</td>
                      <td>{simulation.avgResponseTime.toFixed(2)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <TerminalLog
              command={commandStr}
              entries={simulation.steps.map((s) => ({
                label: `t=${s.time}`,
                reason: s.reason,
              }))}
              currentIndex={playback.stepIndex}
              onSelectStep={(idx) => {
                playback.pause();
                playback.setStepIndex(idx);
              }}
            />
          </>
        )}
      </div>
    </>
  );
}
