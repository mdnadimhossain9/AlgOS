import { useState } from 'react';
import { Sidebar, type ModuleId } from './components/layout/Sidebar';
import { useTheme } from './hooks/useTheme';
import { BankerModule } from './modules/banker/BankerModule';
import { CpuModule } from './modules/cpu/CpuModule';
import { DashboardPage } from './modules/dashboard/DashboardPage';
import { DiskModule } from './modules/disk/DiskModule';
import { MemoryModule } from './modules/memory/MemoryModule';
import { PagingModule } from './modules/paging/PagingModule';

export function App() {
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  const openMobile = () => setMobileMenuOpen(true);

  return (
    <div className="app-shell">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        theme={theme}
        onToggleTheme={toggleTheme}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <main className="main-area">
        {activeModule === 'dashboard' && (
          <DashboardPage onSelectModule={setActiveModule} onOpenMobileMenu={openMobile} />
        )}
        {activeModule === 'cpu' && <CpuModule onOpenMobileMenu={openMobile} />}
        {activeModule === 'memory' && <MemoryModule onOpenMobileMenu={openMobile} />}
        {activeModule === 'paging' && <PagingModule onOpenMobileMenu={openMobile} />}
        {activeModule === 'disk' && <DiskModule onOpenMobileMenu={openMobile} />}
        {activeModule === 'banker' && <BankerModule onOpenMobileMenu={openMobile} />}
      </main>
    </div>
  );
}

export default App;
