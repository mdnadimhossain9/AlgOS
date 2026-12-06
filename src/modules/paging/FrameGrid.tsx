import type { PagingStep } from '../../core/paging/types';

interface FrameGridProps {
  referenceString: number[];
  steps: PagingStep[];
  currentIndex: number;
  frameCount: number;
}

export function FrameGrid({
  referenceString,
  steps,
  currentIndex,
  frameCount,
}: FrameGridProps) {
  if (referenceString.length === 0) {
    return (
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Page Frame Table</h2>
        </div>
        <div className="os-note">
          Reference string is empty — 0 page faults and 0 hits. Enter page numbers above to trace frames.
        </div>
      </div>
    );
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">Page Frame Matrix</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <span className="badge badge-rose">FAULT</span>
          <span className="badge badge-emerald">HIT</span>
        </div>
      </div>

      <div className="data-table-wrap">
        <table className="data-table mono" style={{ textAlign: 'center' }}>
          <thead>
            <tr>
              <th style={{ minWidth: 64 }}>Ref →</th>
              {referenceString.map((page, colIdx) => {
                const isActive = colIdx === currentIndex;
                return (
                  <th
                    key={colIdx}
                    style={{
                      textAlign: 'center',
                      minWidth: 38,
                      background: isActive ? 'var(--accent-dim)' : undefined,
                      color: isActive ? 'var(--accent)' : undefined,
                      borderBottom: isActive ? '2px solid var(--accent)' : undefined,
                    }}
                  >
                    {page}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: frameCount }, (_, rowIdx) => (
              <tr key={rowIdx}>
                <td style={{ textAlign: 'left', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Frame {rowIdx}
                </td>
                {referenceString.map((_, colIdx) => {
                  const revealed = colIdx <= currentIndex;
                  const step = steps[colIdx];
                  const val = revealed ? step?.frames[rowIdx] ?? null : null;
                  const isReplaced = revealed && step?.replacedSlot === rowIdx;
                  const isHitSlot = revealed && step?.hitSlot === rowIdx;
                  const isCurrentCol = colIdx === currentIndex;

                  return (
                    <td
                      key={colIdx}
                      style={{
                        fontWeight: isReplaced || isHitSlot ? 700 : 500,
                        background: !revealed
                          ? 'transparent'
                          : isReplaced
                            ? 'var(--rose-dim)'
                            : isHitSlot
                              ? 'var(--emerald-dim)'
                              : isCurrentCol
                                ? 'var(--bg-elevated)'
                                : undefined,
                        color: isReplaced
                          ? 'var(--rose)'
                          : isHitSlot
                            ? 'var(--emerald)'
                            : 'var(--text-primary)',
                        borderLeft: isCurrentCol ? '1px solid var(--accent-border)' : undefined,
                        borderRight: isCurrentCol ? '1px solid var(--accent-border)' : undefined,
                      }}
                    >
                      {revealed ? (val === null ? '—' : val) : ''}
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr>
              <td style={{ textAlign: 'left', color: 'var(--text-muted)', fontWeight: 600 }}>
                Status
              </td>
              {referenceString.map((_, colIdx) => {
                const revealed = colIdx <= currentIndex;
                const step = steps[colIdx];
                if (!revealed || !step) {
                  return <td key={colIdx} />;
                }
                return (
                  <td key={colIdx}>
                    <span
                      className={`badge ${step.isFault ? 'badge-rose' : 'badge-emerald'}`}
                      style={{ padding: '1px 5px', fontSize: 10 }}
                    >
                      {step.isFault ? 'F' : 'H'}
                    </span>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
