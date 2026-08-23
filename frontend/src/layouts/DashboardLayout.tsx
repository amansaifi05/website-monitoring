import { type ReactNode, useState } from 'react';

import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { DashboardTopNav } from '@/components/dashboard/DashboardTopNav';
import Footer from '@/sections/Footer';

type DashboardLayoutProps = {
  children: ReactNode;
  onAddMonitor: () => void;
  liveCount: number;
  activeTab: string;
  onTabChange: (tab: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  showAdd?: boolean;
};

export function DashboardLayout({
  children,
  onAddMonitor,
  liveCount,
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  showAdd = true,
}: DashboardLayoutProps) {
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="noise-overlay" />
      <div className="flex min-h-screen">
        <DashboardSidebar
          activeTab={activeTab}
          onTabChange={(tab) => {
            onTabChange(tab);
            setIsOpenMobile(false);
          }}
          isOpenMobile={isOpenMobile}
          onCloseMobile={() => setIsOpenMobile(false)}
          isCollapsed={isCollapsed}
          onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        />
        <div className={`flex min-w-0 flex-1 flex-col transition-all duration-300 ease-in-out ${isCollapsed ? 'lg:pl-20' : 'lg:pl-64'}`}>
          <DashboardTopNav
            onAddMonitor={onAddMonitor}
            liveCount={liveCount}
            onToggleMobileSidebar={() => setIsOpenMobile((prev) => !prev)}
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            showSearch={activeTab === 'dashboard' || activeTab === 'monitors'}
            showAdd={showAdd}
          />
          <main className="flex-1 px-4 py-4 sm:px-6 lg:px-8">{children}</main>
          <Footer variant="compact" />
        </div>
      </div>
    </div>
  );
}

