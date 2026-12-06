import type { BeladyComparisonResult, PagingComparisonRow } from '../../core/paging/types';

interface PagingCompareViewProps {
  rows: PagingComparisonRow[];
  belady: BeladyComparisonResult;
}

export function PagingCompareView({ rows, belady }: PagingCompareViewProps) {
  const bestFaults = Math.min(...rows.map((r) => r.pageFaults));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Page Replacement Comparison</h2>
          <span className="badge badge-emerald">Lower faults = better</span>
        </div>
        <div className="data-table-wrap">
          <table className="data-table mono">
            <thead>
              <tr>
                <th>Algorithm</th>
                <th>Page Faults</th>
                <th>Page Hits</th>
                <th>Fault Rate</th>
                <th>Hit Ratio</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.algorithm}>
                  <td style={{ fontWeight: 600 }}>{r.label}</td>
                  <td className={r.pageFaults === bestFaults ? 'best-cell' : ''}>
                    {r.pageFaults}
                  </td>
                  <td>{r.pageHits}</td>
                  <td>{r.faultRate.toFixed(1)}%</td>
                  <td>{r.hitRatio.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dedicated Belady's Anomaly Explorer */}
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Belady&apos;s Anomaly Demo (FIFO)</h2>
          <span className="badge badge-rose">
            3 frames: {belady.frames3.pageFaults} faults → 4 frames: {belady.frames4.pageFaults} faults
          </span>
        </div>

        <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--text-secondary)' }}>
          Reference string:{' '}
          <span className="mono" style={{ color: 'var(--text-primary)' }}>
            {belady.referenceString.join(' ')}
          </span>
          . Under FIFO, adding a 4th frame paradoxically <strong>increases</strong> page faults from{' '}
          <span className="mono" style={{ color: 'var(--emerald)' }}>
            {belady.frames3.pageFaults}
          </span>{' '}
          to{' '}
          <span className="mono" style={{ color: 'var(--rose)' }}>
            {belady.frames4.pageFaults}
          </span>
          .
        </p>

        <div className="two-col-grid">
          {[belady.frames3, belady.frames4].map((sim) => (
            <div
              key={sim.frameCount}
              style={{
                padding: 12,
                borderRadius: 8,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span className="mono" style={{ fontWeight: 700 }}>
                  FIFO • {sim.frameCount} Frames
                </span>
                <span
                  className={`badge ${
                    sim.frameCount === 4 ? 'badge-rose' : 'badge-emerald'
                  }`}
                >
                  {sim.pageFaults} Faults / {sim.pageHits} Hits
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {sim.steps.map((st) => (
                  <span
                    key={st.stepIndex}
                    className="mono"
                    style={{
                      fontSize: 11,
                      padding: '2px 6px',
                      borderRadius: 4,
                      background: st.isFault ? 'var(--rose-dim)' : 'var(--emerald-dim)',
                      color: st.isFault ? 'var(--rose)' : 'var(--emerald)',
                    }}
                  >
                    {st.page}:{st.isFault ? 'F' : 'H'}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
