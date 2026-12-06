import type { GanttSegment } from '../../core/cpu/types';
import { getProcessColor } from '../../utils/colors';

interface GanttChartProps {
  segments: GanttSegment[];
  totalMakespan: number;
  currentTime: number;
}

export function GanttChart({ segments, totalMakespan, currentTime }: GanttChartProps) {
  const denom = Math.max(1, totalMakespan);

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">Gantt Timeline</h2>
        <span className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          t = {currentTime} / {totalMakespan}
        </span>
      </div>

      <div style={{ overflowX: 'auto', paddingBottom: 6 }}>
        <div style={{ minWidth: 520 }}>
          <div
            style={{
              position: 'relative',
              display: 'flex',
              height: 46,
              borderRadius: 6,
              border: '1px solid var(--border-subtle)',
              background: 'var(--bg-elevated)',
              overflow: 'hidden',
            }}
          >
            {segments.map((seg, i) => {
              const widthPct = ((seg.end - seg.start) / denom) * 100;
              const isIdle = seg.pid === 'IDLE';
              const color = isIdle ? null : getProcessColor(seg.pid);

              return (
                <div
                  key={`${seg.pid}-${seg.start}-${i}`}
                  title={`${seg.pid}: t=${seg.start}..${seg.end} (${seg.end - seg.start}u)`}
                  style={{
                    width: `${widthPct}%`,
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                    fontWeight: 600,
                    background: isIdle ? 'var(--hatch-bg)' : color!.bg,
                    color: isIdle ? 'var(--text-muted)' : 'var(--text-primary)',
                    borderRight: '1px solid var(--border-subtle)',
                    borderTop: isIdle ? 'none' : `3px solid ${color!.solid}`,
                    transition: 'width 0.18s ease',
                    overflow: 'hidden',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {seg.end - seg.start >= 1 ? seg.pid : ''}
                </div>
              );
            })}
          </div>

          <div style={{ position: 'relative', height: 22, marginTop: 4 }}>
            <span
              className="mono"
              style={{
                position: 'absolute',
                left: 0,
                fontSize: 11,
                color: 'var(--text-muted)',
              }}
            >
              0
            </span>
            {segments.map((seg, i) => {
              const leftPct = (seg.end / denom) * 100;
              return (
                <span
                  key={`tick-${seg.end}-${i}`}
                  className="mono"
                  style={{
                    position: 'absolute',
                    left: `${leftPct}%`,
                    transform: leftPct > 95 ? 'translateX(-100%)' : 'translateX(-50%)',
                    fontSize: 11,
                    color: 'var(--text-muted)',
                  }}
                >
                  {seg.end}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
