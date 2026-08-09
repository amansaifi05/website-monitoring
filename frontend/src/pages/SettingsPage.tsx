import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { SettingsPanel } from '@/components/dashboard/SettingsPanel';
import { UserManagementPanel } from '@/components/dashboard/UserManagementPanel';
import { useAuth } from '@/context/AuthContext';
import { getSettings, updateSettings } from '@/services/websiteApi';
import type { AppSettings } from '@/types/monitor';

export default function SettingsPage() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSettings = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getSettings();
      setSettings(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSaveSettings = async (nextSettings: AppSettings) => {
    setSaving(true);
    setError(null);
    try {
      const updated = await updateSettings(nextSettings);
      setSettings(updated);
    } catch (err: any) {
      setError(err.message || 'Failed to save settings.');
      throw err;
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <RefreshCw className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        {user?.role === 'SUPER_ADMIN' ? (
          <UserManagementPanel />
        ) : (
          <div className="liquid-glass rounded-md p-6 text-center text-muted-foreground">
            Only the Super Admin has access to user list and invites.
          </div>
        )}
        <div className="space-y-4">
          <SettingsPanel onSave={handleSaveSettings} saving={saving} settings={settings} />
        </div>
      </div>
    </div>
  );
}
