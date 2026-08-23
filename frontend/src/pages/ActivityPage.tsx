import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { formatDistanceToNow, format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, Globe, Clock, Shield, AlertTriangle, Search, CheckCircle2, 
  XCircle, ChevronDown, Activity, Server, RefreshCw
} from 'lucide-react';
import { getRecentActivity, listMonitors } from '@/services/websiteApi';
import type { Monitor, PaginatedActivityResponse } from '@/types/monitor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const ITEMS_PER_PAGE = 100;

export default function ActivityPage() {
  const navigate = useNavigate();
  const [activityData, setActivityData] = useState<PaginatedActivityResponse | null>(null);
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFetchingPage, setIsFetchingPage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UP' | 'DOWN'>('ALL');
  const [monitorFilter, setMonitorFilter] = useState<string>('ALL');
  const [selectedDate, setSelectedDate] = useState<string>('');

  // Calculate dynamic date bounds for the calendar (last 4 days)
  const dateLimits = useMemo(() => {
    const today = new Date();
    const max = format(today, 'yyyy-MM-dd');
    const min = format(new Date(today.getTime() - 3 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd');
    return { min, max };
  }, []);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  
  // Expandable row state
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchData = async (isBackground = false, page = currentPage) => {
    if (!isBackground) {
      if (!activityData) setLoading(true);
      setIsFetchingPage(true);
    }
    try {
      const [response, monitorList] = await Promise.all([
        getRecentActivity(page, ITEMS_PER_PAGE, selectedDate, monitorFilter, statusFilter, searchQuery),
        listMonitors()
      ]);
      setActivityData(response);
      setMonitors(monitorList);
    } catch (err: any) {
      setError(err.message || 'Failed to retrieve activity log.');
    } finally {
      if (!isBackground) setLoading(false);
      setIsFetchingPage(false);
    }
  };

  // Reset page to 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
    fetchData(false, 1);
  }, [searchQuery, statusFilter, monitorFilter, selectedDate]);

  // Fetch data when currentPage changes
  useEffect(() => {
    fetchData(false, currentPage);
  }, [currentPage]);

  // Auto-refresh interval (15s)
  useEffect(() => {
    const interval = setInterval(() => {
      fetchData(true, currentPage);
    }, 15000);
    return () => clearInterval(interval);
  }, [currentPage, searchQuery, statusFilter, monitorFilter, selectedDate]);

  // Summary Metrics from API dataset response
  const stats = useMemo(() => {
    if (!activityData) return { total: 0, successRate: 100, avgResponse: 0, failures: 0 };
    return { 
      total: activityData.total, 
      successRate: activityData.success_rate, 
      avgResponse: activityData.avg_latency, 
      failures: activityData.total_failures 
    };
  }, [activityData]);

  const items = activityData?.items ?? [];
  const totalItems = activityData?.total ?? 0;
  const totalPages = activityData?.total_pages ?? 0;
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, totalItems);

  const toggleRow = (id: string) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  const formatSize = (bytes?: number | null) => {
    if (bytes === undefined || bytes === null) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      
      {/* Header section with back navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/40">
        <div className="flex items-center gap-3">
          <Button
            onClick={() => navigate('/dashboard')}
            variant="outline"
            size="icon"
            className="size-9 rounded-xl border-border/60 hover:bg-accent shrink-0"
          >
            <ArrowLeft className="size-4 text-foreground" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Activity className="size-6 text-primary" />
              Activity Logs
            </h1>
            <p className="text-xs text-muted-foreground">
              Deep diagnostic logs, DNS resolution, and security checks across monitors.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => fetchData(false, currentPage)}
            disabled={loading || isFetchingPage}
            variant="outline"
            size="sm"
            className="rounded-xl gap-2 border-border/60 text-xs"
          >
            <RefreshCw className={`size-3.5 ${loading || isFetchingPage ? 'animate-spin' : ''}`} />
            Refresh Logs
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive flex items-center gap-2">
          <AlertTriangle className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="liquid-glass rounded-2xl p-4 flex items-center gap-4 border border-border/30 bg-card/45 dark:bg-card/25 shadow-sm">
          <div className="p-3 bg-primary/10 text-primary rounded-xl shrink-0">
            <Server className="size-5" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Total Checks</p>
            <h3 className="text-xl font-bold text-foreground mt-0.5">{stats.total.toLocaleString()}</h3>
          </div>
        </div>

        <div className="liquid-glass rounded-2xl p-4 flex items-center gap-4 border border-border/30 bg-card/45 dark:bg-card/25 shadow-sm">
          <div className="p-3 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl shrink-0">
            <CheckCircle2 className="size-5" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Success Rate</p>
            <h3 className="text-xl font-bold text-foreground mt-0.5">{stats.successRate}%</h3>
          </div>
        </div>

        <div className="liquid-glass rounded-2xl p-4 flex items-center gap-4 border border-border/30 bg-card/45 dark:bg-card/25 shadow-sm">
          <div className="p-3 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl shrink-0">
            <Clock className="size-5" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Avg Latency</p>
            <h3 className="text-xl font-bold text-foreground mt-0.5">{stats.avgResponse}ms</h3>
          </div>
        </div>

        <div className="liquid-glass rounded-2xl p-4 flex items-center gap-4 border border-border/30 bg-card/45 dark:bg-card/25 shadow-sm">
          <div className="p-3 bg-destructive/10 text-destructive rounded-xl shrink-0">
            <XCircle className="size-5" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Failures Captured</p>
            <h3 className="text-xl font-bold text-foreground mt-0.5">{stats.failures.toLocaleString()}</h3>
          </div>
        </div>
      </div>

      {/* Search and Filters Layout */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center justify-between">
        
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search checks by name or URL..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-4 h-10 rounded-xl bg-background/50 border-border/70 text-sm focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary transition-all"
          />
        </div>

        {/* Controls Grid */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Monitor Dropdown Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-semibold">Monitor:</span>
            <select
              value={monitorFilter}
              onChange={(e) => setMonitorFilter(e.target.value)}
              className="h-10 rounded-xl border border-border/70 bg-card px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-colors"
            >
              <option value="ALL">All Websites</option>
              {monitors.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          {/* Calendar Date Picker Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-semibold">Date:</span>
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                min={dateLimits.min}
                max={dateLimits.max}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                onClick={(e) => e.currentTarget.showPicker()}
                className="h-10 rounded-xl border border-border/70 bg-card px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-colors cursor-pointer select-none dark:[color-scheme:dark]"
              />
              {selectedDate && (
                <Button
                  onClick={() => setSelectedDate('')}
                  variant="ghost"
                  size="sm"
                  className="h-9 px-2 text-xs font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive shrink-0"
                  type="button"
                >
                  Clear
                </Button>
              )}
            </div>
          </div>

          {/* Status filter tabs */}
          <div className="flex items-center rounded-xl bg-card border border-border/70 p-1">
            {(['ALL', 'UP', 'DOWN'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold uppercase transition-all ${
                  statusFilter === tab
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Activity Log List Container with transition loading overlay */}
      {loading ? (
        <div className="liquid-glass rounded-2xl p-12 text-center text-muted-foreground flex flex-col items-center gap-3">
          <RefreshCw className="size-6 animate-spin text-primary" />
          <p className="text-sm font-medium">Retrieving health activity logs...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="liquid-glass rounded-2xl p-12 text-center text-muted-foreground border border-border/40">
          <Globe className="size-8 mx-auto text-muted-foreground/60 mb-2" />
          <p className="text-base font-semibold text-foreground">No logs found</p>
          <p className="text-xs text-muted-foreground mt-1">
            No activity check records match your active search and filter criteria.
          </p>
        </div>
      ) : (
        <div className="relative space-y-3">
          {isFetchingPage && (
            <div className="absolute inset-0 bg-background/40 backdrop-blur-[1px] z-20 flex items-center justify-center rounded-2xl">
              <div className="flex items-center gap-2 bg-card border border-border/80 px-4 py-2 rounded-xl shadow-lg text-xs font-semibold text-foreground">
                <RefreshCw className="size-4 animate-spin text-primary" />
                Loading checks...
              </div>
            </div>
          )}

          {items.map((item) => {
            const isExpanded = expandedId === item.id;
            const isUp = item.status === 'UP';

            return (
              <div
                key={item.id}
                className="liquid-glass rounded-2xl border border-border/40 overflow-hidden bg-card/60 hover:bg-card/80 transition-all duration-200 shadow-sm"
              >
                {/* Primary collapsed Row summary */}
                <div
                  onClick={() => toggleRow(item.id)}
                  className="p-4 flex items-center justify-between gap-4 cursor-pointer select-none"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`p-2.5 rounded-xl shrink-0 ${
                        isUp 
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' 
                          : 'bg-destructive/10 text-destructive'
                      }`}
                    >
                      {isUp ? <CheckCircle2 className="size-5" /> : <XCircle className="size-5" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-sm text-foreground truncate">{item.monitor_name}</h4>
                        <span className="text-[10px] text-muted-foreground font-mono bg-muted/60 px-1.5 py-0.5 rounded">
                          {item.http_status_code ? `HTTP ${item.http_status_code}` : 'NO_RESP'}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate mt-0.5 font-mono">{item.url}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right hidden sm:block">
                      <div className="flex items-center justify-end gap-1 text-xs font-medium text-foreground">
                        <Clock className="size-3.5 text-muted-foreground" />
                        <span>{item.response_time_ms}ms</span>
                      </div>
                      <p 
                        className="text-[11px] text-muted-foreground mt-0.5 flex flex-wrap items-center justify-end gap-1"
                        title={format(new Date(item.checked_at), 'yyyy-MM-dd HH:mm:ss')}
                      >
                        <span>{formatDistanceToNow(new Date(item.checked_at), { addSuffix: true })}</span>
                        <span className="text-[10px] opacity-75 font-mono">({format(new Date(item.checked_at), 'HH:mm:ss')})</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider ${
                          isUp
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                            : 'bg-destructive/10 text-destructive border border-destructive/20'
                        }`}
                      >
                        {item.status}
                      </span>
                      <ChevronDown
                        className={`size-4 text-muted-foreground transition-transform duration-200 ${
                          isExpanded ? 'rotate-180 text-foreground' : ''
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Expanded Diagnostic Sub-panels */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="border-t border-border/30 bg-background/50"
                    >
                      <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                        
                        {/* HTTP Details */}
                        <div className="rounded-xl border border-border/50 bg-card/60 p-4 space-y-2.5">
                          <div className="flex items-center gap-2 font-bold text-foreground pb-2 border-b border-border/40">
                            <Globe className="size-4 text-primary" />
                            <span>HTTP Verification</span>
                          </div>
                          <ul className="space-y-1.5 text-muted-foreground font-mono">
                            <li className="flex justify-between border-b border-border/30 pb-1.5">
                              <span>Status Code:</span>
                              <span className="font-semibold text-foreground">{item.http_status_code ?? '—'}</span>
                            </li>
                            <li className="flex justify-between border-b border-border/30 pb-1.5">
                              <span>Response Size:</span>
                              <span className="font-semibold text-foreground">{formatSize(item.http_response_size)}</span>
                            </li>
                            <li className="flex justify-between border-b border-border/30 pb-1.5">
                              <span>Redirects:</span>
                              <span className="font-semibold text-foreground">{item.http_redirect_count ?? 0}</span>
                            </li>
                            <li className="flex justify-between border-b border-border/30 pb-1.5">
                              <span>Final Target:</span>
                              <span className="font-semibold text-foreground truncate max-w-[140px]" title={item.http_final_url || item.url}>
                                {item.http_final_url || item.url}
                              </span>
                            </li>
                          </ul>
                        </div>

                        {/* DNS Details */}
                        <div className="rounded-xl border border-border/50 bg-card/60 p-4 space-y-2.5">
                          <div className="flex items-center gap-2 font-bold text-foreground pb-2 border-b border-border/40">
                            <Server className="size-4 text-blue-500" />
                            <span>DNS Resolution</span>
                          </div>
                          <ul className="space-y-1.5 text-muted-foreground font-mono">
                            <li className="flex justify-between border-b border-border/30 pb-1.5">
                              <span>Resolved IP:</span>
                              <span className="font-semibold text-foreground">{item.dns_resolved_ip || '—'}</span>
                            </li>
                            <li className="flex justify-between border-b border-border/30 pb-1.5">
                              <span>Lookup Speed:</span>
                              <span className="font-semibold text-foreground">
                                {item.dns_lookup_time_ms != null ? `${item.dns_lookup_time_ms}ms` : '—'}
                              </span>
                            </li>
                            <li className="flex justify-between border-b border-border/30 pb-1.5">
                              <span>DNS Status:</span>
                              <span className="font-semibold text-foreground">{item.dns_status || '—'}</span>
                            </li>
                            <li className="flex justify-between border-b border-border/30 pb-1.5">
                              <span>Health Score:</span>
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                {item.health_score ?? 100} / 100
                              </span>
                            </li>
                          </ul>
                        </div>

                        {/* SSL Security Details */}
                        <div className="rounded-xl border border-border/50 bg-card/60 p-4 space-y-2.5">
                          <div className="flex items-center gap-2 font-bold text-foreground pb-2 border-b border-border/40">
                            <Shield className="size-4 text-emerald-500" />
                            <span>Security & Cryptography</span>
                          </div>
                          <ul className="space-y-1.5 text-muted-foreground font-mono">
                            <li className="flex justify-between border-b border-border/30 pb-1.5">
                              <span>Issuer CA:</span>
                              <span className="font-semibold text-foreground truncate max-w-[140px]" title={item.ssl_issuer || '—'}>
                                {item.ssl_issuer || '—'}
                              </span>
                            </li>
                            <li className="flex justify-between border-b border-border/30 pb-1.5">
                              <span>Certificate Expiry:</span>
                              <span className="font-semibold text-foreground">
                                {item.ssl_valid_until ? format(new Date(item.ssl_valid_until), 'MMM d, yyyy') : '—'}
                              </span>
                            </li>
                            <li className="flex justify-between border-b border-border/30 pb-1.5">
                              <span>Days Remaining:</span>
                              <span className={`font-semibold ${
                                item.ssl_days_remaining != null && item.ssl_days_remaining < 30 ? 'text-amber-500' : 'text-foreground'
                              }`}>
                                {item.ssl_days_remaining != null ? `${item.ssl_days_remaining} Days` : '—'}
                              </span>
                            </li>
                            <li className="flex justify-between border-b border-border/30 pb-1.5">
                              <span>SSL Status:</span>
                              <span className={`font-semibold uppercase ${item.ssl_status === 'VALID' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                                {item.ssl_status || '—'}
                              </span>
                            </li>
                          </ul>
                        </div>
                      </div>

                      {/* Failure smart alert suggestion block */}
                      {!isUp && (item.error_message || item.failure_reason) && (
                        <div className="mx-5 mb-5 rounded-xl border border-destructive/25 bg-destructive/10 p-4 flex gap-3 text-xs leading-relaxed text-destructive-foreground dark:text-red-300">
                          <AlertTriangle className="size-5 text-destructive shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <p className="font-bold uppercase tracking-wider text-[10px]">Consensus Incident Diagnostic</p>
                            <p className="text-foreground font-medium">{item.error_message || item.failure_reason}</p>
                            {item.failure_details && (
                              <p className="text-[11px] text-muted-foreground mt-1 break-words font-mono bg-background/45 p-1.5 rounded border border-border/40">{item.failure_details}</p>
                            )}
                            {item.suggested_action && (
                              <div className="mt-2 pt-2 border-t border-destructive/20 text-xs">
                                <span className="font-bold text-foreground">Suggested Resolution:</span> {item.suggested_action}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination component */}
      {totalPages > 0 && (
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border/40 pt-4">
          <p className="text-xs text-muted-foreground font-medium">
            Showing <span className="font-semibold text-foreground">{startItem}</span>–<span className="font-semibold text-foreground">{endItem}</span> of <span className="font-semibold text-foreground">{totalItems.toLocaleString()}</span> checks
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={currentPage <= 1 || isFetchingPage}
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              className="rounded-xl h-9 text-xs"
            >
              Previous
            </Button>
            <span className="text-xs text-muted-foreground px-2 font-medium">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={currentPage >= totalPages || isFetchingPage}
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              className="rounded-xl h-9 text-xs"
            >
              Next
            </Button>
          </div>
        </div>
      )}

    </div>
  );
}
