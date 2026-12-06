interface TerminalLogProps {
  command: string;
  entries: { label: string; reason: string }[];
  currentIndex: number;
  onSelectStep?: (idx: number) => void;
}

export function TerminalLog({
  command,
  entries,
  currentIndex,
  onSelectStep,
}: TerminalLogProps) {
  const current = entries[currentIndex];

  return (
    <div className="terminal-log">
      <div className="terminal-header">
        <span>WHY? DECISION TRACE — algos@lab:~$ {command}</span>
        <span>
          [{currentIndex + 1}/{Math.max(1, entries.length)}]
        </span>
      </div>
      <div className="terminal-current">
        <span style={{ color: '#22d3ee', marginRight: 8 }}>▶ {current?.label ?? 'IDLE'}:</span>
        <span>{current?.reason ?? 'No step data.'}</span>
      </div>
      <div className="terminal-history">
        {entries.map((entry, idx) => (
          <div
            key={`${entry.label}-${idx}`}
            className={`terminal-entry ${idx === currentIndex ? 'active' : ''}`}
            onClick={() => onSelectStep?.(idx)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onSelectStep?.(idx);
            }}
          >
            <span style={{ minWidth: 66, opacity: 0.78 }}>{entry.label}</span>
            <span>{entry.reason}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
