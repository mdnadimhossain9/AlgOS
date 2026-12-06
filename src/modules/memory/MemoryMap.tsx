import { formatHexAddr } from '../../core/memory/algorithms';
import type { MemorySegment } from '../../core/memory/types';
import { getProcessColor } from '../../utils/colors';

interface MemoryMapProps {
  segments: MemorySegment[];
  totalMemory: number;
  highlightBlockId?: string | null;
  title?: string;
}

export function MemoryMap({
  segments,
  totalMemory,
  highlightBlockId,
  title = 'Horizontal Memory Map (Hex Address Space)',
}: MemoryMapProps) {
  const denom = Math.max(1, totalMemory);

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">{title}</h2>
        <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
          {formatHexAddr(0)} → {formatHexAddr(Math.max(0, totalMemory - 1))} ({totalMemory} KB)
        </span>
      </div>

      <div style={{ overflowX: 'auto', paddingBottom: 6 }}>
        <div style={{ minWidth: 560 }}>
          <div
            style={{
              display: 'flex',
              height: 68,
              borderRadius: 8,
              overflow: 'hidden',
              border: '1px solid var(--border-strong)',
              background: 'var(--bg-elevated)',
            }}
          >
            {segments.map((seg) => {
              const widthPct = (seg.size / denom) * 100;
              const isFree = seg.allocatedTo === null;
              const color = isFree ? null : getProcessColor(seg.allocatedTo!);
              const isHighlighted = highlightBlockId === seg.blockId;
              const usedRatio =
                !isFree && seg.size > 0 ? (seg.requestedSize / seg.size) * 100 : 100;

              return (
                <div
                  key={seg.key}
                  className={isFree ? 'memory-hole-hatched' : ''}
                  title={
                    isFree
                      ? `${seg.blockId}: FREE HOLE (${seg.size} KB, ${formatHexAddr(seg.startAddr)}–${formatHexAddr(seg.endAddr)})`
                      : `${seg.allocatedTo} in ${seg.blockId}: used ${seg.requestedSize}/${seg.size} KB, internal frag ${seg.internalFragmentation} KB (${formatHexAddr(seg.startAddr)}–${formatHexAddr(seg.endAddr)})`
                  }
                  style={{
                    position: 'relative',
                    width: `${widthPct}%`,
                    height: '100%',
                    borderRight: '1px solid var(--border-strong)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    padding: '4px 6px',
                    background: isFree ? undefined : color!.bg,
                    outline: isHighlighted ? '2px solid var(--accent)' : 'none',
                    outlineOffset: -2,
                    overflow: 'hidden',
                  }}
                >
                  {/* Internal fragmentation portion */}
                  {!isFree && seg.internalFragmentation > 0 && (
                    <div
                      className="memory-hole-hatched"
                      style={{
                        position: 'absolute',
                        top: 0,
                        bottom: 0,
                        right: 0,
                        width: `${100 - usedRatio}%`,
                        borderLeft: '1px dashed var(--amber)',
                        opacity: 0.75,
                      }}
                    />
                  )}
                  {!isFree && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: 3,
                        background: color!.solid,
                      }}
                    />
                  )}

                  <span
                    className="mono"
                    style={{
                      position: 'relative',
                      zIndex: 1,
                      fontSize: 12,
                      fontWeight: 700,
                      color: isFree ? 'var(--text-secondary)' : 'var(--text-primary)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {isFree ? `Hole ${seg.blockId}` : seg.allocatedTo}
                  </span>
                  <span
                    className="mono"
                    style={{
                      position: 'relative',
                      zIndex: 1,
                      fontSize: 10.5,
                      color: 'var(--text-muted)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {isFree
                      ? `${seg.size} KB`
                      : seg.internalFragmentation > 0
                        ? `${seg.requestedSize}/${seg.size} KB`
                        : `${seg.size} KB`}
                  </span>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', marginTop: 4 }}>
            {segments.map((seg) => (
              <div
                key={`addr-${seg.key}`}
                className="mono"
                style={{
                  width: `${(seg.size / denom) * 100}%`,
                  fontSize: 10,
                  color: 'var(--text-muted)',
                  overflow: 'hidden',
                  whiteSpace: 'nowrap',
                  paddingLeft: 2,
                }}
              >
                {formatHexAddr(seg.startAddr)}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
