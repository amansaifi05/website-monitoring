import { Activity, Clock3, Gauge, Server } from 'lucide-react';
import { motion } from 'framer-motion';

import type { DashboardStats } from '@/types/monitor';

type StatsCardsProps = {
  stats: DashboardStats | null;
  loading: boolean;
};

export function StatsCards({ stats, loading }: StatsCardsProps) {
  const cards = [
    { label: 'Total Monitors', value: stats?.total_monitors ?? 0, icon: Server },
    { label: 'Up', value: stats?.up_monitors ?? 0, icon: Activity },
    { label: 'Average Uptime', value: `${(stats?.average_uptime ?? 0).toFixed(2)}%`, icon: Gauge },
    { label: 'Avg Response', value: `${Math.round(stats?.average_response_ms ?? 0)}ms`, icon: Clock3 },
  ];

  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={card.label}
            animate={{ opacity: 1, y: 0 }}
            className="liquid-glass rounded-md p-4"
            initial={{ opacity: 0, y: 12 }}
            transition={{ delay: index * 0.04 }}
          >
            <div className="relative z-10 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-muted-foreground">{card.label}</p>
                <p className="mt-2 text-2xl font-semibold">{loading ? '-' : card.value}</p>
              </div>
              <div className="flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Icon className="size-5" />
              </div>
            </div>
          </motion.div>
        );
      })}
    </section>
  );
}
