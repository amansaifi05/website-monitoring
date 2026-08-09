import { Github, Linkedin, MessageCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const FOOTER_LINKS = {
  Product: ['Features', 'Pricing', 'Changelog', 'Roadmap', 'Status Page'],
  Resources: ['Documentation', 'API Reference', 'Guides', 'Blog', 'Community'],
  Developers: ['GitHub', 'API', 'SDKs', 'CLI Tool', 'Integrations'],
  Company: ['About', 'Careers', 'Blog', 'Contact', 'Press Kit'],
  Legal: ['Privacy Policy', 'Terms of Service', 'Cookie Policy', 'GDPR', 'Security'],
};

export default function Footer() {
  return (
    <footer className="relative pt-20 pb-8">
      {/* Top CTA Area */}
      <div className="container max-w-6xl mx-auto px-4 sm:px-6 mb-16">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 pb-16 border-b border-border">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.5px] text-foreground mb-2">
              Ready to scale?
            </h2>
            <p className="text-sm text-muted-foreground">
              Get notified when we launch new features and updates.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <Input
              type="email"
              placeholder="Enter your email"
              className="h-11 px-4 rounded-lg bg-background border-border w-full sm:w-72"
            />
            <Button className="h-11 px-6 rounded-lg bg-foreground text-background hover:bg-foreground/90 text-sm font-medium whitespace-nowrap">
              Subscribe
            </Button>
          </div>
        </div>
      </div>

      {/* Links Grid */}
      <div className="container max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-8 mb-16">
          {/* Logo column */}
          <div className="col-span-2 sm:col-span-3 lg:col-span-1">
            <a href="#" className="flex items-center gap-2 text-lg font-semibold tracking-tight text-foreground mb-4">
              <div className="w-7 h-7 rounded-lg bg-foreground flex items-center justify-center">
                <span className="text-background text-xs font-bold">W</span>
              </div>
              <span className="font-display">WebSage</span>
            </a>
            <p className="text-xs text-muted-foreground leading-relaxed mb-4">
              Intelligent infrastructure monitoring for modern teams.
            </p>
            {/* Social links */}
            <div className="flex items-center gap-2">
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-8 h-8 rounded-lg flex items-center justify-center bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                aria-label="GitHub"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href="https://discord.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-8 h-8 rounded-lg flex items-center justify-center bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                aria-label="Discord"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-8 h-8 rounded-lg flex items-center justify-center bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                aria-label="LinkedIn"
              >
                <Linkedin className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(FOOTER_LINKS).map(([category, links]) => (
            <div key={category}>
              <h3 className="text-xs font-medium uppercase tracking-wider text-foreground mb-3">
                {category}
              </h3>
              <ul className="space-y-2">
                {links.map((link) => (
                  <li key={link}>
                    <a
                      href="#"
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-border">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} WebSage. All rights reserved.
          </p>
          <div className="flex items-center gap-1.5">
            <div className="status-dot" style={{ width: 8, height: 8 }}>
              <span className="status-dot-ping" />
              <span className="status-dot-solid" />
            </div>
            <span className="text-xs text-muted-foreground">All systems operational</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
