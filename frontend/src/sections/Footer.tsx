import { useState } from 'react';
import { motion } from 'framer-motion';
import { Github, Linkedin, MessageCircle, Send, Check } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const FOOTER_LINKS = {
  Product: ['Features', 'Pricing', 'Changelog', 'Roadmap', 'Status Page'],
  Resources: ['Documentation', 'API Reference', 'Guides', 'Blog', 'Community'],
  Developers: ['GitHub', 'API', 'SDKs', 'CLI Tool', 'Integrations'],
  Company: ['About', 'Careers', 'Blog', 'Contact', 'Press Kit'],
  Legal: ['Privacy Policy', 'Terms of Service', 'Cookie Policy', 'GDPR', 'Security'],
};

const SOCIAL_LINKS = [
  {
    name: 'GitHub',
    url: 'https://github.com',
    icon: Github,
    color: 'hover:text-[#24292e] hover:shadow-[0_0_15px_rgba(36,41,46,0.3)] dark:hover:shadow-[0_0_15px_rgba(255,255,255,0.15)]',
  },
  {
    name: 'Discord',
    url: 'https://discord.com',
    icon: MessageCircle,
    color: 'hover:text-[#5865F2] hover:shadow-[0_0_15px_rgba(88,101,242,0.4)]',
  },
  {
    name: 'LinkedIn',
    url: 'https://linkedin.com',
    icon: Linkedin,
    color: 'hover:text-[#0A66C2] hover:shadow-[0_0_15px_rgba(10,102,194,0.4)]',
  },
];

type FooterProps = {
  variant?: 'landing' | 'compact';
  className?: string;
};

export default function Footer({ variant = 'landing', className = '' }: FooterProps) {
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setIsSubscribed(true);
    setTimeout(() => {
      setEmail('');
      setIsSubscribed(false);
    }, 3000);
  };

  const isCompact = variant === 'compact';

  return (
    <footer className={`relative w-full z-10 transition-colors duration-300 ${isCompact ? 'py-6 border-t border-border/40 bg-background/25 backdrop-blur-md' : 'pt-24 pb-8'} ${className}`}>
      
      {/* Noise Overlay for texture */}
      {!isCompact && <div className="noise-overlay" />}

      {/* Main Landing Footer Content */}
      {!isCompact ? (
        <div className="container max-w-6xl mx-auto px-4 sm:px-6">
          
          {/* Top Newsletter CTA Area */}
          <div className="mb-20">
            <div className="liquid-glass relative overflow-hidden rounded-3xl p-6 sm:p-10 md:p-12 border border-border/40 bg-card/45 dark:bg-card/25 backdrop-blur-xl shadow-2xl flex flex-col lg:flex-row items-center justify-between gap-8">
              
              {/* Dynamic glowing lights behind the glass panel */}
              <div className="absolute -top-12 -left-12 w-32 h-32 bg-primary/20 dark:bg-primary/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10 text-center lg:text-left max-w-md">
                <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-foreground mb-3">
                  Scale your monitoring
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Join modern engineering teams and get real-time alerts. Sign up for our newsletter below.
                </p>
              </div>

              <form onSubmit={handleSubscribe} className="relative z-10 flex flex-col sm:flex-row gap-3 w-full lg:w-auto max-w-md">
                <div className="relative flex-1 sm:w-72">
                  <Input
                    type="email"
                    required
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-11 px-4 rounded-xl bg-background/50 border-border/60 text-sm focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary transition-all duration-300 w-full"
                  />
                </div>
                <Button 
                  type="submit" 
                  disabled={isSubscribed}
                  className="h-11 px-6 rounded-xl bg-foreground text-background hover:bg-foreground/90 text-sm font-medium whitespace-nowrap shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  {isSubscribed ? (
                    <span className="flex items-center gap-2">
                      <Check className="w-4 h-4" /> Subscribed
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Send className="w-3.5 h-3.5" /> Subscribe
                    </span>
                  )}
                </Button>
              </form>
            </div>
          </div>

          {/* Links and Branding Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-x-8 gap-y-12 mb-20">
            {/* Logo and Brand details */}
            <div className="col-span-1 sm:col-span-2 lg:col-span-1 flex flex-col items-center sm:items-start text-center sm:text-left">
              <a 
                href="#" 
                className="flex items-center gap-2 text-lg font-semibold tracking-tight text-foreground mb-4 group"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <motion.div 
                  whileHover={{ rotate: 10, scale: 1.05 }}
                  className="w-8 h-8 rounded-xl bg-foreground flex items-center justify-center shadow-lg group-hover:shadow-primary/25 group-hover:bg-primary transition-colors duration-300"
                >
                  <span className="text-background text-xs font-bold font-display">W</span>
                </motion.div>
                <span className="font-display font-bold">Website Monitoring</span>
              </a>
              <p className="text-xs text-muted-foreground leading-relaxed mb-6 max-w-[240px]">
                Intelligent website consensus infrastructure monitoring for modern teams.
              </p>
              
              {/* Animated Social Links */}
              <div className="flex items-center gap-3">
                {SOCIAL_LINKS.map((social) => {
                  const Icon = social.icon;
                  return (
                    <motion.a
                      key={social.name}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      whileHover={{ y: -3, scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center border border-border/30 bg-card/45 dark:bg-card/25 text-muted-foreground hover:border-border/80 transition-all duration-300 ${social.color}`}
                      aria-label={social.name}
                    >
                      <Icon className="w-4 h-4" />
                    </motion.a>
                  );
                })}
              </div>
            </div>

            {/* Links Columns */}
            {Object.entries(FOOTER_LINKS).map(([category, links]) => (
              <div key={category} className="text-center sm:text-left">
                <h3 className="text-xs font-bold uppercase tracking-widest text-foreground/80 mb-4">
                  {category}
                </h3>
                <ul className="space-y-3">
                  {links.map((link) => (
                    <li key={link}>
                      <motion.a
                        href="#"
                        whileHover={{ x: 4, color: 'var(--foreground)' }}
                        className="text-xs text-muted-foreground hover:text-foreground transition-colors inline-block"
                      >
                        {link}
                      </motion.a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Bottom Row */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-8 border-t border-border/40">
            <p className="text-xs text-muted-foreground text-center sm:text-left">
              &copy; {new Date().getFullYear()} Website Monitoring. All rights reserved.
            </p>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-500/10 bg-emerald-500/5 backdrop-blur-sm">
              <div className="status-dot flex items-center justify-center" style={{ width: 8, height: 8 }}>
                <span className="status-dot-ping bg-emerald-500" />
                <span className="status-dot-solid bg-emerald-500" />
              </div>
              <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                All systems operational
              </span>
            </div>
          </div>

        </div>
      ) : (
        /* Compact/Dashboard Footer content - Highly Responsive */
        <div className="container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between text-xs text-muted-foreground">
            
            {/* Left side: branding, year & copyright */}
            <div className="flex flex-col items-center sm:items-start gap-2">
              <a 
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex items-center gap-1.5 font-semibold text-foreground group"
              >
                <div className="w-5 h-5 rounded-md bg-foreground text-background flex items-center justify-center text-[10px] font-bold group-hover:bg-primary group-hover:text-background transition-colors duration-200">
                  W
                </div>
                <span className="font-display tracking-tight font-semibold">Website Monitoring</span>
              </a>
              <p className="text-[11px] text-muted-foreground/80 text-center sm:text-left">
                &copy; {new Date().getFullYear()} All rights reserved.
              </p>
            </div>

            {/* Middle: Compact Operational State */}
            <div className="flex flex-col items-center sm:flex-row gap-4 sm:gap-6">
              
              <div className="flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-500/10 bg-emerald-500/5">
                <div className="status-dot flex items-center justify-center" style={{ width: 7, height: 7 }}>
                  <span className="status-dot-ping bg-emerald-500" />
                  <span className="status-dot-solid bg-emerald-500" />
                </div>
                <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  All systems operational
                </span>
              </div>

              {/* Right side: Quick Links with motion hover */}
              <div className="flex items-center justify-center gap-4 text-[11px] font-medium flex-wrap">
                {['Documentation', 'Support', 'Privacy', 'Terms'].map((item) => (
                  <motion.a
                    key={item}
                    href="#"
                    whileHover={{ y: -1, color: 'var(--foreground)' }}
                    className="hover:text-foreground transition-colors duration-200"
                  >
                    {item}
                  </motion.a>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

    </footer>
  );
}
