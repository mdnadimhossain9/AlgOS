import {
  Activity,
  Cpu,
  HardDrive,
  Layers,
  MemoryStick,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { ThemeMode } from '../../hooks/useTheme';

export type ModuleId = 'dashboard' | 'cpu' | 'memory' | 'paging' | 'disk' | 'banker';

interface SidebarProps {
  activeModule: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: ModuleId; label: string; count?: string; icon: typeof Cpu }[] = [
  { id: 'dashboard', label: 'System Monitor', icon: Activity },
  { id: 'cpu', label: 'CPU Scheduling', count: '6', icon: Cpu },
  { id: 'memory', label: 'Memory Allocation', count: '3', icon: MemoryStick },
  { id: 'paging', label: 'Page Replacement', count: '3', icon: Layers },
  { id: 'disk', label: 'Disk Scheduling', count: '6', icon: HardDrive },
  { id: 'banker', label: "Banker's Algorithm", count: '1', icon: ShieldCheck },
];

export function Sidebar({
  activeModule,
  onSelectModule,
  theme,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onCloseMobile} />}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div>
          <div className="sidebar-brand">
            <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <rect
                x="2"
                y="2"
                width="28"
                height="28"
                rx="7"
                fill="var(--accent-dim)"
                stroke="var(--accent)"
                strokeWidth="1.75"
              />
              <rect x="8" y="8" width="6" height="6" rx="1.5" fill="var(--accent)" />
              <rect x="18" y="8" width="6" height="6" rx="1.5" fill="var(--emerald)" />
              <rect x="8" y="18" width="16" height="6" rx="1.5" fill="var(--accent)" opacity="0.7" />
            </svg>
            <div>
              <div className="sidebar-brand-title">AlgOS</div>
              <div className="sidebar-brand-sub">kernel-lab v1.0</div>
            </div>
          </div>

          <div className="sidebar-section-label">Subsystems</div>
          <nav className="nav-list" aria-label="OS Modules">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${activeModule === item.id ? 'active' : ''}`}
                  onClick={() => {
                    onSelectModule(item.id);
                    onCloseMobile();
                  }}
                >
                  <span className="nav-item-left">
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </span>
                  {item.count && <span className="nav-count">{item.count}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <button type="button" className="theme-toggle-btn" onClick={onToggleTheme}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              <span>{theme === 'dark' ? 'Light Theme' : 'Dark Theme'}</span>
            </span>
            <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {theme.toUpperCase()}
            </span>
          </button>
          <div
            className="mono"
            style={{
              fontSize: 10.5,
              color: 'var(--text-muted)',
              padding: '0 6px',
              lineHeight: 1.4,
            }}
          >
            Space: Play/Pause • ←/→: Step
          </div>
        </div>
      </aside>
    </>
  );
}
