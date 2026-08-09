import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { AppSettings } from '@/types/monitor';

type SettingsPanelProps = {
  settings: AppSettings | null;
  saving: boolean;
  onSave: (settings: AppSettings) => Promise<void>;
};

export function SettingsPanel({ settings, saving, onSave }: SettingsPanelProps) {
  const [maxConcurrentChecks, setMaxConcurrentChecks] = useState<number | ''>(
    settings?.max_concurrent_checks ?? 50
  );

  useEffect(() => {
    if (settings) {
      setMaxConcurrentChecks(settings.max_concurrent_checks);
    }
  }, [settings]);

  const handleInputChange = (val: string) => {
    if (val === '') {
      setMaxConcurrentChecks('');
      return;
    }
    const num = Number(val);
    if (!isNaN(num)) {
      setMaxConcurrentChecks(num);
    }
  };

  const handleSave = () => {
    const val = Number(maxConcurrentChecks);
    const clamped = Math.max(1, Math.min(500, val || 50));
    onSave({ max_concurrent_checks: clamped });
    setMaxConcurrentChecks(clamped);
  };

  return (
    <section className="liquid-glass rounded-md p-4">
      <div className="relative z-10 space-y-4">
        <div>
          <h2 className="text-base font-semibold">Scheduler Settings</h2>
          <p className="mt-1 text-sm text-muted-foreground">Controls how many enabled websites can be checked in parallel.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            min={1}
            max={500}
            onChange={(event) => handleInputChange(event.target.value)}
            type="number"
            value={maxConcurrentChecks}
          />
          <Button
            disabled={saving || maxConcurrentChecks === ''}
            onClick={handleSave}
            type="button"
          >
            <Save className="size-4" />
            Save
          </Button>
        </div>
      </div>
    </section>
  );
}
