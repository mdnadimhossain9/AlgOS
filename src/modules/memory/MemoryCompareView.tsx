import {
  MEMORY_ALGORITHM_LABELS,
  simulateMemory,
} from '../../core/memory/algorithms';
import type {
  MemoryAlgorithm,
  MemoryBlockInput,
  MemoryComparisonRow,
  MemoryMode,
  MemoryRequestInput,
} from '../../core/memory/types';
import { MemoryMap } from './MemoryMap';

interface MemoryCompareViewProps {
  rows: MemoryComparisonRow[];
  blocks: MemoryBlockInput[];
  requests: MemoryRequestInput[];
  mode: MemoryMode;
}

export function MemoryCompareView({
  rows,
  blocks,
  requests,
  mode,
}: MemoryCompareViewProps) {
  const bestAlloc = Math.max(...rows.map((r) => r.allocatedCount));
  const bestUtil = Math.max(...rows.map((r) => r.utilizationPercent));

  const algos: MemoryAlgorithm[] = ['first-fit', 'best-fit', 'worst-fit'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Strategy Comparison ({mode} partitions)</h2>
          <span className="badge badge-emerald">Side-by-side results</span>
        </div>
        <div className="data-table-wrap">
          <table className="data-table mono">
            <thead>
              <tr>
                <th>Strategy</th>
                <th>Placed</th>
                <th>Failed</th>
                <th>Allocated KB</th>
                <th>Internal Frag</th>
                <th>External Frag</th>
                <th>Total Free</th>
                <th>Utilization</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.algorithm}>
                  <td style={{ fontWeight: 600 }}>{r.label}</td>
                  <td className={r.allocatedCount === bestAlloc ? 'best-cell' : ''}>
                    {r.allocatedCount}/{r.allocatedCount + r.failedCount}
                  </td>
                  <td style={{ color: r.failedCount > 0 ? 'var(--rose)' : 'var(--emerald)' }}>
                    {r.failedCount}
                  </td>
                  <td>{r.allocatedMemory} KB</td>
                  <td>{r.internalFragmentation} KB</td>
                  <td>{r.externalFragmentation} KB</td>
                  <td>{r.totalFreeSpace} KB</td>
                  <td className={Math.abs(r.utilizationPercent - bestUtil) < 1e-6 ? 'best-cell' : ''}>
                    {r.utilizationPercent.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {algos.map((algo) => {
        const sim = simulateMemory(blocks, requests, algo, mode);
        return (
          <MemoryMap
            key={algo}
            segments={sim.finalSegments}
            totalMemory={sim.totalMemory}
            title={`${MEMORY_ALGORITHM_LABELS[algo]} — ${sim.allocatedCount}/${requests.length} Placed (${sim.utilizationPercent.toFixed(1)}% used)`}
          />
        );
      })}
    </div>
  );
}
