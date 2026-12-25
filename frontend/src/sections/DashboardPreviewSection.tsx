import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Search, Filter, Download, MoreHorizontal, ArrowUpDown } from 'lucide-react';

const MONITORED_SITES = [
  { name: 'google.com', status: 'up', response: '45ms', uptime: '99.99%', region: 'US-East', lastChecked: '2s ago' },
  { name: 'github.com', status: 'up', response: '120ms', uptime: '99.97%', region: 'EU-West', lastChecked: '5s ago' },
  { name: 'api.stripe.com', status: 'up', response: '89ms', uptime: '99.95%', region: 'US-West', lastChecked: '3s ago' },
  { name: 'docs.web Sage.io', status: 'up', response: '67ms', uptime: '100%', region: 'AP-South', lastChecked: '1s ago' },
  { name: 'status.heroku.com', status: 'down', response: '-', uptime: '98.2%', region: 'US-East', lastChecked: '30s ago' },
  { name: 'api.openai.com', status: 'up', response: '234ms', uptime: '99.91%', region: 'US-West', lastChecked: '4s ago' },
];

export default function DashboardPreviewSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section className="py-24 md:py-32 relative" ref={ref}>
      <div className="container max-w-6xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h2 className="font-display text-3xl sm:text-[28px] font-medium tracking-[-0.28px] leading-[1.2] text-foreground mb-4">
            Powerful dashboard, beautiful insights
          </h2>
          <p className="text-sm text-muted-foreground max-w-lg mx-auto">
            Everything you need to monitor and manage your infrastructure in one place
          </p>
        </motion.div>

        {/* Dashboard Mockup */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="liquid-glass rounded-2xl overflow-hidden"
        >
          {/* Dashboard Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-border/50">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-400/80" />
              <div className="w-3 h-3 rounded-full bg-yellow-400/80" />
              <div className="w-3 h-3 rounded-full bg-green-400/80" />
            </div>
            <span className="text-xs font-mono text-muted-foreground">Website Monitoring Dashboard</span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-green-500">Live</span>
              <div className="status-dot" style={{ width: 8, height: 8 }}>
                <span className="status-dot-ping" />
                <span className="status-dot-solid" />
              </div>
            </div>
          </div>

          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-3 px-5 py-3 border-b border-border/50">
            <div className="flex items-center gap-2 bg-black/5 dark:bg-white/5 rounded-lg px-3 py-1.5 flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Search websites...</span>
            </div>
            <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono text-muted-foreground bg-black/5 dark:bg-white/5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors">
              <Filter className="w-3 h-3" />
              Filter
            </button>
            <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono text-muted-foreground bg-black/5 dark:bg-white/5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors">
              <Download className="w-3 h-3" />
              Export
            </button>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left px-5 py-3 text-xs font-mono text-muted-foreground font-normal uppercase tracking-wider">
                    <div className="flex items-center gap-1">
                      Website
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-mono text-muted-foreground font-normal uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-mono text-muted-foreground font-normal uppercase tracking-wider">
                    Response
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-mono text-muted-foreground font-normal uppercase tracking-wider">
                    Uptime
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-mono text-muted-foreground font-normal uppercase tracking-wider hidden sm:table-cell">
                    Region
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-mono text-muted-foreground font-normal uppercase tracking-wider hidden md:table-cell">
                    Last Checked
                  </th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {MONITORED_SITES.map((site, index) => (
                  <motion.tr
                    key={site.name}
                    initial={{ opacity: 0, x: -10 }}
                    animate={isInView ? { opacity: 1, x: 0 } : {}}
                    transition={{ duration: 0.4, delay: 0.4 + index * 0.08 }}
                    className="border-b border-border/30 hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-5 py-3">
                      <span className="text-sm font-medium">{site.name}</span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{
                            backgroundColor: site.status === 'up' ? '#22c55e' : '#ef4444',
                            boxShadow: `0 0 6px ${site.status === 'up' ? '#22c55e40' : '#ef444440'}`,
                          }}
                        />
                        <span
                          className="text-xs font-mono uppercase"
                          style={{ color: site.status === 'up' ? '#22c55e' : '#ef4444' }}
                        >
                          {site.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs font-mono text-muted-foreground">
                        {site.response}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs font-mono text-muted-foreground">
                        {site.uptime}
                      </span>
                    </td>
                    <td className="px-5 py-3 hidden sm:table-cell">
                      <span className="text-xs font-mono text-muted-foreground">
                        {site.region}
                      </span>
                    </td>
                    <td className="px-5 py-3 hidden md:table-cell">
                      <span className="text-xs font-mono text-muted-foreground">
                        {site.lastChecked}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <button className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                        <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Bottom Stats */}
          <div className="flex flex-wrap items-center justify-between px-5 py-3 border-t border-border/50 gap-3">
            <span className="text-xs font-mono text-muted-foreground">
              Showing 6 of 1,247 monitored endpoints
            </span>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                <span className="text-xs font-mono text-muted-foreground">5 Up</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-red-500" />
                <span className="text-xs font-mono text-muted-foreground">1 Down</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
