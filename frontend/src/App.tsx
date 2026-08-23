import { lazy, Suspense } from 'react';
import { Route, Routes, Navigate } from 'react-router';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { useLenis } from '@/hooks/useLenis';
// import { useMousePosition } from '@/hooks/useMousePosition';

import { RefreshCw } from 'lucide-react';

// import GlassNavbar from '@/components/GlassNavbar';
// import HeroSection from '@/sections/HeroSection';

// const ThreeBackground = lazy(() => import('@/components/ThreeBackground'));
// const FeaturesSection = lazy(() => import('@/sections/FeaturesSection'));
// const HowItWorksSection = lazy(() => import('@/sections/HowItWorksSection'));
// const DashboardPreviewSection = lazy(() => import('@/sections/DashboardPreviewSection'));
// const StatisticsSection = lazy(() => import('@/sections/StatisticsSection'));
// const PricingSection = lazy(() => import('@/sections/PricingSection'));
// const TestimonialsSection = lazy(() => import('@/sections/TestimonialsSection'));
// const FAQSection = lazy(() => import('@/sections/FAQSection'));
// const CTASection = lazy(() => import('@/sections/CTASection'));
// const Footer = lazy(() => import('@/sections/Footer'));

const Dashboard = lazy(() => import('@/pages/Dashboard'));
const DashboardOverviewPage = lazy(() => import('@/pages/DashboardOverviewPage'));
const MonitorsPage = lazy(() => import('@/pages/MonitorsPage'));
const IncidentsPage = lazy(() => import('@/pages/IncidentsPage'));
const ReportsPage = lazy(() => import('@/pages/ReportsPage'));
const StatusPagesPage = lazy(() => import('@/pages/StatusPagesPage'));
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const ActivityPage = lazy(() => import('@/pages/ActivityPage'));
const Login = lazy(() => import('@/pages/Login'));
const SetPassword = lazy(() => import('@/pages/SetPassword'));
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword'));
const ResetPassword = lazy(() => import('@/pages/ResetPassword'));
const NotFound = lazy(() => import('@/pages/NotFound'));

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050608]">
        <RefreshCw className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050608]">
        <RefreshCw className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function RootRoute() {

  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050608]">
        <RefreshCw className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Navigate to="/login" replace />;
}

function AppContent() {
  // Initialize smooth scrolling
  useLenis();

  // Track mouse position for 3D effects
  // const mouseRef = useMousePosition();


  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Suspense fallback={null}>
              <Login />
            </Suspense>
          </PublicRoute>
        }
      />
      <Route
        path="/set-password"
        element={
          <PublicRoute>
            <Suspense fallback={null}>
              <SetPassword />
            </Suspense>
          </PublicRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicRoute>
            <Suspense fallback={null}>
              <ForgotPassword />
            </Suspense>
          </PublicRoute>
        }
      />
      <Route
        path="/reset-password"
        element={
          <PublicRoute>
            <Suspense fallback={null}>
              <ResetPassword />
            </Suspense>
          </PublicRoute>
        }
      />
      <Route
        element={
          <ProtectedRoute>
            <Suspense fallback={null}>
              <Dashboard />
            </Suspense>
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Suspense fallback={null}><DashboardOverviewPage /></Suspense>} />
        <Route path="/monitors" element={<Suspense fallback={null}><MonitorsPage /></Suspense>} />
        <Route path="/incidents" element={<Suspense fallback={null}><IncidentsPage /></Suspense>} />
        <Route path="/reports" element={<Suspense fallback={null}><ReportsPage /></Suspense>} />
        <Route path="/status-pages" element={<Suspense fallback={null}><StatusPagesPage /></Suspense>} />
        <Route path="/notifications" element={<Suspense fallback={null}><NotificationsPage /></Suspense>} />
        <Route path="/settings" element={<Suspense fallback={null}><SettingsPage /></Suspense>} />
        <Route path="/activity" element={<Suspense fallback={null}><ActivityPage /></Suspense>} />
      </Route>
      <Route
        path="/"
        element={<RootRoute />}
      />
      <Route
        path="*"
        element={
          <Suspense fallback={null}>
            <NotFound />
          </Suspense>
        }
      />
    </Routes>

  );
}

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;
