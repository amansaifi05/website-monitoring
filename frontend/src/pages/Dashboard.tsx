import { useState, useEffect, useCallback } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { getDashboardStats } from '@/services/websiteApi';

export default function Dashboard() {
  const location = useLocation();
  const navigate = useNavigate();

  // Extract activeTab from URL path (defaults to 'dashboard')
  const activeTab = location.pathname.split('/').pop() || 'dashboard';

  // Live count state
  const [liveCount, setLiveCount] = useState(0);

  // Search query state
  const [searchQuery, setSearchQuery] = useState('');

  // Callback registration for "Add Monitor" action
  const [onAddCallback, setOnAddCallback] = useState<(() => void) | null>(null);

  const registerOnAdd = useCallback((cb: () => void) => {
    setOnAddCallback(() => cb);
    return () => setOnAddCallback(null);
  }, []);

  const fetchLiveStats = useCallback(async () => {
    try {
      const stats = await getDashboardStats();
      setLiveCount(stats?.up_monitors ?? 0);
    } catch (err) {
      console.error('Failed to fetch live monitors count', err);
    }
  }, []);

  useEffect(() => {
    fetchLiveStats();
    const interval = setInterval(fetchLiveStats, 15000);
    return () => clearInterval(interval);
  }, [fetchLiveStats]);

  const handleTabChange = (tabId: string) => {
    if (tabId === 'dashboard') {
      navigate('/dashboard');
    } else {
      navigate(`/${tabId}`);
    }
  };

  const handleAddMonitor = () => {
    if (onAddCallback) {
      onAddCallback();
    }
  };

  return (
    <DashboardLayout
      liveCount={liveCount}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onAddMonitor={handleAddMonitor}
      showAdd={activeTab === 'dashboard' || activeTab === 'monitors'}
    >
      <Outlet
        context={{
          searchQuery,
          registerOnAdd,
          triggerLiveCountRefresh: fetchLiveStats,
        }}
      />
    </DashboardLayout>
  );
}
