import { getProcessColor } from '../../utils/colors';

interface ReadyQueueBarProps {
  running: string | null;
  readyQueue: string[];
  remainingByPid: Record<string, number>;
  time: number;
}

export function ReadyQueueBar({
  running,
  readyQueue,
  remainingByPid,
  time,
}: ReadyQueueBarProps) {
  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">CPU &amp; Ready Queue @ t={time}</h2>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
            RUNNING:
          </span>
          {running ? (
            <span
              className="mono"
              style={{
                padding: '4px 10px',
                borderRadius: 6,
                fontWeight: 700,
                fontSize: 12.5,
                background: getProcessColor(running).bg,
                border: `1px solid ${getProcessColor(running).solid}`,
              }}
            >
              {running} (rem {remainingByPid[running] ?? 0})
            </span>
          ) : (
            <span className="badge badge-amber">IDLE</span>
          )}
        </div>

        <div style={{ width: 1, height: 22, background: 'var(--border-subtle)' }} />

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
            READY QUEUE:
          </span>
          {readyQueue.length === 0 ? (
            <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              [empty]
            </span>
          ) : (
            readyQueue.map((pid, idx) => {
              const color = getProcessColor(pid);
              return (
                <span
                  key={`${pid}-${idx}`}
                  className="mono"
                  style={{
                    padding: '3px 8px',
                    borderRadius: 5,
                    fontSize: 12,
                    fontWeight: 600,
                    background: color.bg,
                    border: `1px solid ${color.border}`,
                  }}
                >
                  {pid} ({remainingByPid[pid] ?? 0})
                </span>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
