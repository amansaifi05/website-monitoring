import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Star } from 'lucide-react';

const TESTIMONIALS = [
  {
    name: 'Sarah Chen',
    role: 'VP of Engineering',
    company: 'Vercel',
    avatar: 'SC',
    content:
      'Website Monitoring has been instrumental in keeping our edge network running smoothly. The sub-minute alerting has saved us countless times during incidents.',
    rating: 5,
  },
  {
    name: 'Marcus Johnson',
    role: 'DevOps Lead',
    company: 'Stripe',
    avatar: 'MJ',
    content:
      'We migrated from a legacy monitoring tool and never looked back. The dashboard is beautiful, the API is clean, and the reliability is unmatched.',
    rating: 5,
  },
  {
    name: 'Elena Rodriguez',
    role: 'CTO',
    company: 'Linear',
    avatar: 'ER',
    content:
      'The team loves the status pages we can share with customers. Website Monitoring makes incident communication effortless and keeps our users informed.',
    rating: 5,
  },
];

export default function TestimonialsSection() {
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
          className="text-center mb-16"
        >
          <h2 className="font-display text-3xl sm:text-[28px] font-medium tracking-[-0.28px] leading-[1.2] text-foreground mb-4">
            Trusted by engineering teams worldwide
          </h2>
          <p className="text-sm text-muted-foreground max-w-lg mx-auto">
            See what industry leaders say about Website Monitoring
          </p>
        </motion.div>

        {/* Testimonial Cards */}
        <div className="grid md:grid-cols-3 gap-4 lg:gap-6">
          {TESTIMONIALS.map((testimonial, index) => (
            <TestimonialCard
              key={testimonial.name}
              testimonial={testimonial}
              index={index}
              isInView={isInView}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function TestimonialCard({
  testimonial,
  index,
  isInView,
}: {
  testimonial: (typeof TESTIMONIALS)[0];
  index: number;
  isInView: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay: index * 0.15 }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className="liquid-glass rounded-2xl p-6 flex flex-col"
    >
      {/* Rating */}
      <div className="flex items-center gap-0.5 mb-4">
        {Array.from({ length: testimonial.rating }).map((_, i) => (
          <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
        ))}
      </div>

      {/* Quote */}
      <p className="text-sm text-foreground leading-relaxed mb-6 flex-1">
        &ldquo;{testimonial.content}&rdquo;
      </p>

      {/* Author */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center">
          <span className="text-sm font-medium">{testimonial.avatar}</span>
        </div>
        <div>
          <div className="text-sm font-medium">{testimonial.name}</div>
          <div className="text-xs text-muted-foreground">
            {testimonial.role} at {testimonial.company}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
