import { useMemo, useState } from 'react';
import { TopBar } from '../../components/layout/TopBar';
import { MetricStrip } from '../../components/shared/MetricStrip';
import { PlaybackBar } from '../../components/shared/PlaybackBar';
import { TerminalLog } from '../../components/shared/TerminalLog';
import { ValidationBanner } from '../../components/shared/ValidationBanner';
import {
  computeNeed,
  runSafetyCheck,
  validateBankerState,
} from '../../core/banker/algorithms';
import { BANKER_PRESETS } from '../../core/banker/presets';
import type { BankerState } from '../../core/banker/types';
import { usePlayback } from '../../hooks/usePlayback';
import { MatrixTables } from './MatrixTables';
import { ResourceRequestForm } from './ResourceRequestForm';
import { SafetyStepper } from './SafetyStepper';

function cloneState(s: BankerState): BankerState {
  return {
    processNames: [...s.processNames],
    resourceNames: [...s.resourceNames],
    allocation: s.allocation.map((r) => [...r]),
    max: s.max.map((r) => [...r]),
    available: [...s.available],
  };
}

export function BankerModule({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const initial = BANKER_PRESETS[0];
  const [presetId, setPresetId] = useState(initial.id);
  const [state, setState] = useState<BankerState>(() => cloneState(initial.state));

  const errors = useMemo(() => validateBankerState(state), [state]);
  const needMatrix = useMemo(() => computeNeed(state.max, state.allocation), [state]);

  const safety = useMemo(() => {
    if (errors.length > 0) return null;
    return runSafetyCheck(state);
  }, [errors, state]);

  const playback = usePlayback(safety?.steps.length ?? 1, safety !== null);
  const currentStep = safety?.steps[playback.stepIndex];

  const activePreset = BANKER_PRESETS.find((p) => p.id === presetId) ?? BANKER_PRESETS[0];

  const handleLoadPreset = (id: string) => {
    const p = BANKER_PRESETS.find((item) => item.id === id);
    if (!p) return;
    setPresetId(p.id);
    setState(cloneState(p.state));
  };

  const handleResize = (newProcs: number, newRes: number) => {
    const pCount = Math.max(1, Math.min(8, newProcs));
    const rCount = Math.max(1, Math.min(6, newRes));
    const defaultResNames = ['A', 'B', 'C', 'D', 'E', 'F'];

    setState((prev) => ({
      processNames: Array.from({ length: pCount }, (_, i) => prev.processNames[i] ?? `P${i}`),
      resourceNames: Array.from(
        { length: rCount },
        (_, j) => prev.resourceNames[j] ?? defaultResNames[j] ?? `R${j}`
      ),
      allocation: Array.from({ length: pCount }, (_, i) =>
        Array.from({ length: rCount }, (_, j) => prev.allocation[i]?.[j] ?? 0)
      ),
      max: Array.from({ length: pCount }, (_, i) =>
        Array.from({ length: rCount }, (_, j) => prev.max[i]?.[j] ?? 1)
      ),
      available: Array.from({ length: rCount }, (_, j) => prev.available[j] ?? 1),
    }));
  };

  const handleMatrixCell = (
    matrix: 'allocation' | 'max',
    procIdx: number,
    resIdx: number,
    val: number
  ) => {
    setState((prev) => {
      const next = cloneState(prev);
      next[matrix][procIdx][resIdx] = val;
      return next;
    });
  };

  const handleAvailableCell = (resIdx: number, val: number) => {
    setState((prev) => {
      const next = cloneState(prev);
      next.available[resIdx] = val;
      return next;
    });
  };

  const commandStr = `run banker --procs ${state.processNames.length} --res ${state.resourceNames.length}`;

  return (
    <>
      <TopBar
        title="Banker's Algorithm (Deadlock Avoidance)"
        command={commandStr}
        onOpenMobileMenu={onOpenMobileMenu}
        rightControls={
          <>
            <select
              className="select"
              value={presetId}
              onChange={(e) => handleLoadPreset(e.target.value)}
              aria-label="Load Banker's example"
            >
              {BANKER_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  Example: {p.name}
                </option>
              ))}
            </select>
          </>
        }
      />

      <div className="content-body">
        <ValidationBanner errors={errors} />

        <div className="panel">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
              <label className="mono" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                Processes (1–8):
                <input
                  type="number"
                  min={1}
                  max={8}
                  className="input input-compact"
                  value={state.processNames.length}
                  onChange={(e) =>
                    handleResize(Number(e.target.value), state.resourceNames.length)
                  }
                />
              </label>

              <label className="mono" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                Resources (1–6):
                <input
                  type="number"
                  min={1}
                  max={6}
                  className="input input-compact"
                  value={state.resourceNames.length}
                  onChange={(e) =>
                    handleResize(state.processNames.length, Number(e.target.value))
                  }
                />
              </label>
            </div>

            <span className="badge badge-accent">Safety Check + Request Verification</span>
          </div>
        </div>

        <MatrixTables
          state={state}
          need={needMatrix}
          activeProcessIndex={currentStep?.checkedProcessIndex ?? null}
          finishFlags={currentStep?.finish}
          onChangeMatrixCell={handleMatrixCell}
          onChangeAvailable={handleAvailableCell}
        />

        {safety && currentStep && (
          <>
            <PlaybackBar
              playback={playback}
              totalSteps={safety.steps.length}
              stepLabel={`Check ${playback.stepIndex + 1}/${safety.steps.length}`}
            />

            <MetricStrip
              items={[
                {
                  label: 'System State',
                  value: safety.isSafe ? 'SAFE' : 'UNSAFE',
                  tone: safety.isSafe ? 'emerald' : 'rose',
                },
                {
                  label: 'Safe Sequence',
                  value:
                    safety.safeSequence.length > 0
                      ? safety.safeSequence.join(' → ')
                      : 'None',
                  tone: safety.isSafe ? 'accent' : 'rose',
                },
                {
                  label: 'Final Work Vector',
                  value: `[${safety.finalWork.join(', ')}]`,
                },
                {
                  label: 'Stuck Processes',
                  value:
                    safety.stuckProcesses.length > 0
                      ? safety.stuckProcesses.join(', ')
                      : '0',
                  tone: safety.stuckProcesses.length > 0 ? 'rose' : 'emerald',
                },
              ]}
            />

            <SafetyStepper
              safety={safety}
              currentStep={currentStep}
              resourceNames={state.resourceNames}
            />

            <ResourceRequestForm
              state={state}
              sampleRequests={
                presetId === activePreset.id ? activePreset.sampleRequests : []
              }
              onApplyGrantedState={(nextState) => setState(cloneState(nextState))}
            />

            <TerminalLog
              command={commandStr}
              entries={safety.steps.map((s) => ({
                label: s.checkedProcessName ?? (s.stepIndex === 0 ? 'INIT' : 'END'),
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
