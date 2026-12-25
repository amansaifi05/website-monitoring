import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sun, Moon, Menu, X } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui/button';

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Documentation', href: '#docs' },
];

export default function GlassNavbar() {
  const { theme, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (href: string) => {
    const el = document.querySelector(href);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
    setMobileMenuOpen(false);
  };

  return (
    <>
      <motion.nav
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className={`fixed top-4 left-0 right-0 mx-auto z-50 w-[calc(100%-2rem)] max-w-5xl transition-all duration-300 ${
          scrolled ? 'top-2' : 'top-4'
        }`}
      >
        <div
          className={`liquid-glass rounded-2xl px-4 py-2.5 flex items-center justify-between transition-all duration-300 ${
            scrolled ? 'shadow-lg' : ''
          }`}
        >
          {/* Logo */}
          <a
            href="#"
            className="flex items-center gap-2 text-lg font-semibold tracking-tight text-foreground"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <img src="/logo.png" alt="Website Monitoring logo" className="w-7 h-7 object-contain" />
            <span className="font-display">Website Monitoring</span>
          </a>

          {/* Center Nav Links — Desktop */}
          <div className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <button
                key={link.label}
                onClick={() => scrollToSection(link.href)}
                className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
              >
                {link.label}
              </button>
            ))}
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="liquid-glass-button p-2 rounded-lg"
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={theme}
                  initial={{ y: -10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 10, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {theme === 'light' ? (
                    <Sun className="w-4 h-4" />
                  ) : (
                    <Moon className="w-4 h-4" />
                  )}
                </motion.div>
              </AnimatePresence>
            </button>

            {/* Login — Desktop */}
            <button
              onClick={() => navigate('/login')}
              className="hidden md:block px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Log in
            </button>

            {/* Get Started — Desktop */}
            <Button
              className="hidden md:inline-flex h-8 px-4 text-sm rounded-lg bg-foreground text-background hover:bg-foreground/90"
              onClick={() => scrollToSection('#cta')}
            >
              Get Started
            </Button>

            {/* Mobile Menu Toggle */}
            <button
              className="md:hidden liquid-glass-button p-2 rounded-lg"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </motion.nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-x-4 top-20 z-40 liquid-glass rounded-2xl p-6 md:hidden"
          >
            <div className="flex flex-col gap-2">
              {NAV_LINKS.map((link) => (
                <button
                  key={link.label}
                  onClick={() => scrollToSection(link.href)}
                  className="px-4 py-3 text-left text-sm text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
                >
                  {link.label}
                </button>
              ))}
              <hr className="my-2 border-border" />
              <button
                onClick={() => navigate('/login')}
                className="px-4 py-3 text-left text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Log in
              </button>
              <Button
                className="w-full h-10 rounded-lg bg-foreground text-background hover:bg-foreground/90"
                onClick={() => scrollToSection('#cta')}
              >
                Get Started
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
