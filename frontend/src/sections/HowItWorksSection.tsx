import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Plus, Zap, BellRing, ArrowDown } from 'lucide-react';

const STEPS = [
  {
    number: '01',
    icon: Plus,
    title: 'Add Your Website',
    description:
      'Enter your website URL and choose your monitoring preferences. Set check intervals from 30 seconds to 5 minutes.',
    details: ['Unlimited websites', 'Custom check intervals', 'Global monitoring locations'],
  },
  {
    number: '02',
    icon: Zap,
    title: 'Automatic Monitoring',
    description:
      'Our global network of monitoring nodes begins checking your site immediately. We track uptime, response time, and SSL health.',
    details: ['24/7 automated checks', 'Multi-region verification', 'SSL certificate tracking'],
  },
  {
    number: '03',
    icon: BellRing,
    title: 'Receive Alerts',
    description:
      'Get instant notifications when issues are detected. Choose from email, SMS, Slack, Discord, or custom webhooks.',
    details: ['Instant notifications', 'Multi-channel alerts', 'Escalation policies'],
  },
];

export default function HowItWorksSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section id="how-it-works" className="py-24 md:py-32 relative" ref={ref}>
      <div className="container max-w-6xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="font-display text-3xl sm:text-[28px] font-medium tracking-[-0.28px] leading-[1.2] text-foreground mb-4">
            Get started in three simple steps
          </h2>
          <p className="text-sm text-muted-foreground max-w-lg mx-auto">
            From setup to monitoring in under 60 seconds
          </p>
        </motion.div>

        {/* Steps */}
        <div className="max-w-2xl mx-auto">
          {STEPS.map((step, index) => (
            <div key={step.number}>
              <StepCard step={step} index={index} isInView={isInView} />
              {index < STEPS.length - 1 && (
                <StepArrow isInView={isInView} delay={index * 0.3 + 0.3} />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function StepCard({
  step,
  index,
  isInView,
}: {
  step: (typeof STEPS)[0];
  index: number;
  isInView: boolean;
}) {
  const Icon = step.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay: index * 0.3 }}
      className="liquid-glass rounded-2xl p-6 sm:p-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6">
        {/* Number + Icon */}
        <div className="flex items-center gap-3 sm:flex-col sm:items-center sm:gap-2">
          <div className="w-14 h-14 rounded-xl bg-black/5 dark:bg-white/5 flex items-center justify-center">
            <Icon className="w-6 h-6 text-foreground" />
          </div>
          <span className="font-mono text-xs text-muted-foreground">{step.number}</span>
        </div>

        {/* Content */}
        <div className="flex-1">
          <h3 className="font-display text-xl font-medium tracking-[-0.18px] text-foreground mb-2">
            {step.title}
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed mb-4">
            {step.description}
          </p>

          {/* Detail tags */}
          <div className="flex flex-wrap gap-2">
            {step.details.map((detail) => (
              <span
                key={detail}
                className="inline-flex items-center px-2.5 py-1 rounded-md bg-black/5 dark:bg-white/5 text-xs font-mono text-muted-foreground"
              >
                {detail}
              </span>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function StepArrow({ isInView, delay }: { isInView: boolean; delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, scaleY: 0 }}
      animate={isInView ? { opacity: 1, scaleY: 1 } : {}}
      transition={{ duration: 0.4, delay }}
      className="flex justify-center py-4"
    >
      <div className="flex flex-col items-center">
        <div className="w-px h-6 bg-gradient-to-b from-border to-transparent" />
        <ArrowDown className="w-4 h-4 text-muted-foreground animate-bounce" />
        <div className="w-px h-6 bg-gradient-to-b from-transparent to-border" />
      </div>
    </motion.div>
  );
}
