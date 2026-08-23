import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  createMonitor,
  deleteMonitor,
  getDashboardStats,
  getRecentActivity,
  getSettings,
  listMonitors,
  updateMonitor,
  updateSettings,
} from '@/services/websiteApi';
import type { ActivityItem, AppSettings, DashboardStats, Monitor, MonitorPayload } from '@/types/monitor';

type DashboardData = {
  monitors: Monitor[];
  stats: DashboardStats | null;
  activity: ActivityItem[];
  settings: AppSettings | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  saveMonitor: (payload: MonitorPayload, id?: string) => Promise<void>;
  removeMonitor: (id: string) => Promise<void>;
  saveSettings: (settings: AppSettings) => Promise<void>;
};

export function useDashboardData(): DashboardData {
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    const [monitorList, dashboardStats, recentActivity, appSettings] = await Promise.all([
      listMonitors(),
      getDashboardStats(),
      getRecentActivity(),
      getSettings(),
    ]);
    setMonitors(monitorList);
    setStats(dashboardStats);
    setActivity(recentActivity.items);
    setSettings(appSettings);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load(isBackground = false) {
      if (!isBackground) setLoading(true);
      try {
        await refresh();
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
        }
      } finally {
        if (!cancelled && !isBackground) {
          setLoading(false);
        }
      }
    }

    load();
    const interval = window.setInterval(() => load(true), 15000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [refresh]);

  const saveMonitor = useCallback(
    async (payload: MonitorPayload, id?: string) => {
      setSaving(true);
      setError(null);
      try {
        if (id) {
          await updateMonitor(id, payload);
        } else {
          await createMonitor(payload);
        }
        await refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to save monitor.');
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [refresh],
  );

  const removeMonitor = useCallback(
    async (id: string) => {
      setSaving(true);
      setError(null);
      try {
        await deleteMonitor(id);
        await refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to delete monitor.');
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [refresh],
  );

  const saveSettings = useCallback(
    async (nextSettings: AppSettings) => {
      setSaving(true);
      setError(null);
      try {
        const updated = await updateSettings(nextSettings);
        setSettings(updated);
        await refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to update settings.');
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [refresh],
  );

  return useMemo(
    () => ({
      monitors,
      stats,
      activity,
      settings,
      loading,
      saving,
      error,
      refresh,
      saveMonitor,
      removeMonitor,
      saveSettings,
    }),
    [activity, error, loading, monitors, refresh, removeMonitor, saveMonitor, saveSettings, saving, settings, stats],
  );
}
