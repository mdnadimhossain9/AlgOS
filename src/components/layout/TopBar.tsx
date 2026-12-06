import { Menu } from 'lucide-react';
import type { ReactNode } from 'react';

interface TopBarProps {
  title: string;
  command: string;
  onOpenMobileMenu: () => void;
  rightControls?: ReactNode;
}

export function TopBar({ title, command, onOpenMobileMenu, rightControls }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation"
        >
          <Menu size={18} />
        </button>
        <div>
          <h1 className="topbar-title">{title}</h1>
        </div>
        <div className="prompt-chip" title={command}>
          algos@lab:~$ {command}
        </div>
      </div>
      {rightControls && <div className="topbar-controls">{rightControls}</div>}
    </header>
  );
}
