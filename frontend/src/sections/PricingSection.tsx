import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Check, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

const PLANS = [
  {
    name: 'Starter',
    description: 'Perfect for personal projects and small sites',
    price: '0',
    period: 'forever',
    features: [
      '5 websites monitored',
      '5-minute check intervals',
      'Email notifications',
      '7-day data retention',
      'Public status page',
      'SSL monitoring',
    ],
    cta: 'Get Started Free',
    highlighted: false,
  },
  {
    name: 'Pro',
    description: 'For growing teams and businesses',
    price: '19',
    period: 'month',
    features: [
      '50 websites monitored',
      '1-minute check intervals',
      'Email, SMS & Slack alerts',
      '90-day data retention',
      'Custom status page',
      'SSL monitoring',
      'API access',
      'Team collaboration',
    ],
    cta: 'Start Pro Trial',
    highlighted: true,
  },
  {
    name: 'Enterprise',
    description: 'For large organizations with advanced needs',
    price: '99',
    period: 'month',
    features: [
      'Unlimited websites',
      '30-second check intervals',
      'All notification channels',
      '1-year data retention',
      'White-label status pages',
      'Advanced SSL monitoring',
      'Full API access',
      'Priority support',
      'Custom integrations',
      'SSO & SAML',
    ],
    cta: 'Contact Sales',
    highlighted: false,
  },
];

export default function PricingSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section id="pricing" className="py-24 md:py-32 relative" ref={ref}>
      <div className="container max-w-6xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="font-display text-3xl sm:text-[28px] font-medium tracking-[-0.28px] leading-[1.2] text-foreground mb-4">
            Simple, transparent pricing
          </h2>
          <p className="text-sm text-muted-foreground max-w-lg mx-auto">
            Start free, scale as you grow. No hidden fees, no surprises.
          </p>
        </motion.div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-3 gap-4 lg:gap-6">
          {PLANS.map((plan, index) => (
            <PricingCard key={plan.name} plan={plan} index={index} isInView={isInView} />
          ))}
        </div>
      </div>
    </section>
  );
}

function PricingCard({
  plan,
  index,
  isInView,
}: {
  plan: (typeof PLANS)[0];
  index: number;
  isInView: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay: index * 0.15 }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className={`relative rounded-2xl p-6 flex flex-col ${
        plan.highlighted
          ? 'bg-foreground text-background'
          : 'liquid-glass'
      }`}
    >
      {/* Popular badge */}
      {plan.highlighted && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 flex items-center gap-1 px-3 py-1 rounded-full bg-green-500 text-white text-xs font-medium">
          <Zap className="w-3 h-3" />
          Most Popular
        </div>
      )}

      {/* Plan header */}
      <div className="mb-6">
        <h3 className="font-display text-lg font-medium mb-1">{plan.name}</h3>
        <p className={`text-sm ${plan.highlighted ? 'text-background/60' : 'text-muted-foreground'}`}>
          {plan.description}
        </p>
      </div>

      {/* Price */}
      <div className="mb-6">
        <span className="text-4xl font-display font-medium tracking-[-1px]">${plan.price}</span>
        <span className={`text-sm ${plan.highlighted ? 'text-background/60' : 'text-muted-foreground'}`}>
          /{plan.period}
        </span>
      </div>

      {/* Features */}
      <ul className="space-y-3 mb-8 flex-1">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5">
            <Check className={`w-4 h-4 mt-0.5 flex-shrink-0 ${plan.highlighted ? 'text-green-400' : 'text-green-500'}`} />
            <span className={`text-sm ${plan.highlighted ? 'text-background/80' : 'text-muted-foreground'}`}>
              {feature}
            </span>
          </li>
        ))}
      </ul>

      {/* CTA */}
      <Button
        className={`w-full h-10 rounded-lg ${
          plan.highlighted
            ? 'bg-background text-foreground hover:bg-background/90'
            : 'bg-foreground text-background hover:bg-foreground/90'
        }`}
      >
        {plan.cta}
      </Button>
    </motion.div>
  );
}
