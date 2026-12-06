import type { BankerState } from '../../core/banker/types';
import { getProcessColor } from '../../utils/colors';

interface MatrixTablesProps {
  state: BankerState;
  need: number[][];
  activeProcessIndex: number | null;
  finishFlags?: boolean[];
  onChangeMatrixCell: (
    matrix: 'allocation' | 'max',
    procIdx: number,
    resIdx: number,
    val: number
  ) => void;
  onChangeAvailable: (resIdx: number, val: number) => void;
}

export function MatrixTables({
  state,
  need,
  activeProcessIndex,
  finishFlags,
  onChangeMatrixCell,
  onChangeAvailable,
}: MatrixTablesProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Available Vector */}
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Available Resources Vector</h2>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {state.resourceNames.map((rName, j) => (
            <label
              key={rName}
              className="mono"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 10px',
                borderRadius: 6,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <span style={{ fontWeight: 700, color: 'var(--accent)' }}>{rName}</span>
              <input
                type="number"
                min={0}
                className="input input-compact"
                value={state.available[j]}
                onChange={(e) => onChangeAvailable(j, Number(e.target.value))}
                aria-label={`Available ${rName}`}
              />
            </label>
          ))}
        </div>
      </div>

      {/* Allocation, Max, Need Combined Table */}
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Allocation, Max &amp; Need Matrices</h2>
          <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Need = Max − Allocation
          </span>
        </div>

        <div className="data-table-wrap">
          <table className="data-table mono">
            <thead>
              <tr>
                <th>Process</th>
                <th>Status</th>
                {state.resourceNames.map((r) => (
                  <th key={`alloc-${r}`}>Alloc {r}</th>
                ))}
                {state.resourceNames.map((r) => (
                  <th key={`max-${r}`}>Max {r}</th>
                ))}
                {state.resourceNames.map((r) => (
                  <th key={`need-${r}`}>Need {r}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {state.processNames.map((pName, i) => {
                const isActive = activeProcessIndex === i;
                const isDone = finishFlags?.[i] ?? false;
                const color = getProcessColor(pName);

                return (
                  <tr key={pName} className={isActive ? 'row-highlight' : ''}>
                    <td style={{ fontWeight: 700, color: color.solid }}>{pName}</td>
                    <td>
                      <span className={`badge ${isDone ? 'badge-emerald' : 'badge-amber'}`}>
                        {isDone ? 'DONE' : 'WAIT'}
                      </span>
                    </td>
                    {state.resourceNames.map((r, j) => (
                      <td key={`a-${i}-${j}`}>
                        <input
                          type="number"
                          min={0}
                          className="input input-compact"
                          style={{ width: 52 }}
                          value={state.allocation[i][j]}
                          onChange={(e) =>
                            onChangeMatrixCell('allocation', i, j, Number(e.target.value))
                          }
                          aria-label={`${pName} Allocation ${r}`}
                        />
                      </td>
                    ))}
                    {state.resourceNames.map((r, j) => (
                      <td key={`m-${i}-${j}`}>
                        <input
                          type="number"
                          min={0}
                          className="input input-compact"
                          style={{ width: 52 }}
                          value={state.max[i][j]}
                          onChange={(e) =>
                            onChangeMatrixCell('max', i, j, Number(e.target.value))
                          }
                          aria-label={`${pName} Max ${r}`}
                        />
                      </td>
                    ))}
                    {state.resourceNames.map((_, j) => (
                      <td
                        key={`n-${i}-${j}`}
                        style={{
                          fontWeight: 600,
                          color: need[i][j] < 0 ? 'var(--rose)' : 'var(--text-secondary)',
                        }}
                      >
                        {need[i][j]}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
