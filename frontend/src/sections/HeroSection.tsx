import React from 'react';
import { motion } from 'framer-motion';
import { Github, ArrowRight, Activity, Globe, Clock, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-end pb-20 md:pb-32 overflow-hidden">
      {/* Content */}
      <div className="container max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-end">
          {/* Left: Text Content */}
          <div className="space-y-8">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[52px] font-medium tracking-[-1.56px] leading-[1.1] text-foreground">
                Infrastructure
                <br />
                intelligence, designed
                <br />
                for motion.
              </h1>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="text-base sm:text-lg text-muted-foreground max-w-lg leading-relaxed"
            >
              Monitor globally. Analyze instantly. Resolve automatically.
              Website Monitoring continuously monitors your websites, APIs, and services with
              real-time health checks, lightning-fast response tracking, and instant
              downtime alerts.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="flex flex-wrap gap-3"
            >
              <Button
                className="h-11 px-6 rounded-lg bg-foreground text-background hover:bg-foreground/90 text-sm font-medium"
                onClick={() => document.querySelector('#cta')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Start Monitoring
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button
                variant="outline"
                className="h-11 px-6 rounded-lg text-sm font-medium liquid-glass-button border-0"
              >
                <Github className="w-4 h-4 mr-2" />
                GitHub
              </Button>
            </motion.div>
          </div>

          {/* Right: Floating Dashboard Preview */}
          <motion.div
            initial={{ opacity: 0, x: 50, y: 20 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ duration: 1, delay: 0.5 }}
            className="relative hidden lg:block"
          >
            <DashboardPreview />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ──────────────────────────────────────────────
   Floating Dashboard Preview Component
   A glassmorphism dashboard card that floats
   ────────────────────────────────────────────── */
function DashboardPreview() {
  return (
    <div className="relative animate-float">
      {/* Main Dashboard Card */}
      <div className="liquid-glass rounded-2xl p-5 w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-400/80" />
            <div className="w-3 h-3 rounded-full bg-yellow-400/80" />
            <div className="w-3 h-3 rounded-full bg-green-400/80" />
          </div>
          <span className="text-xs font-mono text-muted-foreground">Dashboard Preview</span>
        </div>

        {/* Status Row */}
        <div className="flex items-center gap-3 mb-4">
          <div className="status-dot">
            <span className="status-dot-ping" />
            <span className="status-dot-solid" />
          </div>
          <span className="text-xs font-mono text-muted-foreground">All systems operational</span>
        </div>

        {/* Website Card */}
        <div className="bg-black/5 dark:bg-white/5 rounded-xl p-4 mb-3">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">google.com</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="status-dot" style={{ width: 8, height: 8 }}>
                <span className="status-dot-ping" style={{ animationDuration: '2s' }} />
                <span className="status-dot-solid" />
              </div>
              <span className="text-xs font-mono text-green-500 font-medium">UP</span>
            </div>
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <MetricBox label="Response" value="152ms" icon={<Activity className="w-3 h-3" />} />
            <MetricBox label="Uptime" value="99.99%" icon={<Shield className="w-3 h-3" />} />
            <MetricBox label="Checked" value="2s ago" icon={<Clock className="w-3 h-3" />} />
          </div>

          {/* Mini Chart */}
          <MiniChart />
        </div>

        {/* Second Website */}
        <div className="bg-black/5 dark:bg-white/5 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">api.example.com</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="status-dot" style={{ width: 8, height: 8 }}>
                <span className="status-dot-ping" style={{ animationDuration: '2.5s' }} />
                <span className="status-dot-solid" />
              </div>
              <span className="text-xs font-mono text-green-500 font-medium">UP</span>
            </div>
          </div>
        </div>
      </div>

      {/* Floating notification badge */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 1.2, duration: 0.5 }}
        className="absolute -top-4 -right-4 liquid-glass rounded-xl px-3 py-2"
      >
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
          <span className="text-xs font-mono">Alert sent</span>
        </div>
      </motion.div>

      {/* Floating stats badge */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 1.4, duration: 0.5 }}
        className="absolute -bottom-3 -left-6 liquid-glass rounded-xl px-3 py-2"
      >
        <div className="flex items-center gap-2">
          <Activity className="w-3 h-3 text-green-500" />
          <span className="text-xs font-mono">24 regions active</span>
        </div>
      </motion.div>
    </div>
  );
}

function MetricBox({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="bg-black/5 dark:bg-white/5 rounded-lg p-2">
      <div className="flex items-center gap-1 mb-1">
        {icon}
        <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</span>
      </div>
      <span className="text-sm font-mono font-medium">{value}</span>
    </div>
  );
}

function MiniChart() {
  const points = [30, 45, 35, 50, 40, 55, 45, 60, 50, 48, 52, 45, 38, 42, 35];
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = max - min;

  const pathD = points
    .map((p, i) => {
      const x = (i / (points.length - 1)) * 100;
      const y = 100 - ((p - min) / range) * 80 - 10;
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    })
    .join(' ');

  return (
    <div className="mt-3">
      <svg viewBox="0 0 100 40" className="w-full h-8" preserveAspectRatio="none">
        <defs>
          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22c55e" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#22c55e" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${pathD} L 100 40 L 0 40 Z`} fill="url(#chartGradient)" />
        <path d={pathD} fill="none" stroke="#22c55e" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
