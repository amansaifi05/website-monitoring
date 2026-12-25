import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import {
  Globe,
  Timer,
  Bell,
  BarChart3,
  Shield,
  Server,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Globe,
    title: 'Website Monitoring',
    description:
      'Monitor your websites from 24 global locations. Get real-time status updates with sub-minute check intervals and instant detection of any downtime.',
    color: '#22c55e',
  },
  {
    icon: Timer,
    title: 'Response Time Tracking',
    description:
      'Track response times with millisecond precision. Identify performance bottlenecks across different regions and optimize your infrastructure.',
    color: '#3b82f6',
  },
  {
    icon: Bell,
    title: 'Downtime Alerts',
    description:
      'Receive instant notifications via email, SMS, Slack, Discord, or webhook when your services go down. Customize alert thresholds and escalation policies.',
    color: '#f59e0b',
  },
  {
    icon: BarChart3,
    title: 'Historical Reports',
    description:
      'Access detailed uptime reports and analytics. Export data, generate SLA reports, and share public status pages with your team and customers.',
    color: '#8b5cf6',
  },
  {
    icon: Shield,
    title: 'SSL Monitoring',
    description:
      'Track SSL certificate expiration and configuration. Get alerted before certificates expire and ensure your HTTPS is always properly configured.',
    color: '#ec4899',
  },
  {
    icon: Server,
    title: 'Self-Hosted Option',
    description:
      'Deploy Website Monitoring on your own infrastructure for complete data privacy and control. Perfect for enterprises with strict compliance requirements.',
    color: '#06b6d4',
  },
];

export default function FeaturesSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section id="features" className="py-24 md:py-32 relative" ref={ref}>
      <div className="container max-w-6xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="font-display text-3xl sm:text-[28px] font-medium tracking-[-0.28px] leading-[1.2] text-foreground mb-4">
            Everything you need to stay online
          </h2>
          <p className="text-sm text-muted-foreground max-w-lg mx-auto">
            Comprehensive monitoring tools designed for modern infrastructure teams
          </p>
        </motion.div>

        {/* Features Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((feature, index) => (
            <FeatureCard
              key={feature.title}
              feature={feature}
              index={index}
              isInView={isInView}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function FeatureCard({
  feature,
  index,
  isInView,
}: {
  feature: (typeof FEATURES)[0];
  index: number;
  isInView: boolean;
}) {
  const Icon = feature.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className="group relative liquid-glass rounded-2xl p-6 cursor-default"
    >
      {/* Glow effect on hover */}
      <div
        className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 50% 0%, ${feature.color}15 0%, transparent 70%)`,
        }}
      />

      {/* Icon */}
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110"
        style={{ backgroundColor: `${feature.color}15` }}
      >
        <Icon className="w-5 h-5" style={{ color: feature.color }} />
      </div>

      {/* Content */}
      <h3 className="font-display text-lg font-medium tracking-[-0.18px] text-foreground mb-2">
        {feature.title}
      </h3>
      <p className="text-sm text-muted-foreground leading-relaxed">
        {feature.description}
      </p>

      {/* Bottom border glow */}
      <div
        className="absolute bottom-0 left-4 right-4 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{
          background: `linear-gradient(90deg, transparent, ${feature.color}40, transparent)`,
        }}
      />
    </motion.div>
  );
}
