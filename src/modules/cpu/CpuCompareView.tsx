import type { CpuComparisonRow } from '../../core/cpu/types';

export function CpuCompareView({ rows }: { rows: CpuComparisonRow[] }) {
  const bestWt = Math.min(...rows.map((r) => r.avgWaitingTime));
  const bestTat = Math.min(...rows.map((r) => r.avgTurnaroundTime));
  const bestRt = Math.min(...rows.map((r) => r.avgResponseTime));
  const bestCs = Math.min(...rows.map((r) => r.contextSwitches));
  const bestUtil = Math.max(...rows.map((r) => r.cpuUtilization));

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">CPU Algorithms Comparison (Same Workload)</h2>
        <span className="badge badge-emerald">Best values highlighted</span>
      </div>
      <div className="data-table-wrap">
        <table className="data-table mono">
          <thead>
            <tr>
              <th>Algorithm</th>
              <th>Avg Waiting</th>
              <th>Avg Turnaround</th>
              <th>Avg Response</th>
              <th>Context Switches</th>
              <th>CPU Util %</th>
              <th>Throughput</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.algorithm}>
                <td style={{ fontWeight: 600 }}>{r.label}</td>
                <td className={Math.abs(r.avgWaitingTime - bestWt) < 1e-6 ? 'best-cell' : ''}>
                  {r.avgWaitingTime.toFixed(2)}
                </td>
                <td className={Math.abs(r.avgTurnaroundTime - bestTat) < 1e-6 ? 'best-cell' : ''}>
                  {r.avgTurnaroundTime.toFixed(2)}
                </td>
                <td className={Math.abs(r.avgResponseTime - bestRt) < 1e-6 ? 'best-cell' : ''}>
                  {r.avgResponseTime.toFixed(2)}
                </td>
                <td className={r.contextSwitches === bestCs ? 'best-cell' : ''}>
                  {r.contextSwitches}
                </td>
                <td className={Math.abs(r.cpuUtilization - bestUtil) < 1e-6 ? 'best-cell' : ''}>
                  {r.cpuUtilization.toFixed(1)}%
                </td>
                <td>{r.throughput.toFixed(3)} /u</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
