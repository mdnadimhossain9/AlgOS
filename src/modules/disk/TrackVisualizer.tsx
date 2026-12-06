import type { DiskMoveStep } from '../../core/disk/types';

interface TrackVisualizerProps {
  steps: DiskMoveStep[];
  currentIndex: number;
  maxCylinder: number;
  requests: number[];
}

export function TrackVisualizer({
  steps,
  currentIndex,
  maxCylinder,
  requests,
}: TrackVisualizerProps) {
  const visibleSteps = steps.slice(0, currentIndex + 1);
  const currentStep = visibleSteps[visibleSteps.length - 1] ?? steps[0];
  const currentHead = currentStep?.to ?? 0;

  const width = 720;
  const padX = 36;
  const plotW = width - padX * 2;
  const rowStep = 24;
  const topY = 44;
  const height = Math.max(210, topY + steps.length * rowStep + 22);

  const xOf = (cyl: number) =>
    padX + (Math.max(0, Math.min(maxCylinder, cyl)) / Math.max(1, maxCylinder)) * plotW;

  // Platter radius mapping (outer = 0, inner = maxCylinder)
  const headRadius = 24 + (1 - currentHead / Math.max(1, maxCylinder)) * 56;

  return (
    <div className="two-col-grid" style={{ gridTemplateColumns: 'minmax(0, 1.7fr) minmax(240px, 1fr)' }}>
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Cylinder Track &amp; Head Trajectory</h2>
          <span className="mono" style={{ fontSize: 12, color: 'var(--accent)' }}>
            Head @ {currentHead}
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            style={{ width: '100%', minWidth: 500, height: 'auto', display: 'block' }}
          >
            {/* Axis line */}
            <line
              x1={padX}
              y1={topY - 12}
              x2={padX + plotW}
              y2={topY - 12}
              stroke="var(--border-strong)"
              strokeWidth={2}
            />

            {/* Boundary ticks */}
            {[0, Math.round(maxCylinder / 2), maxCylinder].map((tick) => (
              <g key={tick}>
                <line
                  x1={xOf(tick)}
                  y1={topY - 18}
                  x2={xOf(tick)}
                  y2={height - 14}
                  stroke="var(--border-subtle)"
                  strokeDasharray="3 4"
                />
                <text
                  x={xOf(tick)}
                  y={topY - 24}
                  textAnchor="middle"
                  fill="var(--text-muted)"
                  fontSize="11"
                  fontFamily="var(--font-mono)"
                >
                  {tick}
                </text>
              </g>
            ))}

            {/* Request marker ticks along top axis */}
            {Array.from(new Set(requests)).map((req) => (
              <circle
                key={`req-${req}`}
                cx={xOf(req)}
                cy={topY - 12}
                r={3.5}
                fill="var(--amber)"
              />
            ))}

            {/* Path segments */}
            {visibleSteps.map((st, idx) => {
              if (idx === 0) return null;
              const y1 = topY + (idx - 1) * rowStep;
              const y2 = topY + idx * rowStep;
              const x1 = xOf(st.from);
              const x2 = xOf(st.to);
              return (
                <line
                  key={`seg-${idx}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={st.isReturnSweep ? 'var(--amber)' : 'var(--accent)'}
                  strokeWidth={2.2}
                  strokeDasharray={st.isReturnSweep ? '6 4' : undefined}
                />
              );
            })}

            {/* Step nodes */}
            {visibleSteps.map((st, idx) => {
              const x = xOf(st.to);
              const y = topY + idx * rowStep;
              const isCurrent = idx === visibleSteps.length - 1;
              return (
                <g key={`pt-${idx}`}>
                  <circle
                    cx={x}
                    cy={y}
                    r={isCurrent ? 6 : 4.2}
                    fill={
                      isCurrent
                        ? 'var(--emerald)'
                        : st.isBoundary
                          ? 'var(--amber)'
                          : 'var(--accent)'
                    }
                    stroke="var(--bg-surface)"
                    strokeWidth={1.5}
                  />
                  <text
                    x={x + (x > width - 85 ? -10 : 10)}
                    y={y + 4}
                    textAnchor={x > width - 85 ? 'end' : 'start'}
                    fill="var(--text-primary)"
                    fontSize="11"
                    fontWeight={isCurrent ? '700' : '500'}
                    fontFamily="var(--font-mono)"
                  >
                    {st.to}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Synced Platter & Arm Graphic */}
      <div className="panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="panel-header" style={{ width: '100%' }}>
          <h2 className="panel-title">Disk Platter &amp; Arm</h2>
        </div>

        <svg viewBox="0 0 220 200" style={{ width: '100%', maxWidth: 230, height: 'auto' }}>
          {/* Platter tracks */}
          <circle cx="100" cy="100" r="84" fill="var(--bg-elevated)" stroke="var(--border-strong)" strokeWidth="2" />
          <circle cx="100" cy="100" r="64" fill="none" stroke="var(--border-subtle)" strokeDasharray="3 3" />
          <circle cx="100" cy="100" r="44" fill="none" stroke="var(--border-subtle)" strokeDasharray="3 3" />
          {/* Active cylinder ring */}
          <circle
            cx="100"
            cy="100"
            r={headRadius}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.2"
          />
          {/* Spindle */}
          <circle cx="100" cy="100" r="14" fill="var(--bg-subtle)" stroke="var(--border-strong)" strokeWidth="2" />

          {/* Actuator Pivot & Arm */}
          <circle cx="194" cy="166" r="10" fill="var(--bg-subtle)" stroke="var(--border-strong)" strokeWidth="2" />
          <line
            x1="194"
            y1="166"
            x2={100 + headRadius}
            y2="100"
            stroke="var(--emerald)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx={100 + headRadius} cy="100" r="5" fill="var(--emerald)" />
        </svg>

        <div className="mono" style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-secondary)' }}>
          Cylinder <strong style={{ color: 'var(--accent)' }}>{currentHead}</strong> / {maxCylinder}
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
            Remaining: {currentStep?.remainingRequests.length ?? 0} request(s)
          </div>
        </div>
      </div>
    </div>
  );
}
