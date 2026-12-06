import type { DiskComparisonRow } from '../../core/disk/types';

export function DiskCompareView({ rows }: { rows: DiskComparisonRow[] }) {
  const bestMove = Math.min(...rows.map((r) => r.totalHeadMovement));
  const maxMove = Math.max(1, ...rows.map((r) => r.totalHeadMovement));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Total Head Movement Bar Chart (All 6 Algorithms)</h2>
          <span className="badge badge-emerald">Best: {bestMove} cylinders</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {rows.map((r) => {
            const widthPct = (r.totalHeadMovement / maxMove) * 100;
            const isBest = r.totalHeadMovement === bestMove;
            return (
              <div
                key={r.algorithm}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '90px minmax(0, 1fr) 90px',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <span className="mono" style={{ fontSize: 12.5, fontWeight: 700 }}>
                  {r.label}
                </span>
                <div
                  style={{
                    height: 22,
                    borderRadius: 5,
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${widthPct}%`,
                      height: '100%',
                      background: isBest ? 'var(--emerald)' : 'var(--accent)',
                      transition: 'width 0.25s ease',
                    }}
                  />
                </div>
                <span
                  className="mono"
                  style={{
                    fontSize: 12.5,
                    textAlign: 'right',
                    fontWeight: isBest ? 700 : 500,
                    color: isBest ? 'var(--emerald)' : 'var(--text-primary)',
                  }}
                >
                  {r.totalHeadMovement} cyl
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Comparison Summary Table</h2>
        </div>
        <div className="data-table-wrap">
          <table className="data-table mono">
            <thead>
              <tr>
                <th>Algorithm</th>
                <th>Total Head Movement</th>
                <th>Estimated Seek Time</th>
                <th>Hops</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.algorithm}>
                  <td style={{ fontWeight: 600 }}>{r.label}</td>
                  <td className={r.totalHeadMovement === bestMove ? 'best-cell' : ''}>
                    {r.totalHeadMovement} cylinders
                  </td>
                  <td className={r.totalHeadMovement === bestMove ? 'best-cell' : ''}>
                    {r.estimatedSeekTimeMs.toFixed(2)} ms
                  </td>
                  <td>{r.stepCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
