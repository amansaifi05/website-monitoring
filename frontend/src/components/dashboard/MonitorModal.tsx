import { type FormEvent, type ReactNode, useEffect, useState } from 'react';
import { Info, Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { Slider } from '@/components/ui/slider';
import type { Monitor, MonitorPayload } from '@/types/monitor';
import { useAuth } from '@/context/AuthContext';

const fieldDescriptions: Record<string, ReactNode> = {
  'Website Name': 'A descriptive label for this monitor (e.g. My API Server).',
  'Website URL': 'The full HTTP/HTTPS URL of the service to monitor (e.g. https://api.mycompany.com).',
  'Check Interval': 'How frequently (in seconds) the service is probed. Minimum is 30 seconds.',
  'Timeout': 'The maximum time (in seconds) to wait for a response before marking the check as failed.',
  'Monitoring Region': 'The geographical location from which health checks will be executed.',
  'Tags': 'Comma-separated labels to organize and filter your monitors (e.g. api, production).',
  'DNS Timeout': 'The maximum duration in seconds allowed for DNS resolution before failing.',
  'SSL Timeout': 'The maximum duration in seconds allowed for the SSL/TLS handshake before failing.',
  'Specific Alert Email': 'Optional email address(es) to notify. Add individual emails to the list below. If empty, global team alerts will be sent instead.',
  'Alert Preset': (
    <div className="space-y-2 text-[11px] leading-relaxed">
      <p className="font-semibold text-xs border-b border-border/40 pb-1 mb-1">Alert Presets:</p>
      <p className="mb-1">Choose a preset configuration.</p>
      <p className="mb-2"><strong>Select alert mode</strong> for continuous down sites. Customize notification cooldown & reminder values using the sliders below:</p>
      <div>
        <span className="font-semibold text-primary">⚖️ Default (Customizable)</span>:
        <ul className="list-disc list-inside ml-2 text-muted-foreground">
          <li>Cooldown: 30 min (customizable)</li>
          <li>Escalates: 60 min (customizable)</li>
          <li>Reminders: 30m, 60m, 180m, 360m, 720m... (customizable)</li>
        </ul>
      </div>
      <div>
        <span className="font-semibold text-yellow-500">⚡ Critical Services</span>:
        <ul className="list-disc list-inside ml-2 text-muted-foreground">
          <li>Cooldown: 5 min</li>
          <li>Escalates: 15 min</li>
          <li>Reminders: 5m, 15m, 30m, 60m, 120m, 240m...</li>
        </ul>
      </div>
      <div>
        <span className="font-semibold text-blue-500">🌐 Business Websites</span>:
        <ul className="list-disc list-inside ml-2 text-muted-foreground">
          <li>Cooldown: 15 min</li>
          <li>Escalates: 30 min</li>
          <li>Reminders: 15m, 30m, 60m, 180m, 360m...</li>
        </ul>
      </div>
      <div>
        <span className="font-semibold text-purple-500">🧪 Development/Staging</span>:
        <ul className="list-disc list-inside ml-2 text-muted-foreground">
          <li>Cooldown: 60 min</li>
          <li>Escalates: 120 min</li>
          <li>Reminders: 60m, 120m, 240m, 480m...</li>
        </ul>
      </div>
    </div>
  ),
  'Response Time Threshold': 'If a check takes longer than this value (in milliseconds), a SLOW response event is flagged (0 to disable).',
  'Notification Cooldown': 'The minimum duration to wait before sending another DOWN email alert for this service.',
  'Reminder Interval': 'How often to resend DOWN alert emails if the service remains unreachable.',
  'Alert Level / Severity': (
    <div className="space-y-2 text-[11px] leading-relaxed">
      <p className="font-semibold text-xs border-b border-border/40 pb-1 mb-1">Severity & Escalation Rules:</p>
      <div>
        <span className="font-semibold text-yellow-500">🟡 LOW</span>: Alerts owner only. No progressive reminders, no global team escalation.
      </div>
      <div>
        <span className="font-semibold text-orange-500">🟠 MEDIUM</span>: Alerts owner. Escalates globally after 3 hours. Standard reminders.
      </div>
      <div>
        <span className="font-semibold text-red-500">🔴 HIGH</span>: Alerts owner. Escalates globally after 1 hour. Progressive reminders.
      </div>
      <div>
        <span className="font-semibold text-destructive">🚨 CRITICAL</span>: Alerts owner + all global team members immediately. Accelerated reminders.
      </div>
    </div>
  ),
};

const regions = ['US-East', 'US-West', 'EU-West', 'AP-South', 'Asia-Pacific'];

const alertPresets = [
  { value: 'default', label: '⚖️ Default (Customizable)', cooldown: 30, reminder: 30 },
  { value: 'critical', label: '⚡ Critical Services', cooldown: 5, reminder: 5 },
  { value: 'business', label: '🌐 Business Websites', cooldown: 15, reminder: 15 },
  { value: 'development', label: '🧪 Development/Staging', cooldown: 60, reminder: 60 },
];

type MonitorModalProps = {
  open: boolean;
  monitor: Monitor | null;
  saving: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (payload: MonitorPayload, id?: string) => Promise<void>;
};

const defaultForm: MonitorPayload = {
  name: '',
  url: '',
  check_interval: 60,
  timeout: 10,
  monitoring_region: 'AP-South',
  tags: [],
  enabled: true,
  enable_alerts: true,
  alert_email: '',
  response_time_threshold: 0,
  recovery_notification: true,
  dns_timeout: 5,
  ssl_timeout: 5,
  notification_cooldown_minutes: 30,
  reminder_interval_minutes: 30,
  alert_preset: 'default',
};

export function MonitorModal({ open, monitor, saving, onOpenChange, onSave }: MonitorModalProps) {
  const { user } = useAuth();
  const [form, setForm] = useState<MonitorPayload>(defaultForm);
  const [tagText, setTagText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checkIntervalInput, setCheckIntervalInput] = useState<string>('60');
  const [isFocused, setIsFocused] = useState(false);

  const [timeoutInput, setTimeoutInput] = useState<string>('10');
  const [isTimeoutFocused, setIsTimeoutFocused] = useState(false);

  const [dnsTimeoutInput, setDnsTimeoutInput] = useState<string>('5');
  const [isDnsTimeoutFocused, setIsDnsTimeoutFocused] = useState(false);

  const [sslTimeoutInput, setSslTimeoutInput] = useState<string>('5');
  const [isSslTimeoutFocused, setIsSslTimeoutFocused] = useState(false);

  const [thresholdInput, setThresholdInput] = useState<string>('0');
  const [isThresholdFocused, setIsThresholdFocused] = useState(false);

  const [cooldownInput, setCooldownInput] = useState<string>('1800');
  const [isCooldownFocused, setIsCooldownFocused] = useState(false);

  const [reminderInput, setReminderInput] = useState<string>('1800');
  const [isReminderFocused, setIsReminderFocused] = useState(false);

  const [showRecoveryHelp, setShowRecoveryHelp] = useState(false);
  const [showEnabledHelp, setShowEnabledHelp] = useState(false);

  // Specific Alert Emails List state
  const [alertEmailInput, setAlertEmailInput] = useState('');
  const [alertEmailsList, setAlertEmailsList] = useState<string[]>([]);
  const [emailInputError, setEmailInputError] = useState<string | null>(null);

  useEffect(() => {
    if (monitor && open) {
      setForm({
        name: monitor.name,
        url: monitor.url,
        check_interval: monitor.check_interval,
        timeout: monitor.timeout,
        monitoring_region: monitor.monitoring_region,
        tags: monitor.tags,
        enabled: monitor.enabled,
        enable_alerts: monitor.enable_alerts ?? true,
        alert_email: monitor.alert_email ?? '',
        response_time_threshold: monitor.response_time_threshold ?? 0,
        recovery_notification: monitor.recovery_notification ?? true,
        dns_timeout: monitor.dns_timeout ?? 5,
        ssl_timeout: monitor.ssl_timeout ?? 5,
        notification_cooldown_minutes: monitor.notification_cooldown_minutes ?? 30,
        reminder_interval_minutes: monitor.reminder_interval_minutes ?? 30,
        alert_preset: monitor.alert_preset ?? 'default',
      });
      setTagText(monitor.tags.join(', '));
      setCheckIntervalInput(monitor.check_interval.toString());
      setTimeoutInput(monitor.timeout.toString());
      setDnsTimeoutInput((monitor.dns_timeout ?? 5).toString());
      setSslTimeoutInput((monitor.ssl_timeout ?? 5).toString());
      setThresholdInput((monitor.response_time_threshold ?? 0).toString());
      setCooldownInput(((monitor.notification_cooldown_minutes ?? 30) * 60).toString());
      setReminderInput(((monitor.reminder_interval_minutes ?? 30) * 60).toString());

      // Parse emails list
      const list = monitor.alert_email
        ? monitor.alert_email.split(',').map((e) => e.trim()).filter(Boolean)
        : [];
      setAlertEmailsList(list);
    } else if (open) {
      setForm(defaultForm);
      setTagText('');
      setCheckIntervalInput(defaultForm.check_interval.toString());
      setTimeoutInput(defaultForm.timeout.toString());
      setDnsTimeoutInput(defaultForm.dns_timeout.toString());
      setSslTimeoutInput(defaultForm.ssl_timeout.toString());
      setThresholdInput(defaultForm.response_time_threshold.toString());
      setCooldownInput((defaultForm.notification_cooldown_minutes * 60).toString());
      setReminderInput((defaultForm.reminder_interval_minutes * 60).toString());

      setAlertEmailsList([]);
    }
    setAlertEmailInput('');
    setEmailInputError(null);
  }, [monitor, open]);

  const handleAddAlertEmail = (e: React.MouseEvent<HTMLButtonElement> | React.FormEvent) => {
    e.preventDefault();
    setEmailInputError(null);
    const cleaned = alertEmailInput.trim();
    if (cleaned === '') return;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleaned)) {
      setEmailInputError('Invalid email format');
      return;
    }

    if (alertEmailsList.includes(cleaned)) {
      setEmailInputError('Email is already in the list');
      return;
    }

    setAlertEmailsList((prev) => [...prev, cleaned]);
    setAlertEmailInput('');
  };

  const handleRemoveAlertEmail = (emailToRemove: string) => {
    setAlertEmailsList((prev) => prev.filter((email) => email !== emailToRemove));
  };

  const formatIntervalUnit = (seconds: number): string => {
    if (!seconds || isNaN(seconds) || seconds <= 0) return '';
    if (seconds < 60) {
      return `${seconds}seconds`;
    }
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    const pad = (num: number) => num.toString().padStart(2, '0');
    if (hrs > 0) {
      return `${pad(hrs)}hrs :${pad(mins)}min :${pad(secs)}sec`;
    }
    return `${pad(mins)}min :${pad(secs)}sec`;
  };

  const formatSecondsUnit = (seconds: number): string => {
    if (!seconds || isNaN(seconds) || seconds <= 0) return '';
    return seconds === 1 ? '1second' : `${seconds}seconds`;
  };

  const formatMsUnit = (ms: number): string => {
    if (isNaN(ms) || ms < 0) return '0ms';
    return `${ms}ms`;
  };

  const handleCheckIntervalInputChange = (valStr: string) => {
    if (valStr === '' || /^\d+$/.test(valStr)) {
      setCheckIntervalInput(valStr);
      const num = Number(valStr);
      if (valStr !== '' && !isNaN(num)) {
        setForm((current) => ({ ...current, check_interval: num }));
      } else {
        setForm((current) => ({ ...current, check_interval: 0 }));
      }
    }
  };

  const handleTimeoutInputChange = (valStr: string) => {
    if (valStr === '' || /^\d+$/.test(valStr)) {
      setTimeoutInput(valStr);
      const num = Number(valStr);
      if (valStr !== '' && !isNaN(num)) {
        setForm((current) => ({ ...current, timeout: num }));
      } else {
        setForm((current) => ({ ...current, timeout: 0 }));
      }
    }
  };

  const handleDnsTimeoutInputChange = (valStr: string) => {
    if (valStr === '' || /^\d+$/.test(valStr)) {
      setDnsTimeoutInput(valStr);
      const num = Number(valStr);
      if (valStr !== '' && !isNaN(num)) {
        setForm((current) => ({ ...current, dns_timeout: num }));
      } else {
        setForm((current) => ({ ...current, dns_timeout: 0 }));
      }
    }
  };

  const handleSslTimeoutInputChange = (valStr: string) => {
    if (valStr === '' || /^\d+$/.test(valStr)) {
      setSslTimeoutInput(valStr);
      const num = Number(valStr);
      if (valStr !== '' && !isNaN(num)) {
        setForm((current) => ({ ...current, ssl_timeout: num }));
      } else {
        setForm((current) => ({ ...current, ssl_timeout: 0 }));
      }
    }
  };

  const handleThresholdInputChange = (valStr: string) => {
    if (valStr === '' || /^\d+$/.test(valStr)) {
      setThresholdInput(valStr);
      const num = Number(valStr);
      if (valStr !== '' && !isNaN(num)) {
        setForm((current) => ({ ...current, response_time_threshold: num }));
      } else {
        setForm((current) => ({ ...current, response_time_threshold: 0 }));
      }
    }
  };

  const handleCooldownInputChange = (valStr: string) => {
    if (valStr === '' || /^\d+$/.test(valStr)) {
      setCooldownInput(valStr);
      const num = Number(valStr);
      if (valStr !== '' && !isNaN(num)) {
        setForm((current) => ({ ...current, notification_cooldown_minutes: Math.round(num / 60) }));
      } else {
        setForm((current) => ({ ...current, notification_cooldown_minutes: 0 }));
      }
    }
  };

  const handleReminderInputChange = (valStr: string) => {
    if (valStr === '' || /^\d+$/.test(valStr)) {
      setReminderInput(valStr);
      const num = Number(valStr);
      if (valStr !== '' && !isNaN(num)) {
        setForm((current) => ({ ...current, reminder_interval_minutes: Math.round(num / 60) }));
      } else {
        setForm((current) => ({ ...current, reminder_interval_minutes: 0 }));
      }
    }
  };

  const handlePresetChange = (presetValue: string) => {
    const preset = alertPresets.find((p) => p.value === presetValue) || alertPresets[0];
    setForm((current) => ({
      ...current,
      alert_preset: preset.value,
      notification_cooldown_minutes: preset.cooldown,
      reminder_interval_minutes: preset.reminder,
    }));
    setCooldownInput((preset.cooldown * 60).toString());
    setReminderInput((preset.reminder * 60).toString());
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const payload = {
      ...form,
      alert_email: alertEmailsList.join(','),
      tags: tagText
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    };

    try {
      await onSave(payload, monitor?.id);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save monitor.');
    }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="liquid-glass max-h-[95vh] sm:max-h-[90vh] overflow-y-auto p-4 sm:p-6 sm:max-w-2xl" data-lenis-prevent>
        <form className="relative z-10 space-y-4 sm:space-y-5" onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{monitor ? 'Edit Monitor' : 'Add Monitor'}</DialogTitle>
          </DialogHeader>

          <div className="grid gap-3 sm:gap-4 sm:grid-cols-2">
            <Field label="Website Name">
              <Input
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                required
                value={form.name}
              />
            </Field>
            <Field label="Website URL">
              <Input
                onChange={(event) => setForm((current) => ({ ...current, url: event.target.value }))}
                placeholder="https://example.com"
                required
                type="url"
                value={form.url}
              />
            </Field>
            <Field label="Check Interval">
              <div className="space-y-2.5 rounded-lg border border-border/50 bg-card/20 p-3 sm:p-4">
                <Input
                  type="text"
                  inputMode="numeric"
                  value={isFocused ? checkIntervalInput : formatIntervalUnit(form.check_interval)}
                  onFocus={() => {
                    setIsFocused(true);
                    setCheckIntervalInput(form.check_interval ? form.check_interval.toString() : '');
                  }}
                  onChange={(e) => handleCheckIntervalInputChange(e.target.value)}
                  onBlur={() => {
                    setIsFocused(false);
                    let num = Number(checkIntervalInput);
                    if (isNaN(num) || num < 30) num = 30;
                    if (num > 86400) num = 86400;
                    setCheckIntervalInput(num.toString());
                    setForm((current) => ({ ...current, check_interval: num }));
                  }}
                  className="w-full text-center font-mono"
                  required
                />
                <div className="pt-2 px-1">
                  <Slider
                    min={30}
                    max={86400}
                    step={1}
                    value={[form.check_interval || 30]}
                    onValueChange={(vals) => {
                      const val = vals[0];
                      setCheckIntervalInput(val.toString());
                      setForm((current) => ({ ...current, check_interval: val }));
                    }}
                  />
                </div>
              </div>
            </Field>
            <Field label="Timeout">
              <div className="space-y-2.5 rounded-lg border border-border/50 bg-card/20 p-3 sm:p-4">
                <Input
                  type="text"
                  inputMode="numeric"
                  value={isTimeoutFocused ? timeoutInput : formatSecondsUnit(form.timeout)}
                  onFocus={() => {
                    setIsTimeoutFocused(true);
                    setTimeoutInput(form.timeout ? form.timeout.toString() : '');
                  }}
                  onChange={(e) => handleTimeoutInputChange(e.target.value)}
                  onBlur={() => {
                    setIsTimeoutFocused(false);
                    let num = Number(timeoutInput);
                    if (isNaN(num) || num < 1) num = 1;
                    if (num > 60) num = 60;
                    setTimeoutInput(num.toString());
                    setForm((current) => ({ ...current, timeout: num }));
                  }}
                  className="w-full text-center font-mono"
                  required
                />
                <div className="pt-2 px-1">
                  <Slider
                    min={1}
                    max={60}
                    step={1}
                    value={[form.timeout || 10]}
                    onValueChange={(vals) => {
                      const val = vals[0];
                      setTimeoutInput(val.toString());
                      setForm((current) => ({ ...current, timeout: val }));
                    }}
                  />
                </div>
              </div>
            </Field>
            <Field label="Monitoring Region">
              <Select
                onValueChange={(value) => setForm((current) => ({ ...current, monitoring_region: value }))}
                value={form.monitoring_region}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {regions.map((region) => (
                    <SelectItem key={region} value={region}>
                      {region}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Tags">
              <Input onChange={(event) => setTagText(event.target.value)} placeholder="api, production" value={tagText} />
            </Field>
            {user?.role === 'SUPER_ADMIN' && (
              <>
                <Field label="DNS Timeout">
                  <div className="space-y-2.5 rounded-lg border border-border/50 bg-card/20 p-3 sm:p-4">
                    <Input
                      type="text"
                      inputMode="numeric"
                      value={isDnsTimeoutFocused ? dnsTimeoutInput : formatSecondsUnit(form.dns_timeout)}
                      onFocus={() => {
                        setIsDnsTimeoutFocused(true);
                        setDnsTimeoutInput(form.dns_timeout ? form.dns_timeout.toString() : '');
                      }}
                      onChange={(e) => handleDnsTimeoutInputChange(e.target.value)}
                      onBlur={() => {
                        setIsDnsTimeoutFocused(false);
                        let num = Number(dnsTimeoutInput);
                        if (isNaN(num) || num < 1) num = 1;
                        if (num > 10) num = 10;
                        setDnsTimeoutInput(num.toString());
                        setForm((current) => ({ ...current, dns_timeout: num }));
                      }}
                      className="w-full text-center font-mono"
                      required
                    />
                    <div className="pt-2 px-1">
                      <Slider
                        min={1}
                        max={10}
                        step={1}
                        value={[form.dns_timeout || 5]}
                        onValueChange={(vals) => {
                          const val = vals[0];
                          setDnsTimeoutInput(val.toString());
                          setForm((current) => ({ ...current, dns_timeout: val }));
                        }}
                      />
                    </div>
                  </div>
                </Field>
                <Field label="SSL Timeout">
                  <div className="space-y-2.5 rounded-lg border border-border/50 bg-card/20 p-3 sm:p-4">
                    <Input
                      type="text"
                      inputMode="numeric"
                      value={isSslTimeoutFocused ? sslTimeoutInput : formatSecondsUnit(form.ssl_timeout)}
                      onFocus={() => {
                        setIsSslTimeoutFocused(true);
                        setSslTimeoutInput(form.ssl_timeout ? form.ssl_timeout.toString() : '');
                      }}
                      onChange={(e) => handleSslTimeoutInputChange(e.target.value)}
                      onBlur={() => {
                        setIsSslTimeoutFocused(false);
                        let num = Number(sslTimeoutInput);
                        if (isNaN(num) || num < 1) num = 1;
                        if (num > 10) num = 10;
                        setSslTimeoutInput(num.toString());
                        setForm((current) => ({ ...current, ssl_timeout: num }));
                      }}
                      className="w-full text-center font-mono"
                      required
                    />
                    <div className="pt-2 px-1">
                      <Slider
                        min={1}
                        max={10}
                        step={1}
                        value={[form.ssl_timeout || 5]}
                        onValueChange={(vals) => {
                          const val = vals[0];
                          setSslTimeoutInput(val.toString());
                          setForm((current) => ({ ...current, ssl_timeout: val }));
                        }}
                      />
                    </div>
                  </div>
                </Field>
              </>
            )}
          </div>

          <div className="border-t border-border/50 pt-4">
            <h3 className="mb-3 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Alert Settings</h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-md border border-border/70 bg-card/50 p-3">
                <div className="flex items-center gap-1.5">
                  <Label htmlFor="enable_alerts">Enable Email Alerts</Label>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button type="button" className="text-muted-foreground hover:text-foreground transition-colors p-0.5 rounded focus-visible:outline-none">
                          <Info className="h-3.5 w-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-[250px] p-2 text-xs bg-popover text-popover-foreground border border-border">
                        Toggle whether to queue and send email alerts when this service transitions to DOWN or UP.
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <Switch
                  checked={form.enable_alerts}
                  id="enable_alerts"
                  onCheckedChange={(checked) => setForm((current) => ({ ...current, enable_alerts: checked }))}
                />
              </div>

              {form.enable_alerts && (
                <div className="grid gap-4 sm:grid-cols-2 mt-2">
                  <div className="sm:col-span-2">
                    <Field label="Alert Preset">
                      <Select
                        onValueChange={handlePresetChange}
                        value={form.alert_preset || 'default'}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {alertPresets.map((preset) => (
                            <SelectItem key={preset.value} value={preset.value}>
                              {preset.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                  <div className="sm:col-span-2 space-y-2.5">
                    <Field label="Specific Alert Email">
                      <div className="flex gap-2">
                        <Input
                          type="text"
                          placeholder="e.g. alerts@company.com"
                          value={alertEmailInput}
                          onChange={(e) => setAlertEmailInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddAlertEmail(e);
                            }
                          }}
                          className={`w-full ${emailInputError ? 'border-red-500/50 focus:ring-red-500/30' : ''}`}
                        />
                        <Button
                          type="button"
                          onClick={handleAddAlertEmail}
                          size="icon"
                          className="shrink-0 bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                          <Plus className="size-4" />
                        </Button>
                      </div>
                      {emailInputError && (
                        <p className="text-xs text-destructive mt-1">{emailInputError}</p>
                      )}
                    </Field>

                    {/* Alert Emails List */}
                    {alertEmailsList.length > 0 && (
                      <div className="space-y-2 max-h-[160px] overflow-y-auto rounded-md border border-border/40 bg-card/10 p-2.5">
                        {alertEmailsList.map((email) => (
                          <div
                            key={email}
                            className="flex items-center justify-between rounded-md border border-border/40 bg-card/25 px-3 py-1.5 text-xs font-mono"
                          >
                            <span className="truncate">{email}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveAlertEmail(email)}
                              className="text-muted-foreground hover:text-destructive transition-colors"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <Field label="Response Time Threshold">
                    <div className="space-y-2.5 rounded-lg border border-border/50 bg-card/20 p-3 sm:p-4">
                      <Input
                        type="text"
                        inputMode="numeric"
                        value={isThresholdFocused ? thresholdInput : formatMsUnit(form.response_time_threshold)}
                        onFocus={() => {
                          setIsThresholdFocused(true);
                          setThresholdInput(form.response_time_threshold !== undefined ? form.response_time_threshold.toString() : '0');
                        }}
                        onChange={(e) => handleThresholdInputChange(e.target.value)}
                        onBlur={() => {
                          setIsThresholdFocused(false);
                          let num = Number(thresholdInput);
                          if (isNaN(num) || num < 0) num = 0;
                          if (num > 10000) num = 10000;
                          num = Math.round(num / 100) * 100;
                          setThresholdInput(num.toString());
                          setForm((current) => ({ ...current, response_time_threshold: num }));
                        }}
                        className="w-full text-center font-mono"
                        placeholder="e.g. 1000 (0 to disable)"
                      />
                      <div className="pt-2 px-1">
                        <Slider
                          min={0}
                          max={10000}
                          step={100}
                          value={[form.response_time_threshold ?? 0]}
                          onValueChange={(vals) => {
                            const val = vals[0];
                            setThresholdInput(val.toString());
                            setForm((current) => ({ ...current, response_time_threshold: val }));
                          }}
                        />
                      </div>
                    </div>
                  </Field>
                  {(!form.alert_preset || form.alert_preset === 'default') && (
                    <>
                      <Field label="Notification Cooldown">
                        <div className="space-y-2.5 rounded-lg border border-border/50 bg-card/20 p-3 sm:p-4">
                          <Input
                            type="text"
                            inputMode="numeric"
                            value={isCooldownFocused ? cooldownInput : formatIntervalUnit((form.notification_cooldown_minutes || 30) * 60)}
                            onFocus={() => {
                              setIsCooldownFocused(true);
                              setCooldownInput(form.notification_cooldown_minutes ? (form.notification_cooldown_minutes * 60).toString() : '1800');
                            }}
                            onChange={(e) => handleCooldownInputChange(e.target.value)}
                            onBlur={() => {
                              setIsCooldownFocused(false);
                              let num = Number(cooldownInput);
                              if (isNaN(num) || num < 60) num = 60;
                              if (num > 86400) num = 86400;
                              num = Math.round(num / 60) * 60;
                              setCooldownInput(num.toString());
                              setForm((current) => {
                                const cooldownMins = Math.round(num / 60);
                                const currentReminder = current.reminder_interval_minutes || 30;
                                const newReminder = currentReminder < cooldownMins ? cooldownMins : currentReminder;
                                return {
                                  ...current,
                                  notification_cooldown_minutes: cooldownMins,
                                  reminder_interval_minutes: newReminder,
                                };
                              });
                            }}
                            className="w-full text-center font-mono"
                            required
                          />
                          <div className="pt-2 px-1">
                            <Slider
                              min={60}
                              max={86400}
                              step={60}
                              value={[(form.notification_cooldown_minutes || 30) * 60]}
                              onValueChange={(vals) => {
                                const val = vals[0];
                                setCooldownInput(val.toString());
                                setForm((current) => {
                                  const cooldownMins = Math.round(val / 60);
                                  const currentReminder = current.reminder_interval_minutes || 30;
                                  const newReminder = currentReminder < cooldownMins ? cooldownMins : currentReminder;
                                  return {
                                    ...current,
                                    notification_cooldown_minutes: cooldownMins,
                                    reminder_interval_minutes: newReminder,
                                  };
                                });
                              }}
                            />
                          </div>
                        </div>
                      </Field>
                      <Field label="Reminder Interval">
                        <div className="space-y-2.5 rounded-lg border border-border/50 bg-card/20 p-3 sm:p-4">
                          <Input
                            type="text"
                            inputMode="numeric"
                            value={isReminderFocused ? reminderInput : formatIntervalUnit((form.reminder_interval_minutes || 30) * 60)}
                            onFocus={() => {
                              setIsReminderFocused(true);
                              setReminderInput(form.reminder_interval_minutes ? (form.reminder_interval_minutes * 60).toString() : '1800');
                            }}
                            onChange={(e) => handleReminderInputChange(e.target.value)}
                            onBlur={() => {
                              setIsReminderFocused(false);
                              let num = Number(reminderInput);
                              const minSeconds = (form.notification_cooldown_minutes || 30) * 60;
                              if (isNaN(num) || num < minSeconds) num = minSeconds;
                              if (num > 86400) num = 86400;
                              num = Math.round(num / 60) * 60;
                              setReminderInput(num.toString());
                              setForm((current) => ({ ...current, reminder_interval_minutes: Math.round(num / 60) }));
                            }}
                            className="w-full text-center font-mono"
                            required
                          />
                          <div className="pt-2 px-1">
                            <Slider
                              min={(form.notification_cooldown_minutes || 1) * 60}
                              max={86400}
                              step={60}
                              value={[Math.max(form.reminder_interval_minutes || 30, form.notification_cooldown_minutes || 30) * 60]}
                              onValueChange={(vals) => {
                                const val = vals[0];
                                setReminderInput(val.toString());
                                setForm((current) => ({ ...current, reminder_interval_minutes: Math.round(val / 60) }));
                              }}
                            />
                          </div>
                        </div>
                      </Field>
                    </>
                  )}
                  <div className="flex flex-col gap-1 w-full sm:col-span-2 pt-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Label htmlFor="recovery_notification">Send Recovery Alert</Label>
                        {/* Desktop: Hover Tooltip */}
                        <div className="hidden sm:block">
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button type="button" className="text-muted-foreground hover:text-foreground transition-colors p-0.5 rounded focus-visible:outline-none">
                                  <Info className="h-3.5 w-3.5" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-[250px] p-2 text-xs bg-popover text-popover-foreground border border-border">
                                Send a notification when the service recovers and status becomes UP.
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                        
                        {/* Mobile: Tap Toggle Trigger */}
                        <button 
                          type="button" 
                          onClick={() => setShowRecoveryHelp(!showRecoveryHelp)} 
                          className={`p-0.5 rounded transition-colors sm:hidden ${showRecoveryHelp ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                        >
                          <Info className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <Switch
                        checked={form.recovery_notification}
                        id="recovery_notification"
                        onCheckedChange={(checked) => setForm((current) => ({ ...current, recovery_notification: checked }))}
                      />
                    </div>
                    
                    {/* Mobile: Inline Help Description */}
                    {showRecoveryHelp && (
                      <p className="text-xs text-muted-foreground bg-accent/20 border border-border/40 rounded-md p-2.5 mt-1 sm:hidden animate-in fade-in slide-in-from-top-1 duration-200">
                        Send a notification when the service recovers and status becomes UP.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1 w-full rounded-md border border-border/70 bg-card/50 p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Label htmlFor="enabled">Enable Monitoring</Label>
                {/* Desktop: Hover Tooltip */}
                <div className="hidden sm:block">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button type="button" className="text-muted-foreground hover:text-foreground transition-colors p-0.5 rounded focus-visible:outline-none">
                          <Info className="h-3.5 w-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-[250px] p-2 text-xs bg-popover text-popover-foreground border border-border">
                        Toggle active polling of this website. If disabled, checks will be paused.
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                
                {/* Mobile: Tap Toggle Trigger */}
                <button 
                  type="button" 
                  onClick={() => setShowEnabledHelp(!showEnabledHelp)} 
                  className={`p-0.5 rounded transition-colors sm:hidden ${showEnabledHelp ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </div>
              <Switch
                checked={form.enabled}
                id="enabled"
                onCheckedChange={(checked) => setForm((current) => ({ ...current, enabled: checked }))}
              />
            </div>
            
            {/* Mobile: Inline Help Description */}
            {showEnabledHelp && (
              <p className="text-xs text-muted-foreground bg-accent/20 border border-border/40 rounded-md p-2.5 mt-1 sm:hidden animate-in fade-in slide-in-from-top-1 duration-200">
                Toggle active polling of this website. If disabled, checks will be paused.
              </p>
            )}
          </div>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}

          <DialogFooter>
            <Button onClick={() => onOpenChange(false)} type="button" variant="outline">
              Cancel
            </Button>
            <Button disabled={saving} type="submit">
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  const [showMobileHelp, setShowMobileHelp] = useState(false);
  const description = fieldDescriptions[label];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <Label>{label}</Label>
        {description && (
          <>
            {/* Desktop: Hover Tooltip */}
            <div className="hidden sm:block">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button type="button" className="text-muted-foreground hover:text-foreground transition-colors p-0.5 rounded focus-visible:outline-none">
                      <Info className="h-3.5 w-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-[250px] p-2 text-xs bg-popover text-popover-foreground border border-border">
                    {description}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            
            {/* Mobile: Tap Toggle Trigger */}
            <button 
              type="button" 
              onClick={() => setShowMobileHelp(!showMobileHelp)} 
              className={`p-0.5 rounded transition-colors sm:hidden ${showMobileHelp ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <Info className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>
      
      {/* Mobile: Inline Help Description */}
      {description && showMobileHelp && (
        <p className="text-xs text-muted-foreground bg-accent/20 border border-border/40 rounded-md p-2.5 mt-1 sm:hidden animate-in fade-in slide-in-from-top-1 duration-200">
          {description}
        </p>
      )}
      
      {children}
    </div>
  );
}

