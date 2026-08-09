import { lazy, Suspense, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Loader2, ShieldCheck, ArrowRight, TrendingUp } from 'lucide-react';
import { useMousePosition } from '@/hooks/useMousePosition';
import { Label } from '@/components/ui/label';
import { forgotPassword } from '@/services/websiteApi';

const ThreeBackground = lazy(() => import('@/components/ThreeBackground'));

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormErrors {
  email?: string;
}

export default function ForgotPassword() {
  const mouseRef = useMousePosition();
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<{ email?: boolean }>({});
  const [status, setStatus] = useState<'idle' | 'loading' | 'success'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const submitGuard = useRef(false);

  const validate = useCallback((val: string) => {
    const errs: FormErrors = {};
    if (!val.trim()) {
      errs.email = 'Email is required';
    } else if (!EMAIL_REGEX.test(val)) {
      errs.email = 'Enter a valid email address';
    }
    return errs;
  }, []);

  const handleBlur = useCallback(() => {
    setTouched({ email: true });
    setErrors(validate(email));
  }, [email, validate]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (submitGuard.current) return;

      const validationErrors = validate(email);
      setErrors(validationErrors);
      setTouched({ email: true });

      if (Object.keys(validationErrors).length > 0) return;

      submitGuard.current = true;
      setStatus('loading');
      setMessage(null);

      try {
        const res = await forgotPassword({ email });
        setMessage(res.message || 'If the email exists, a password reset link has been sent.');
        setStatus('success');
      } catch (err: any) {
        // OWASP says: always show the same success response even if the call fails on the server
        setMessage('If the email exists, a password reset link has been sent.');
        setStatus('success');
      } finally {
        submitGuard.current = false;
      }
    },
    [email, validate]
  );

  return (
    <div className="dark relative min-h-screen w-full overflow-hidden bg-[#050608] text-foreground">
      {/* ===================== 3D / AMBIENT LAYER ===================== */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_120%_80%_at_50%_-10%,rgba(34,211,238,0.18),transparent_60%),radial-gradient(ellipse_80%_60%_at_85%_90%,rgba(99,102,241,0.16),transparent_60%),radial-gradient(ellipse_70%_60%_at_10%_85%,rgba(16,185,129,0.14),transparent_55%)]" />
        <div className="absolute inset-0 animate-[pulse_8s_ease-in-out_infinite] bg-[radial-gradient(circle_at_50%_50%,rgba(56,189,248,0.08),transparent_70%)]" />

        <Suspense fallback={null}>
          <ThreeBackground mouseRef={mouseRef} />
        </Suspense>

        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,transparent_40%,rgba(0,0,0,0.65)_100%)]" />
        <div className="noise-overlay opacity-[0.04]" />
      </div>

      {/* ===================== FOREGROUND CONTENT ===================== */}
      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 py-12 sm:px-6">
        {/* Brand */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="mb-8 flex flex-col items-center gap-3 text-center"
        >
          <div className="flex items-center gap-2">
            <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 shadow-[0_0_20px_rgba(45,212,191,0.5)]">
              <TrendingUp className="h-5 w-5 text-black" strokeWidth={2.5} />
            </span>
            <span className="text-xl font-semibold tracking-tight">
              <span className="bg-gradient-to-r from-emerald-400 to-emerald-300 bg-clip-text text-transparent">GROWTH</span>{' '}
              <span className="bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">NATIVES</span>
            </span>
          </div>
          <p className="text-sm text-white/40">Internal Office Admin Portal</p>
        </motion.div>

        {/* Glass card */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          className="relative w-full max-w-md"
        >
          <div className="pointer-events-none absolute -inset-px rounded-3xl bg-gradient-to-br from-cyan-400/30 via-transparent to-emerald-400/20 blur-xl" />

          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-8 shadow-[0_8px_40px_rgba(0,0,0,0.5)] backdrop-blur-2xl sm:p-9">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />

            <div className="mb-7">
              <h1 className="text-2xl font-semibold text-white">Forgot password?</h1>
              {status !== 'success' && (
                <p className="mt-1.5 text-sm text-white/45">Enter your email and we'll send you a password reset link.</p>
              )}
            </div>

            <AnimatePresence mode="wait">
              {status === 'success' ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-6"
                >
                  <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-300">
                    {message}
                  </div>
                  <motion.button
                    onClick={() => (window.location.href = '/login')}
                    whileTap={{ scale: 0.98 }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 py-2.5 text-sm font-semibold text-black shadow-[0_0_25px_rgba(45,212,191,0.35)] transition-all hover:shadow-[0_0_35px_rgba(45,212,191,0.5)]"
                  >
                    Return to Login
                  </motion.button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {/* Email */}
                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-xs font-medium text-white/60">
                      Email address
                    </Label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
                      <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@growthnatives.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onBlur={handleBlur}
                        className={`w-full rounded-xl border bg-white/5 py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-white/25 outline-none transition-all focus:bg-white/[0.07] focus:ring-2 ${
                          touched.email && errors.email
                            ? 'border-red-500/50 focus:ring-red-500/30'
                            : 'border-white/10 focus:border-cyan-400/40 focus:ring-cyan-400/20'
                        }`}
                      />
                    </div>
                    <AnimatePresence>
                      {touched.email && errors.email && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="text-xs text-red-400"
                        >
                          {errors.email}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Submit */}
                  <motion.button
                    type="submit"
                    disabled={status === 'loading'}
                    whileTap={{ scale: 0.98 }}
                    className="group relative mt-2 flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 py-2.5 text-sm font-semibold text-black shadow-[0_0_25px_rgba(45,212,191,0.35)] transition-all hover:shadow-[0_0_35px_rgba(45,212,191,0.5)] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {status === 'loading' ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Sending Reset Link…
                      </>
                    ) : (
                      <>
                        Send Reset Link
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </>
                    )}
                  </motion.button>

                  <div className="flex justify-center pt-2">
                    <a
                      href="/login"
                      className="text-xs font-medium text-cyan-400/80 transition-colors hover:text-cyan-300"
                    >
                      Back to sign in
                    </a>
                  </div>
                </form>
              )}
            </AnimatePresence>

            <div className="mt-7 flex items-center justify-center gap-1.5 text-[11px] text-white/30">
              <ShieldCheck className="h-3.5 w-3.5" />
              Access restricted to authorized employees only
            </div>
          </div>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="mt-8 text-center text-xs text-white/25"
        >
          © {new Date().getFullYear()} Growth Natives — Internal Systems
        </motion.p>
      </div>
    </div>
  );
}
