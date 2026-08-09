import { useRef, useEffect, useState } from 'react';
import { motion, useInView } from 'framer-motion';

const STATS = [
  {
    value: 99.99,
    suffix: '%',
    label: 'Uptime SLA',
    decimals: 2,
  },
  {
    value: 150,
    suffix: 'ms',
    label: 'Avg Response',
    decimals: 0,
  },
  {
    value: 1000,
    suffix: '+',
    label: 'Websites Monitored',
    decimals: 0,
  },
  {
    value: 24,
    suffix: '/7',
    label: 'Monitoring',
    decimals: 0,
  },
];

export default function StatisticsSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section className="py-24 md:py-32 relative" ref={ref}>
      <div className="container max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {STATS.map((stat, index) => (
            <StatCard key={stat.label} stat={stat} index={index} isInView={isInView} />
          ))}
        </div>
      </div>
    </section>
  );
}

function StatCard({
  stat,
  index,
  isInView,
}: {
  stat: (typeof STATS)[0];
  index: number;
  isInView: boolean;
}) {
  const [displayValue, setDisplayValue] = useState(0);
  const countRef = useRef(0);
  const rafRef = useRef(0);

  useEffect(() => {
    if (!isInView) return;

    const duration = 2000; // 2 seconds
    const startTime = performance.now();

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = eased * stat.value;

      countRef.current = current;
      setDisplayValue(current);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(rafRef.current);
  }, [isInView, stat.value]);

  const formattedValue =
    stat.decimals > 0 ? displayValue.toFixed(stat.decimals) : Math.round(displayValue).toString();

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay: index * 0.15 }}
      className="liquid-glass rounded-2xl p-6 text-center"
    >
      <div className="text-3xl sm:text-4xl lg:text-5xl font-display font-medium tracking-[-1px] text-foreground mb-2">
        {formattedValue}
        <span className="text-2xl sm:text-3xl text-muted-foreground">{stat.suffix}</span>
      </div>
      <div className="text-xs sm:text-sm text-muted-foreground uppercase tracking-wider">
        {stat.label}
      </div>
    </motion.div>
  );
}
