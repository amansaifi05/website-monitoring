import { lazy, Suspense, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, Loader2, ShieldCheck, ArrowRight, TrendingUp } from 'lucide-react';
import { useMousePosition } from '@/hooks/useMousePosition';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';

const ThreeBackground = lazy(() => import('@/components/ThreeBackground'));

/* -------------------------------------------------------------------------
 * Pure validation helpers — kept outside the component, zero dependency on
 * the 3D layer. The animation can fail/be disabled and login logic is
 * completely unaffected.
 * ---------------------------------------------------------------------- */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormErrors {
  email?: string;
  password?: string;
}

function validate(email: string, password: string): FormErrors {
  const errors: FormErrors = {};
  if (!email.trim()) {
    errors.email = 'Email is required';
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Enter a valid email address';
  }
  if (!password) {
    errors.password = 'Password is required';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters';
  }
  return errors;
}

export default function Login() {
  const { login } = useAuth();
  // Mouse tracking is purely cosmetic input for the 3D scene.
  const mouseRef = useMousePosition();

  // ---- Auth/form state (fully isolated from the canvas above) ----
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({});
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'success'>('idle');
  const [serverError, setServerError] = useState<string | null>(null);
  const submitGuard = useRef(false);

  const handleBlur = useCallback(
    (field: 'email' | 'password') => {
      setTouched((t) => ({ ...t, [field]: true }));
      setErrors(validate(email, password));
    },
    [email, password]
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (submitGuard.current) return;

      const validationErrors = validate(email, password);
      setErrors(validationErrors);
      setTouched({ email: true, password: true });
      setServerError(null);

      if (Object.keys(validationErrors).length > 0) return;

      submitGuard.current = true;
      setStatus('loading');

      try {
        await login(email, password);
        setStatus('success');
      } catch (err: any) {
        setStatus('error');
        setServerError(err.message || 'Invalid email or password. Please try again.');
      } finally {
        submitGuard.current = false;
      }
    },
    [email, password, login]
  );

  return (
    <div className="dark relative min-h-screen w-full overflow-hidden bg-[#050608] text-foreground">
      {/* ===================== 3D / AMBIENT LAYER ===================== */}
      <div className="pointer-events-none absolute inset-0">
        {/* Animated gradient base */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_120%_80%_at_50%_-10%,rgba(34,211,238,0.18),transparent_60%),radial-gradient(ellipse_80%_60%_at_85%_90%,rgba(99,102,241,0.16),transparent_60%),radial-gradient(ellipse_70%_60%_at_10%_85%,rgba(16,185,129,0.14),transparent_55%)]" />
        <div className="absolute inset-0 animate-[pulse_8s_ease-in-out_infinite] bg-[radial-gradient(circle_at_50%_50%,rgba(56,189,248,0.08),transparent_70%)]" />

        {/* Three.js canvas: particles, floating geometry, aurora */}
        <Suspense fallback={null}>
          <ThreeBackground mouseRef={mouseRef} />
        </Suspense>

        {/* Subtle grid + vignette for depth */}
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
          {/* Glow ring behind card */}
          <div className="pointer-events-none absolute -inset-px rounded-3xl bg-gradient-to-br from-cyan-400/30 via-transparent to-emerald-400/20 blur-xl" />

          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-8 shadow-[0_8px_40px_rgba(0,0,0,0.5)] backdrop-blur-2xl sm:p-9">
            {/* Top sheen */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />

            <div className="mb-7">
              <h1 className="text-2xl font-semibold text-white">Welcome back</h1>
              <p className="mt-1.5 text-sm text-white/45">Sign in with your company credentials to continue.</p>
            </div>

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
                    autoComplete="username"
                    placeholder="you@growthnatives.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={() => handleBlur('email')}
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

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-xs font-medium text-white/60">
                    Password
                  </Label>
                  <a href="/forgot-password" className="text-xs font-medium text-cyan-400/80 transition-colors hover:text-cyan-300">
                    Forgot password?
                  </a>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onBlur={() => handleBlur('password')}
                    className={`w-full rounded-xl border bg-white/5 py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-white/25 outline-none transition-all focus:bg-white/[0.07] focus:ring-2 ${
                      touched.password && errors.password
                        ? 'border-red-500/50 focus:ring-red-500/30'
                        : 'border-white/10 focus:border-cyan-400/40 focus:ring-cyan-400/20'
                    }`}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/35 transition-colors hover:text-white/70"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <AnimatePresence>
                  {touched.password && errors.password && (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="text-xs text-red-400"
                    >
                      {errors.password}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              {/* Remember me */}
              <div className="flex items-center gap-2 pt-1">
                <Checkbox
                  id="remember"
                  checked={remember}
                  onCheckedChange={(v) => setRemember(v === true)}
                  className="border-white/20 data-[state=checked]:border-cyan-400 data-[state=checked]:bg-cyan-400 data-[state=checked]:text-black"
                />
                <Label htmlFor="remember" className="cursor-pointer text-xs font-normal text-white/55">
                  Remember me on this device
                </Label>
              </div>

              {/* Server error */}
              <AnimatePresence>
                {status === 'error' && serverError && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300"
                  >
                    {serverError}
                  </motion.div>
                )}
              </AnimatePresence>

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
                    Signing in…
                  </>
                ) : status === 'success' ? (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Signed in
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </motion.button>
            </form>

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
