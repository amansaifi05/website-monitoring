import { useState, useMemo } from 'react';
import type { Monitor } from '@/types/monitor';

export function useMonitorSearch(monitors: Monitor[]) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredMonitors = useMemo(() => {
    if (!searchQuery.trim()) return monitors;
    const query = searchQuery.toLowerCase().trim();
    
    return monitors.filter((monitor) => {
      const nameMatch = monitor.name.toLowerCase().includes(query);
      const urlMatch = monitor.url.toLowerCase().includes(query);
      const statusMatch = monitor.current_status
        ? monitor.current_status.toLowerCase().includes(query)
        : false;
      const tagsMatch = monitor.tags
        ? monitor.tags.some((tag) => tag.toLowerCase().includes(query))
        : false;

      return nameMatch || urlMatch || statusMatch || tagsMatch;
    });
  }, [monitors, searchQuery]);

  return {
    searchQuery,
    setSearchQuery,
    filteredMonitors,
  };
}
