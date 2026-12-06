export interface MetricItem {
  label: string;
  value: string;
  barPercent?: number;
  tone?: 'accent' | 'emerald' | 'rose' | 'amber';
}

export function MetricStrip({ items }: { items: MetricItem[] }) {
  const colorMap: Record<NonNullable<MetricItem['tone']>, string> = {
    accent: 'var(--accent)',
    emerald: 'var(--emerald)',
    rose: 'var(--rose)',
    amber: 'var(--amber)',
  };

  return (
    <div className="metric-strip">
      {items.map((item) => (
        <div key={item.label} className="metric-card">
          <span className="metric-label">{item.label}</span>
          <span
            className="metric-value"
            style={item.tone ? { color: colorMap[item.tone] } : undefined}
          >
            {item.value}
          </span>
          {typeof item.barPercent === 'number' && (
            <div className="htop-bar-track">
              <div
                className="htop-bar-fill"
                style={{
                  width: `${Math.max(0, Math.min(100, item.barPercent))}%`,
                  background: item.tone ? colorMap[item.tone] : 'var(--accent)',
                }}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
