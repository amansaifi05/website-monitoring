import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const FAQS = [
  {
    question: 'How does Website Monitoring work?',
    answer:
      'Website Monitoring uses a global network of monitoring nodes to check your websites and APIs at regular intervals. We perform HTTP/HTTPS requests from multiple locations worldwide and measure response time, status codes, and SSL certificate validity. If a check fails from multiple locations, we instantly alert you through your chosen notification channels.',
  },
  {
    question: 'What check intervals are available?',
    answer:
      'Depending on your plan, you can choose check intervals from 30 seconds to 5 minutes. Our Starter plan offers 5-minute intervals, Pro offers 1-minute intervals, and Enterprise includes 30-second intervals for the most critical monitoring needs.',
  },
  {
    question: 'How are alerts delivered?',
    answer:
      'Website Monitoring supports multiple notification channels including Email, SMS, Slack, Discord, Microsoft Teams, PagerDuty, Opsgenie, and custom Webhooks. You can configure different channels for different websites and set escalation policies for critical alerts.',
  },
  {
    question: 'Can I create public status pages?',
    answer:
      'Yes! All plans include public status pages that you can customize with your branding. Share these pages with your customers to keep them informed about your service health. Pro and Enterprise plans offer custom domains and white-label options.',
  },
  {
    question: 'Is there a free plan?',
    answer:
      'Absolutely. Our Starter plan is completely free and includes monitoring for up to 5 websites with 5-minute check intervals, email notifications, and a public status page. It is perfect for personal projects and small sites.',
  },
  {
    question: 'How does SSL monitoring work?',
    answer:
      'Website Monitoring automatically checks your SSL certificates for expiration and configuration issues. We alert you before certificates expire and detect common SSL problems like certificate chain issues, weak ciphers, and protocol vulnerabilities.',
  },
  {
    question: 'Can I self-host Website Monitoring?',
    answer:
      'Yes, our Enterprise plan includes a self-hosted option for organizations with strict compliance requirements. You can deploy Website Monitoring on your own infrastructure with full data privacy and control.',
  },
  {
    question: 'What is your data retention policy?',
    answer:
      'Data retention varies by plan: Starter keeps 7 days of history, Pro keeps 90 days, and Enterprise retains data for a full year. All plans offer data export functionality for your records.',
  },
];

export default function FAQSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section className="py-24 md:py-32 relative" ref={ref}>
      <div className="container max-w-3xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h2 className="font-display text-3xl sm:text-[28px] font-medium tracking-[-0.28px] leading-[1.2] text-foreground mb-4">
            Frequently asked questions
          </h2>
          <p className="text-sm text-muted-foreground max-w-lg mx-auto">
            Everything you need to know about Website Monitoring
          </p>
        </motion.div>

        {/* FAQ Accordion */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <Accordion type="single" collapsible className="space-y-3">
            {FAQS.map((faq, index) => (
              <AccordionItem
                key={index}
                value={`item-${index}`}
                className="liquid-glass rounded-xl px-5 border-0 data-[state=open]:rounded-xl"
              >
                <AccordionTrigger className="text-sm font-medium text-left hover:no-underline py-4">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-4">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>
      </div>
    </section>
  );
}
