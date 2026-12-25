import {
  Bell,
  ChartNoAxesCombined,
  LayoutDashboard,
  MonitorCheck,
  Settings,
  ShieldAlert,
  Signal,
  LogOut,
  ChevronLeft,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'framer-motion';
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

type DashboardSidebarProps = {
  activeTab: string;
  onTabChange: (tab: string) => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
};

const navItems = [
  { label: 'Dashboard', id: 'dashboard', icon: LayoutDashboard },
  { label: 'Monitors', id: 'monitors', icon: MonitorCheck },
  { label: 'Incidents', id: 'incidents', icon: ShieldAlert },
  { label: 'Reports', id: 'reports', icon: ChartNoAxesCombined },
  { label: 'Status Pages', id: 'status-pages', icon: Signal },
  { label: 'Notifications', id: 'notifications', icon: Bell },
  { label: 'Settings', id: 'settings', icon: Settings },
];

const roleBadgeColors: Record<string, string> = {
  SUPER_ADMIN: 'bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/25',
  ADMIN: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/25',
  MANAGER: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25',
  EMPLOYEE: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
};

export function DashboardSidebar({
  activeTab,
  onTabChange,
  isOpenMobile,
  onCloseMobile,
  isCollapsed = false,
  onToggleCollapse,
}: DashboardSidebarProps) {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [showLogoutAlert, setShowLogoutAlert] = useState(false);

  const handleLogout = async () => {
    setShowLogoutAlert(false);
    await logout();
    // Navigate explicitly rather than relying only on the protected-route
    // re-render, so logout remains reliable in every sidebar layout.
    navigate('/login', { replace: true });
  };

  const username = user?.email?.split('@')[0] || 'User';
  const initial = username.charAt(0).toUpperCase();
  const roleLabel = user?.role?.replace('_', ' ') ?? '';

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden animate-in fade-in duration-200"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 border-r border-border/70 bg-card/85 py-5 backdrop-blur-xl transition-all duration-300 ease-in-out overflow-x-hidden overflow-y-auto lg:block lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0 w-64 px-4' : '-translate-x-full lg:translate-x-0'
        } ${isCollapsed ? 'lg:w-20 lg:px-3' : 'lg:w-64 lg:px-4'}`}
      >

        {/* Brand Logo & Title */}
        <div className={`mb-5 flex items-center gap-3 px-2 transition-all duration-300 ${isCollapsed ? 'lg:justify-center lg:px-0' : ''}`}>
          <img src="/logo.png" alt="Website Monitoring logo" className="size-9 object-contain shrink-0" />
          <div className={`transition-all duration-300 origin-left ${isCollapsed ? 'lg:w-0 lg:opacity-0 lg:scale-75 lg:pointer-events-none' : 'w-auto opacity-100 scale-100'}`}>
            <p className="text-sm font-semibold leading-tight whitespace-nowrap">Website Monitoring</p>
            <p className="text-xs text-muted-foreground whitespace-nowrap">Monitoring</p>
          </div>
        </div>

        {/* Profile Card / Avatar */}
        <div className={`mb-5 flex w-full max-w-full items-center overflow-hidden border transition-all duration-300 ${
          isCollapsed
            ? 'lg:flex-col lg:rounded-full lg:p-2 lg:bg-transparent lg:border-transparent lg:gap-3 lg:justify-center lg:items-center'
            : 'rounded-lg border-border/60 bg-card/50 px-3 py-2.5 justify-between gap-3'
        }`}>
          <div className={`flex min-w-0 flex-1 items-center gap-3 transition-all duration-300 ${isCollapsed ? 'lg:flex-col lg:gap-2' : ''}`}>
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary font-bold text-sm border border-primary/25">
              {initial}
            </div>

            <div className={`min-w-0 flex-1 overflow-hidden transition-all duration-300 origin-left ${
              isCollapsed
                ? 'lg:w-0 lg:h-0 lg:opacity-0 lg:scale-75 lg:pointer-events-none'
                : 'w-auto opacity-100 scale-100'
            }`}>
              <p className="truncate text-sm font-semibold leading-tight" title={username}>{username}</p>
              <p className="mt-0.5 truncate text-[11px] leading-tight text-muted-foreground" title={user?.email ?? ''}>{user?.email ?? '—'}</p>
              <span className={`mt-1 inline-flex max-w-full truncate rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${roleBadgeColors[user?.role ?? ''] ?? 'bg-muted text-muted-foreground border-border'}`}>
                {roleLabel}
              </span>
            </div>
          </div>

          <button
            onClick={() => setShowLogoutAlert(true)}
            className={`flex size-8 shrink-0 items-center justify-center self-center rounded-md text-destructive hover:bg-destructive/10 transition-all duration-300 ${
              isCollapsed ? 'lg:mt-1 lg:size-7' : ''
            }`}
            type="button"
            aria-label="Logout"
          >
            <LogOut className="size-4" />
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeTab;

            const tabButton = (
              <button
                key={item.label}
                onClick={() => onTabChange(item.id)}
                className={`relative flex h-10 w-full items-center gap-3 rounded-md px-3 text-left text-sm transition-colors duration-200 focus-visible:outline-none ${
                  isActive
                    ? 'text-primary-foreground font-medium'
                    : 'text-muted-foreground hover:text-accent-foreground hover:bg-accent/40'
                } ${isCollapsed ? 'lg:justify-center lg:px-0 lg:h-10 lg:w-10 lg:mx-auto' : ''}`}
                type="button"
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTabPill"
                    className="absolute inset-0 rounded-md bg-primary z-0 shadow-sm"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <span className="relative z-10 flex items-center justify-center shrink-0 size-4">
                  <Icon className="size-4" />
                </span>
                <span className={`relative z-10 transition-all duration-300 origin-left whitespace-nowrap ${
                  isCollapsed
                    ? 'lg:w-0 lg:opacity-0 lg:scale-75 lg:pointer-events-none'
                    : 'w-auto opacity-100 scale-100'
                }`}>
                  {item.label}
                </span>
              </button>
            );

            return tabButton;
          })}

          {/* In-Menu Collapse Toggle (Desktop only) */}
          {onToggleCollapse && (
            <div className="pt-2 mt-2 border-t border-border/40 hidden lg:block">
              <button
                onClick={onToggleCollapse}
                className={`relative flex h-10 w-full items-center gap-3 rounded-md px-3 text-left text-sm transition-colors duration-200 text-muted-foreground hover:text-foreground hover:bg-accent/40 focus-visible:outline-none ${
                  isCollapsed ? 'lg:justify-center lg:px-0 lg:h-10 lg:w-10 lg:mx-auto' : ''
                }`}
                type="button"
              >
                <span className="relative z-10 flex items-center justify-center shrink-0 size-4">
                  <ChevronLeft className={`size-4 transition-transform duration-300 ${isCollapsed ? 'rotate-180 text-primary' : ''}`} />
                </span>
                <span className={`relative z-10 transition-all duration-300 origin-left whitespace-nowrap ${
                  isCollapsed
                    ? 'lg:w-0 lg:opacity-0 lg:scale-75 lg:pointer-events-none'
                    : 'w-auto opacity-100 scale-100'
                }`}>
                  Collapse Sidebar
                </span>
              </button>
            </div>
          )}
        </nav>
      </aside>

      {/* Logout Confirmation Dialog */}
      <AlertDialog open={showLogoutAlert} onOpenChange={setShowLogoutAlert}>
        <AlertDialogContent className="liquid-glass border-border/70 shadow-lg max-w-sm rounded-lg p-5">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-semibold">Confirm Logout</AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground mt-2">
              Are you sure you want to log out of your Website Monitoring account?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 flex gap-2">
            <AlertDialogCancel className="h-8 text-xs rounded-md">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="h-8 text-xs rounded-md bg-destructive text-destructive-foreground hover:bg-destructive/90 animate-none"
              onClick={() => void handleLogout()}
            >
              Logout
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
