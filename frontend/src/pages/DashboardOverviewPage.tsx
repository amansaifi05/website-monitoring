import { useEffect, useState, useCallback, useMemo } from 'react';
import { useOutletContext } from 'react-router';
import { RefreshCw } from 'lucide-react';
import { StatsCards } from '@/components/dashboard/StatsCards';
import { MonitorTable } from '@/components/dashboard/MonitorTable';
import { RecentActivityPanel } from '@/components/dashboard/RecentActivityPanel';
import { MonitorModal } from '@/components/dashboard/MonitorModal';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  listMonitors,
  getDashboardStats,
  getRecentActivity,
  createMonitor,
  updateMonitor,
  deleteMonitor,
} from '@/services/websiteApi';
import type { Monitor, MonitorPayload, DashboardStats, ActivityItem } from '@/types/monitor';

type OutletContextType = {
  searchQuery: string;
  registerOnAdd: (callback: () => void) => () => void;
  triggerLiveCountRefresh: () => void;
};

export default function DashboardOverviewPage() {
  const { searchQuery, registerOnAdd, triggerLiveCountRefresh } = useOutletContext<OutletContextType>();
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modal / dialog states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMonitor, setEditingMonitor] = useState<Monitor | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const fetchOverviewData = useCallback(async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    setError(null);
    try {
      const [monitorList, dashboardStats, recentActivity] = await Promise.all([
        listMonitors(),
        getDashboardStats(),
        getRecentActivity(),
      ]);
      setMonitors(monitorList);
      setStats(dashboardStats);
      setActivity(recentActivity.items);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard overview data.');
    } finally {
      if (!isBackground) setLoading(false);
    }
  }, []);

  // Poll overview data
  useEffect(() => {
    fetchOverviewData();
    const interval = setInterval(() => {
      fetchOverviewData(true);
    }, 15000);
    return () => clearInterval(interval);
  }, [fetchOverviewData]);

  // Register Top Nav "Add Monitor" button click listener
  useEffect(() => {
    if (registerOnAdd) {
      const unsubscribe = registerOnAdd(() => {
        setEditingMonitor(null);
        setModalOpen(true);
      });
      return unsubscribe;
    }
  }, [registerOnAdd]);

  // Save monitor changes
  const handleSaveMonitor = async (payload: MonitorPayload, id?: string) => {
    setSaving(true);
    setError(null);
    try {
      if (id) {
        await updateMonitor(id, payload);
      } else {
        await createMonitor(payload);
      }
      await fetchOverviewData();
      if (triggerLiveCountRefresh) triggerLiveCountRefresh();
    } catch (err: any) {
      setError(err.message || 'Failed to save monitor.');
      throw err;
    } finally {
      setSaving(false);
    }
  };

  // Delete monitor
  const handleDeleteConfirm = async () => {
    if (!deleteId) return;
    setSaving(true);
    setError(null);
    try {
      await deleteMonitor(deleteId);
      setDeleteId(null);
      await fetchOverviewData();
      if (triggerLiveCountRefresh) triggerLiveCountRefresh();
    } catch (err: any) {
      setError(err.message || 'Failed to delete monitor.');
    } finally {
      setSaving(false);
    }
  };

  // Search filtering logic
  const filteredMonitors = useMemo(() => {
    if (!searchQuery.trim()) return monitors;
    const query = searchQuery.toLowerCase().trim();
    return monitors.filter((monitor) => {
      const nameMatch = monitor.name.toLowerCase().includes(query);
      const urlMatch = monitor.url.toLowerCase().includes(query);
      const statusMatch = monitor.current_status
        ? monitor.current_status.toLowerCase().includes(query)
        : false;
      const tagsMatch = monitor.tags
        ? monitor.tags.some((tag) => tag.toLowerCase().includes(query))
        : false;
      return nameMatch || urlMatch || statusMatch || tagsMatch;
    });
  }, [monitors, searchQuery]);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4">
      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      <StatsCards loading={loading} stats={stats} />

      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Operations</h2>
          <p className="text-sm text-muted-foreground">Monitor records and checks are loaded from PostgreSQL.</p>
        </div>
        <Button disabled={loading || saving} onClick={() => fetchOverviewData()} type="button" variant="outline">
          <RefreshCw className="size-4" />
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <MonitorTable
          loading={loading}
          monitors={filteredMonitors}
          onDelete={(id) => setDeleteId(id)}
          onEdit={(monitor) => {
            setEditingMonitor(monitor);
            setModalOpen(true);
          }}
          saving={saving}
        />
        <div className="space-y-4">
          <RecentActivityPanel activity={activity.slice(0, Math.max(1, filteredMonitors.length))} />
        </div>
      </div>

      <MonitorModal
        monitor={editingMonitor}
        onOpenChange={setModalOpen}
        onSave={handleSaveMonitor}
        open={modalOpen}
        saving={saving}
      />

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent className="liquid-glass">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Monitor</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this monitor? This will permanently remove the monitor and all its recorded check history from PostgreSQL. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleDeleteConfirm}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
