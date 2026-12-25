import { useEffect, useState } from 'react';
import { Mail, Plus, Trash2, Send, Save, RefreshCw, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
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
  getNotificationSettings,
  updateNotificationSettings,
  sendTestEmail,
  listRecipients,
  addRecipient,
  deleteRecipient,
  getNotificationHistory
} from '@/services/websiteApi';
import type { NotificationSettings, Recipient, EmailHistoryItem } from '@/types/monitor';

export default function NotificationsPage() {
  const [settings, setSettings] = useState<NotificationSettings>({
    smtp_host: '',
    smtp_port: 587,
    smtp_username: '',
    smtp_password: '',
    smtp_from_email: '',
    smtp_from_name: 'Website Monitoring Alert',
    email_notifications_enabled: false,
    send_down_alerts: true,
    send_recovery_alerts: true,
    cooldown_minutes: 15,
    consecutive_failure_threshold: 3,
    retry_count: 3,
  });

  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [history, setHistory] = useState<EmailHistoryItem[]>([]);
  const [newRecipient, setNewRecipient] = useState('');
  const [testEmail, setTestEmail] = useState('');

  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [addingRecipient, setAddingRecipient] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [settingsData, recipientsData, historyData] = await Promise.all([
        getNotificationSettings(),
        listRecipients(),
        getNotificationHistory(50),
      ]);
      setSettings(settingsData);
      setRecipients(recipientsData);
      setHistory(historyData);
    } catch (err) {
      showMsg(err instanceof Error ? err.message : 'Failed to fetch data.', 'error');
    } finally {
      setLoading(false);
    }
  }

  function showMsg(text: string, type: 'success' | 'error') {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 5000);
  }

  async function handleSaveSettings(event: React.FormEvent) {
    event.preventDefault();
    setSavingSettings(true);
    try {
      const updated = await updateNotificationSettings(settings);
      setSettings(updated);
      showMsg('Notification settings saved successfully!', 'success');
    } catch (err) {
      showMsg(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleAddRecipient(event: React.FormEvent) {
    event.preventDefault();
    const email = newRecipient.trim();
    if (!email) return;

    setAddingRecipient(true);
    try {
      const created = await addRecipient(email);
      setRecipients((curr) => [created, ...curr]);
      setNewRecipient('');
      showMsg('Recipient added successfully!', 'success');
    } catch (err) {
      showMsg(err instanceof Error ? err.message : 'Failed to add recipient.', 'error');
    } finally {
      setAddingRecipient(false);
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await deleteRecipient(deleteId);
      setRecipients((curr) => curr.filter((r) => r.id !== deleteId));
      showMsg('Recipient removed.', 'success');
    } catch (err) {
      showMsg(err instanceof Error ? err.message : 'Failed to delete recipient.', 'error');
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  }

  async function handleSendTest() {
    const email = testEmail.trim();
    if (!email) {
      showMsg('Enter an email address to send the test alert.', 'error');
      return;
    }
    setSendingTest(true);
    try {
      await sendTestEmail(settings, email);
      showMsg('Test email sent successfully!', 'success');
      setTestEmail('');
      // Refresh history log
      const historyData = await getNotificationHistory(50);
      setHistory(historyData);
    } catch (err) {
      showMsg(err instanceof Error ? err.message : 'Failed to send test email.', 'error');
    } finally {
      setSendingTest(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <RefreshCw className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-6">
      {message && (
        <div
          className={`flex items-center gap-2 rounded-md border p-4 text-sm ${message.type === 'success'
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
            : 'border-destructive/30 bg-destructive/10 text-destructive'
            }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="size-4 shrink-0" />
          ) : (
            <AlertCircle className="size-4 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Notification Settings</h1>
          <p className="text-sm text-muted-foreground">Configure SMTP settings, alerts, and recipients for outage notifications.</p>
        </div>
        <Button onClick={fetchData} variant="outline" size="sm" className="h-8 px-2 sm:px-3 flex items-center gap-1.5">
          <RefreshCw className="size-4" />
          <span className="hidden sm:inline">Refresh</span>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* Main Settings Form */}
        <div className="space-y-6">
          <form onSubmit={handleSaveSettings} className="liquid-glass rounded-md p-5 space-y-6">
            <div className="relative z-10 space-y-4">
              <div>
                <h2 className="text-base font-semibold">SMTP Configuration</h2>
                <p className="text-xs text-muted-foreground mt-0.5">SMTP credentials to dispatch email alerts.</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="smtp_host">SMTP Host</Label>
                  <Input
                    id="smtp_host"
                    placeholder="smtp.mailgun.org"
                    value={settings.smtp_host}
                    onChange={(e) => setSettings((c) => ({ ...c, smtp_host: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtp_port">SMTP Port</Label>
                  <Input
                    id="smtp_port"
                    type="number"
                    placeholder="587"
                    value={settings.smtp_port}
                    onChange={(e) => setSettings((c) => ({ ...c, smtp_port: Number(e.target.value) }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtp_username">Username</Label>
                  <Input
                    id="smtp_username"
                    placeholder="postmaster@yourdomain.com"
                    value={settings.smtp_username}
                    onChange={(e) => setSettings((c) => ({ ...c, smtp_username: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtp_password">Password</Label>
                  <Input
                    id="smtp_password"
                    type="password"
                    placeholder="••••••••••••••"
                    value={settings.smtp_password}
                    onChange={(e) => setSettings((c) => ({ ...c, smtp_password: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtp_from_email">From Email</Label>
                  <Input
                    id="smtp_from_email"
                    type="email"
                    placeholder="alerts@example.com"
                    value={settings.smtp_from_email}
                    onChange={(e) => setSettings((c) => ({ ...c, smtp_from_email: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtp_from_name">From Name</Label>
                  <Input
                    id="smtp_from_name"
                    placeholder="Website Monitoring Alert"
                    value={settings.smtp_from_name}
                    onChange={(e) => setSettings((c) => ({ ...c, smtp_from_name: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            <div className="relative z-10 border-t border-border/50 pt-4 space-y-4">
              <div>
                <h2 className="text-base font-semibold">Alert Rules Configuration</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Control global limits, threshold counts, and notification options.</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-md border border-border/70 bg-card/40 p-2.5 sm:p-3">
                  <div className="space-y-0.5">
                    <Label htmlFor="email_notifications" className="text-xs sm:text-sm">Enable Email Notifications</Label>
                    <p className="text-[10px] sm:text-xs text-muted-foreground leading-normal mt-0.5">Global toggle to control alert delivery</p>
                  </div>
                  <Switch
                    id="email_notifications"
                    checked={settings.email_notifications_enabled}
                    onCheckedChange={(checked) => setSettings((c) => ({ ...c, email_notifications_enabled: checked }))}
                  />
                </div>

                <div className="flex items-center justify-between rounded-md border border-border/70 bg-card/40 p-2.5 sm:p-3">
                  <div className="space-y-0.5">
                    <Label htmlFor="send_down_alerts" className="text-xs sm:text-sm">Send Down Alerts</Label>
                    <p className="text-[10px] sm:text-xs text-muted-foreground leading-normal mt-0.5">Alert when a monitor transitions to offline</p>
                  </div>
                  <Switch
                    id="send_down_alerts"
                    checked={settings.send_down_alerts}
                    onCheckedChange={(checked) => setSettings((c) => ({ ...c, send_down_alerts: checked }))}
                  />
                </div>

                <div className="flex items-center justify-between rounded-md border border-border/70 bg-card/40 p-2.5 sm:p-3">
                  <div className="space-y-0.5">
                    <Label htmlFor="send_recovery_alerts" className="text-xs sm:text-sm">Send Recovery Alerts</Label>
                    <p className="text-[10px] sm:text-xs text-muted-foreground leading-normal mt-0.5">Alert when a monitor recovers online</p>
                  </div>
                  <Switch
                    id="send_recovery_alerts"
                    checked={settings.send_recovery_alerts}
                    onCheckedChange={(checked) => setSettings((c) => ({ ...c, send_recovery_alerts: checked }))}
                  />
                </div>


                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <Label htmlFor="failure_threshold">Consecutive Failure Threshold</Label>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button type="button" className="text-muted-foreground hover:text-foreground transition-colors">
                            <Info className="size-3.5" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs bg-popover text-popover-foreground border border-border">
                          <p className="text-xs">Specifies how many consecutive failed health checks must occur before a monitor officially transitions to DOWN state and triggers alert emails (default is 1).</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <Input
                    id="failure_threshold"
                    type="number"
                    min={1}
                    value={settings.consecutive_failure_threshold}
                    onChange={(e) => setSettings((c) => ({ ...c, consecutive_failure_threshold: Number(e.target.value) }))}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <Label htmlFor="retry_count">Max Email Retries</Label>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button type="button" className="text-muted-foreground hover:text-foreground transition-colors">
                            <Info className="size-3.5" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs bg-popover text-popover-foreground border border-border">
                          <p className="text-xs">The maximum number of retry attempts the background worker will make to deliver an alert email in case of SMTP server failures before marking the email as FAILED (between 0 and 10).</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <Input
                    id="retry_count"
                    type="number"
                    min={0}
                    max={10}
                    value={settings.retry_count}
                    onChange={(e) => setSettings((c) => ({ ...c, retry_count: Number(e.target.value) }))}
                  />
                </div>
              </div>
            </div>

            <div className="relative z-10 flex justify-end pt-2">
              <Button type="submit" disabled={savingSettings}>
                <Save className="size-4 mr-2" />
                Save Settings
              </Button>
            </div>
          </form>

          {/* Test Configuration */}
          <div className="liquid-glass rounded-md p-5 space-y-4">
            <div className="relative z-10">
              <h2 className="text-base font-semibold">Test Alert Routing</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Send a mockup test email to verify SMTP configuration settings.</p>
            </div>
            <div className="relative z-10 flex flex-col gap-3 sm:flex-row">
              <Input
                type="email"
                placeholder="test-recipient@company.com"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
              />
              <Button type="button" variant="outline" onClick={handleSendTest} disabled={sendingTest}>
                {sendingTest ? <RefreshCw className="size-4 animate-spin mr-2" /> : <Send className="size-4 mr-2" />}
                Send Test Email
              </Button>
            </div>
          </div>
        </div>

        {/* Global Recipients CRUD */}
        <div className="space-y-6">
          <div className="liquid-glass rounded-md p-5 space-y-4">
            <div className="relative z-10">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Mail className="size-4 text-primary" />
                Global Alert Recipients
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">These addresses will be notified on every alert event.</p>
            </div>

            <form onSubmit={handleAddRecipient} className="relative z-10 flex gap-2">
              <Input
                type="email"
                required
                placeholder="alerts@company.com"
                value={newRecipient}
                onChange={(e) => setNewRecipient(e.target.value)}
              />
              <Button type="submit" size="icon" disabled={addingRecipient}>
                <Plus className="size-4" />
              </Button>
            </form>

            <div className="relative z-10 space-y-2 max-h-[300px] overflow-y-auto">
              {recipients.length === 0 ? (
                <p className="text-xs text-center text-muted-foreground py-4">No global recipients configured.</p>
              ) : (
                recipients.map((rec) => (
                  <div key={rec.id} className="flex items-center justify-between rounded-md border border-border/40 bg-card/25 px-3 py-2 text-sm">
                    <span className="truncate text-xs font-mono">{rec.email}</span>
                    <button
                      type="button"
                      onClick={() => setDeleteId(rec.id)}
                      className="text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Delivery Log History */}
      <div className="liquid-glass rounded-md p-5 space-y-4 w-full min-w-0 overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-base font-semibold">Email Delivery History Logs</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Delivery status for monitor alerts, invitation emails, and SMTP test emails.</p>
        </div>

        <div className="relative z-10 overflow-x-auto rounded-md border border-border/50 bg-card/20">
          <table className="w-full min-w-[800px] text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-border/60 bg-muted/30 font-semibold text-muted-foreground">
                <th className="p-3">Monitor</th>
                <th className="p-3">Type</th>
                <th className="p-3">Recipient</th>
                <th className="p-3">Status</th>
                <th className="p-3">Retries</th>
                <th className="p-3">Details</th>
                <th className="p-3">Sent Time</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted-foreground">
                    No logs recorded in the notification delivery queue.
                  </td>
                </tr>
              ) : (
                history.map((item) => (
                  <tr key={item.id} className="border-b border-border/30 hover:bg-muted/10 transition-colors">
                    <td className="p-3 font-medium">
                      <div>{item.monitor_name || 'System email'}</div>
                      {item.url && <div className="text-[10px] text-muted-foreground font-mono">{item.url}</div>}
                    </td>
                    <td className="p-3 font-medium">
                      <span className={`px-2 py-0.5 rounded text-[10px] ${item.email_type === 'DOWN' ? 'bg-red-500/10 text-red-400' : item.email_type === 'INVITATION' ? 'bg-blue-500/10 text-blue-400' : item.email_type === 'TEST' ? 'bg-violet-500/10 text-violet-400' : 'bg-emerald-500/10 text-emerald-400'
                        }`}>
                        {item.email_type}
                      </span>
                    </td>
                    <td className="p-3 font-mono">{item.recipient}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${item.status === 'SENT'
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : item.status === 'PENDING'
                          ? 'bg-amber-500/10 text-amber-400 animate-pulse'
                          : 'bg-red-500/10 text-red-400'
                        }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="p-3 text-center">{item.retry_count}</td>
                    <td className="p-3 max-w-[200px] truncate text-muted-foreground" title={item.error_message}>
                      {item.error_message || 'N/A'}
                    </td>
                    <td className="p-3 text-muted-foreground">
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete confirmation dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent className="liquid-glass">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Alert Recipient</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this alert recipient? They will no longer receive system notifications.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleting}
              onClick={handleDeleteConfirm}
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
