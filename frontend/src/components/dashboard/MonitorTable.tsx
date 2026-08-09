import { Edit2, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import type { Monitor } from '@/types/monitor';

type MonitorTableProps = {
  monitors: Monitor[];
  loading: boolean;
  saving: boolean;
  onEdit: (monitor: Monitor) => void;
  onDelete: (id: string) => void;
};

export function MonitorTable({ monitors, loading, saving, onEdit, onDelete }: MonitorTableProps) {
  return (
    <section className="liquid-glass rounded-md">
      <div className="relative z-10 border-b border-border/70 p-4">
        <h2 className="text-base font-semibold">Website Monitors</h2>
      </div>
      <div className="relative z-10 overflow-x-auto">
        <table className="w-full min-w-[1080px] text-left text-sm">
          <thead className="border-b border-border/70 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Website</th>
              <th className="px-4 py-3">Overall Status</th>
              <th className="px-4 py-3">DNS</th>
              <th className="px-4 py-3">Domain Expiry</th>
              <th className="px-4 py-3">SSL</th>
              <th className="px-4 py-3">HTTP</th>
              <th className="px-4 py-3">Response</th>
              <th className="px-4 py-3">Region</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <tr key={index} className="border-b border-border/50">
                  <td className="px-4 py-4" colSpan={9}>
                    <div className="h-5 animate-pulse rounded-md bg-muted" />
                  </td>
                </tr>
              ))
            ) : monitors.length === 0 ? (
              <tr>
                <td className="px-4 py-12 text-center text-muted-foreground" colSpan={9}>
                  No monitors found. Add a monitor to start PostgreSQL-backed checks.
                </td>
              </tr>
            ) : (
              monitors.map((monitor) => (
                <tr key={monitor.id} className="border-b border-border/50 last:border-0">
                  <td className="px-4 py-4">
                    <div className="max-w-64">
                      <p className="truncate font-semibold">{monitor.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{monitor.url}</p>
                      
                      {/* Failure Reason Warning Badge and Tooltip */}
                      {(monitor.current_status === 'DOWN' || monitor.failure_code === 'REGIONAL_OUTAGE') && monitor.failure_reason && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className={`mt-1.5 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold cursor-pointer ${
                                monitor.failure_code === 'REGIONAL_OUTAGE'
                                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                  : 'bg-red-500/10 text-red-500'
                              }`}>
                                <span>⚠️ {monitor.failure_reason}</span>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent className={`max-w-xs space-y-1 ${
                              monitor.failure_code === 'REGIONAL_OUTAGE'
                                ? 'bg-amber-950 border border-amber-500/30 text-amber-200'
                                : 'bg-red-950 border border-red-500/30 text-red-200'
                            }`}>
                              <p className={`font-bold ${
                                monitor.failure_code === 'REGIONAL_OUTAGE' ? 'text-amber-400' : 'text-red-400'
                              }`}>{monitor.failure_code}</p>
                              <p className={`text-xs font-medium ${
                                monitor.failure_code === 'REGIONAL_OUTAGE' ? 'text-red-400 font-semibold' : ''
                              }`}>{monitor.failure_details}</p>
                              {monitor.suggested_action && (
                                <p className={`text-xs border-t pt-1 font-semibold ${
                                  monitor.failure_code === 'REGIONAL_OUTAGE'
                                    ? 'border-amber-500/20 text-emerald-400'
                                    : 'border-red-500/20 text-emerald-400'
                                }`}>
                                  💡 {monitor.suggested_action}
                                </p>
                              )}
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    {monitor.current_status === 'UP' && monitor.is_slow ? (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="inline-flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-xs font-semibold bg-yellow-500/10 text-yellow-600 dark:text-yellow-400">
                              <span className="size-2 rounded-full bg-current animate-ping" />
                              SLOW (UP)
                            </span>
                          </TooltipTrigger>
                          <TooltipContent>
                            Website is reachable but responding slower than the configured threshold ({monitor.response_time_threshold}ms).
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-2 rounded-md px-2 py-1 text-xs font-semibold ${
                          monitor.current_status === 'UP'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : monitor.current_status === 'DOWN'
                              ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        <span className="size-2 rounded-full bg-current" />
                        {monitor.current_status}
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-4">
                    <div>
                      <p className={`font-bold text-xs ${
                        monitor.dns_status === 'SUCCESS' || monitor.dns_status === 'MULTIPLE_IPS'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : monitor.dns_status ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground'
                      }`}>
                        {monitor.dns_status || '-'}
                      </p>
                      {monitor.dns_lookup_time_ms !== null && (
                        <p className="text-[11px] text-muted-foreground">{monitor.dns_lookup_time_ms}ms</p>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div>
                      {monitor.dns_registration_status === 'Unknown' || !monitor.dns_expiration_date ? (
                        <span className="text-muted-foreground text-xs">N/A</span>
                      ) : (
                        <>
                          <p className={`font-bold text-xs ${
                            monitor.dns_registration_status === 'Valid'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : monitor.dns_registration_status === 'Expiring Soon' || monitor.dns_registration_status === 'Critical'
                                ? 'text-yellow-600 dark:text-yellow-400'
                                : 'text-red-600 dark:text-red-400'
                          }`}>
                            {monitor.dns_registration_status}
                          </p>
                          {monitor.dns_days_remaining !== null && (
                            <p className="text-[11px] text-muted-foreground">
                              {monitor.dns_days_remaining < 0
                                ? `Expired ${Math.abs(monitor.dns_days_remaining)}d ago`
                                : `${monitor.dns_days_remaining}d remaining`}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div>
                      {monitor.ssl_status === 'N/A' ? (
                        <span className="text-muted-foreground text-xs">N/A</span>
                      ) : (
                        <>
                          <p className={`font-bold text-xs ${
                            monitor.ssl_status === 'Healthy'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : monitor.ssl_status === 'Expiring Soon' || monitor.ssl_status === 'Critical'
                                ? 'text-yellow-600 dark:text-yellow-400'
                                : monitor.ssl_status ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground'
                          }`}>
                            {monitor.ssl_status || '-'}
                          </p>
                          {monitor.ssl_days_remaining !== null && (
                            <p className="text-[11px] text-muted-foreground">
                              {monitor.ssl_days_remaining < 0
                                ? `Expired ${Math.abs(monitor.ssl_days_remaining)}d ago`
                                : `${monitor.ssl_days_remaining}d remaining`}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div>
                      <p className="font-semibold text-xs text-foreground">{monitor.http_status_code ?? '-'}</p>
                      {monitor.http_response_size !== null && monitor.http_response_size > 0 && (
                        <p className="text-[11px] text-muted-foreground whitespace-nowrap">
                          {(monitor.http_response_size / 1024).toFixed(1)} KB
                        </p>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-4 text-xs font-semibold text-foreground">
                    {monitor.response_time_ms === null ? '-' : `${monitor.response_time_ms}ms`}
                  </td>
                  <td className="px-4 py-4">{monitor.monitoring_region}</td>
                  <td className="px-4 py-4">
                    <div className="flex justify-end gap-2">
                      <Button disabled={saving} onClick={() => onEdit(monitor)} size="icon-sm" variant="ghost" type="button">
                        <Edit2 className="size-4" />
                      </Button>
                      <Button disabled={saving} onClick={() => onDelete(monitor.id)} size="icon-sm" variant="ghost" type="button">
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
