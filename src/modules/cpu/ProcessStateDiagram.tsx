import type { ProcessState } from '../../core/cpu/types';
import { getProcessColor } from '../../utils/colors';

interface ProcessStateDiagramProps {
  processStates: Record<string, ProcessState>;
  remainingByPid: Record<string, number>;
}

const STATES: { key: ProcessState; label: string; hint: string }[] = [
  { key: 'New', label: 'New', hint: 'Not arrived' },
  { key: 'Ready', label: 'Ready', hint: 'In queue' },
  { key: 'Running', label: 'Running', hint: 'On CPU' },
  { key: 'Waiting', label: 'Waiting', hint: 'I/O blocked' },
  { key: 'Terminated', label: 'Terminated', hint: 'Completed' },
];

export function ProcessStateDiagram({
  processStates,
  remainingByPid,
}: ProcessStateDiagramProps) {
  const pidsByState: Record<ProcessState, string[]> = {
    New: [],
    Ready: [],
    Running: [],
    Waiting: [],
    Terminated: [],
  };

  for (const [pid, state] of Object.entries(processStates)) {
    pidsByState[state].push(pid);
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">Process State Lifecycle</h2>
        <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          New → Ready → Running → Waiting → Terminated
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
          gap: 10,
        }}
      >
        {STATES.map((st) => {
          const pids = pidsByState[st.key];
          const isRunning = st.key === 'Running';
          return (
            <div
              key={st.key}
              style={{
                borderRadius: 8,
                padding: 10,
                background: isRunning && pids.length > 0 ? 'var(--accent-dim)' : 'var(--bg-elevated)',
                border: `1px solid ${
                  isRunning && pids.length > 0 ? 'var(--accent-border)' : 'var(--border-subtle)'
                }`,
                minHeight: 82,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mono" style={{ fontSize: 11.5, fontWeight: 700 }}>
                  {st.label}
                </span>
                <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                  {pids.length}
                </span>
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{st.hint}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 'auto' }}>
                {pids.map((pid) => {
                  const color = getProcessColor(pid);
                  return (
                    <span
                      key={pid}
                      className="mono"
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: '2px 6px',
                        borderRadius: 4,
                        background: color.bg,
                        border: `1px solid ${color.border}`,
                        color: 'var(--text-primary)',
                      }}
                    >
                      {pid}
                      {st.key !== 'Terminated' && st.key !== 'New'
                        ? ` (${remainingByPid[pid] ?? 0})`
                        : ''}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
