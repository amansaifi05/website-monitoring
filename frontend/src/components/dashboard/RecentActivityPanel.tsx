import { formatDistanceToNow, format } from 'date-fns';
import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router';

import type { ActivityItem } from '@/types/monitor';

type RecentActivityPanelProps = {
  activity: ActivityItem[];
};

export function RecentActivityPanel({ activity }: RecentActivityPanelProps) {
  const navigate = useNavigate();

  return (
    <section className="liquid-glass rounded-md p-4">
      <div className="relative z-10">
        <h2 className="text-base font-semibold">Recent Activity</h2>
        <div className="mt-4 space-y-3">
          {activity.length === 0 ? (
            <p className="text-sm text-muted-foreground">Checks will appear after the scheduler runs.</p>
          ) : (
            activity.map((item) => (
              <div key={item.id} className="rounded-md border border-border/70 bg-card/50 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.monitor_name}</p>
                    <p className="truncate text-xs text-muted-foreground">{item.url}</p>
                  </div>
                  <span
                    className={`rounded-md px-2 py-1 text-xs font-medium ${
                      item.status === 'UP'
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'bg-red-500/10 text-red-600 dark:text-red-400'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                  <span>{item.http_status_code ?? '-'}</span>
                  <span>{item.response_time_ms}ms</span>
                  <span 
                    className="flex flex-wrap items-center gap-1"
                    title={format(new Date(item.checked_at), 'yyyy-MM-dd HH:mm:ss')}
                  >
                    <span>{formatDistanceToNow(new Date(item.checked_at), { addSuffix: true })}</span>
                    <span className="text-[10px] opacity-75 font-mono">({format(new Date(item.checked_at), 'HH:mm:ss')})</span>
                  </span>
                </div>
              </div>
            ))
          )}
          
          {activity.length > 0 && (
            <div className="mt-4 pt-3 border-t border-border/50 flex justify-end">
              <button
                onClick={() => navigate('/activity')}
                className="group flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary/80 transition-colors focus:outline-none"
              >
                <span>View All Activity</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
