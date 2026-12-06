import { ArrowRight, Cpu, HardDrive, Layers, MemoryStick, ShieldCheck } from 'lucide-react';
import { useMemo } from 'react';
import type { ModuleId } from '../../components/layout/Sidebar';
import { TopBar } from '../../components/layout/TopBar';
import { MetricStrip } from '../../components/shared/MetricStrip';
import { runSafetyCheck } from '../../core/banker/algorithms';
import { BANKER_PRESETS } from '../../core/banker/presets';
import { simulateCpu } from '../../core/cpu/algorithms';
import { CPU_PRESETS } from '../../core/cpu/presets';
import { simulateDisk } from '../../core/disk/algorithms';
import { DISK_PRESETS } from '../../core/disk/presets';
import { simulateMemory } from '../../core/memory/algorithms';
import { MEMORY_PRESETS } from '../../core/memory/presets';
import { simulatePaging } from '../../core/paging/algorithms';
import { PAGING_PRESETS } from '../../core/paging/presets';
import { getProcessColor } from '../../utils/colors';

export function DashboardPage({
  onSelectModule,
  onOpenMobileMenu,
}: {
  onSelectModule: (id: ModuleId) => void;
  onOpenMobileMenu: () => void;
}) {
  const previews = useMemo(() => {
    const cpu = simulateCpu(CPU_PRESETS[0].processes, 'srtf');
    const mem = simulateMemory(
      MEMORY_PRESETS[0].blocks,
      MEMORY_PRESETS[0].requests,
      'best-fit',
      'fixed'
    );
    const paging = simulatePaging(
      PAGING_PRESETS[0].referenceString,
      PAGING_PRESETS[0].frameCount,
      'lru'
    );
    const disk = simulateDisk(DISK_PRESETS[0].requests, 'scan', {
      initialHead: DISK_PRESETS[0].initialHead,
      maxCylinder: DISK_PRESETS[0].maxCylinder,
      direction: 'down',
    });
    const banker = runSafetyCheck(BANKER_PRESETS[0].state);
    return { cpu, mem, paging, disk, banker };
  }, []);

  return (
    <>
      <TopBar
        title="AlgOS System Monitor"
        command="htop --subsystems all --algos 19"
        onOpenMobileMenu={onOpenMobileMenu}
      />

      <div className="content-body">
        <MetricStrip
          items={[
            { label: 'Active Subsystems', value: '5 Modules', tone: 'accent' },
            { label: 'Mandatory Algorithms', value: '19 / 19 Ready', tone: 'emerald', barPercent: 100 },
            {
              label: 'Sample CPU Util (SRTF)',
              value: `${previews.cpu.cpuUtilization.toFixed(0)}%`,
              barPercent: previews.cpu.cpuUtilization,
              tone: 'accent',
            },
            {
              label: 'Sample Page Hit Ratio (LRU)',
              value: `${previews.paging.hitRatio.toFixed(1)}%`,
              barPercent: previews.paging.hitRatio,
              tone: 'emerald',
            },
          ]}
        />

        <div className="two-col-grid">
          {/* CPU Scheduling Card */}
          <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="panel-header" style={{ marginBottom: 0 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <Cpu size={17} color="var(--accent)" /> CPU Scheduling
              </span>
              <span className="badge badge-accent">6 Algorithms</span>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              FCFS, SJF (NP), SRTF, Priority (NP &amp; P), Round Robin
            </div>
            {/* Mini live Gantt preview */}
            <div
              style={{
                display: 'flex',
                height: 24,
                borderRadius: 5,
                overflow: 'hidden',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {previews.cpu.gantt.map((seg, i) => (
                <div
                  key={i}
                  className="mono"
                  style={{
                    width: `${((seg.end - seg.start) / previews.cpu.makespan) * 100}%`,
                    background:
                      seg.pid === 'IDLE' ? 'var(--hatch-bg)' : getProcessColor(seg.pid).bg,
                    borderTop:
                      seg.pid === 'IDLE' ? 'none' : `2px solid ${getProcessColor(seg.pid).solid}`,
                    borderRight: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 10,
                    fontWeight: 600,
                  }}
                >
                  {seg.pid}
                </div>
              ))}
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 'auto',
              }}
            >
              <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                SRTF Avg WT: {previews.cpu.avgWaitingTime.toFixed(2)}u
              </span>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => onSelectModule('cpu')}
              >
                Open <ArrowRight size={13} />
              </button>
            </div>
          </div>

          {/* Contiguous Memory Card */}
          <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="panel-header" style={{ marginBottom: 0 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <MemoryStick size={17} color="var(--accent)" /> Contiguous Memory Allocation
              </span>
              <span className="badge badge-accent">3 Algorithms</span>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              First Fit, Best Fit, Worst Fit • Fixed &amp; Dynamic partitions
            </div>
            {/* Mini Memory bar */}
            <div
              style={{
                display: 'flex',
                height: 24,
                borderRadius: 5,
                overflow: 'hidden',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {previews.mem.finalSegments.map((seg) => (
                <div
                  key={seg.key}
                  className={seg.allocatedTo ? '' : 'memory-hole-hatched'}
                  style={{
                    width: `${(seg.size / previews.mem.totalMemory) * 100}%`,
                    background: seg.allocatedTo ? getProcessColor(seg.allocatedTo).bg : undefined,
                    borderTop: seg.allocatedTo
                      ? `2px solid ${getProcessColor(seg.allocatedTo).solid}`
                      : undefined,
                    borderRight: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 10,
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  {seg.allocatedTo ?? 'free'}
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
              <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                Best Fit Used: {previews.mem.utilizationPercent.toFixed(1)}%
              </span>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => onSelectModule('memory')}
              >
                Open <ArrowRight size={13} />
              </button>
            </div>
          </div>

          {/* Page Replacement Card */}
          <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="panel-header" style={{ marginBottom: 0 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <Layers size={17} color="var(--accent)" /> Page Replacement
              </span>
              <span className="badge badge-accent">3 Algorithms</span>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              FIFO, LRU, Optimal + Belady&apos;s Anomaly (3 vs 4 frames)
            </div>
            {/* Mini hit/fault strip */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
              {previews.paging.steps.map((st) => (
                <span
                  key={st.stepIndex}
                  className="mono"
                  style={{
                    fontSize: 10,
                    padding: '2px 5px',
                    borderRadius: 3,
                    background: st.isFault ? 'var(--rose-dim)' : 'var(--emerald-dim)',
                    color: st.isFault ? 'var(--rose)' : 'var(--emerald)',
                  }}
                >
                  {st.page}
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
              <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                LRU: {previews.paging.pageFaults} faults / {previews.paging.pageHits} hits
              </span>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => onSelectModule('paging')}
              >
                Open <ArrowRight size={13} />
              </button>
            </div>
          </div>

          {/* Disk Scheduling Card */}
          <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="panel-header" style={{ marginBottom: 0 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <HardDrive size={17} color="var(--accent)" /> Disk Scheduling
              </span>
              <span className="badge badge-accent">6 Algorithms</span>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              FCFS, SSTF, SCAN, C-SCAN, LOOK, C-LOOK + Platter &amp; Bar Chart
            </div>
            {/* Mini seek sparkline */}
            <svg viewBox="0 0 260 36" style={{ width: '100%', height: 36, background: 'var(--bg-elevated)', borderRadius: 5 }}>
              <polyline
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2"
                points={previews.disk.steps
                  .map(
                    (s, idx) =>
                      `${10 + (idx / Math.max(1, previews.disk.steps.length - 1)) * 240},${
                        30 - (s.to / previews.disk.maxCylinder) * 24
                      }`
                  )
                  .join(' ')}
              />
            </svg>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
              <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                SCAN Total Seek: {previews.disk.totalHeadMovement} cylinders
              </span>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => onSelectModule('disk')}
              >
                Open <ArrowRight size={13} />
              </button>
            </div>
          </div>

          {/* Banker's Algorithm Card */}
          <div
            className="panel"
            style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            <div className="panel-header" style={{ marginBottom: 0 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <ShieldCheck size={17} color="var(--emerald)" /> Deadlock Avoidance — Banker&apos;s Algorithm
              </span>
              <span className="badge badge-emerald">Safety Check + Request Evaluator</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Silberschatz Safe Sequence:
                </span>
                {previews.banker.safeSequence.map((p, idx) => (
                  <span key={p} className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {idx > 0 && <span style={{ color: 'var(--text-muted)' }}>→</span>}
                    <span className="badge badge-emerald">{p}</span>
                  </span>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => onSelectModule('banker')}
              >
                Open <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
