import { lazy, Suspense, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Eye, EyeOff, Loader2, ShieldCheck, ArrowRight, TrendingUp } from 'lucide-react';
import { useMousePosition } from '@/hooks/useMousePosition';
import { Label } from '@/components/ui/label';
import { setPassword as apiSetPassword } from '@/services/websiteApi';

const ThreeBackground = lazy(() => import('@/components/ThreeBackground'));

interface FormErrors {
  password?: string;
  confirmPassword?: string;
}

function validate(pass: string, conf: string): FormErrors {
  const errs: FormErrors = {};
  if (!pass) {
    errs.password = 'Password is required';
  } else {
    const isCapitalFirst = /^[A-Z]/;
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/;

    if (!isCapitalFirst.test(pass)) {
      errs.password = 'First letter must be capital';
    } else if (pass.length < 8 || pass.length > 25) {
      errs.password = 'Password must be between 8 and 25 characters';
    } else if (!hasSpecialChar.test(pass)) {
      errs.password = 'Password must include a special character (e.g. @ or #)';
    }
  }

  if (!conf) {
    errs.confirmPassword = 'Confirm password is required';
  } else if (pass !== conf) {
    errs.confirmPassword = 'Passwords do not match';
  }
  return errs;
}

export default function SetPassword() {
  const mouseRef = useMousePosition();
  const token = new URLSearchParams(window.location.search).get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<{ password?: boolean; confirmPassword?: boolean }>({});
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'success'>('idle');
  const [serverError, setServerError] = useState<string | null>(null);
  const submitGuard = useRef(false);

  const isCapitalFirst = /^[A-Z]/;
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/;
  const hasNumber = /[0-9]/;
  const hasLowercase = /[a-z]/;

  // Calculate strength score (0 to 4)
  let strengthScore = 0;
  if (password) {
    if (isCapitalFirst.test(password)) strengthScore++;
    if (password.length >= 8 && password.length <= 25) strengthScore++;
    if (hasSpecialChar.test(password)) strengthScore++;
    if (hasNumber.test(password) || hasLowercase.test(password)) strengthScore++;
  }

  let strengthLabel = 'Very Weak';
  let strengthColorText = 'text-red-400';
  let strengthColorBar = 'bg-red-500';

  if (strengthScore === 2) {
    strengthLabel = 'Weak';
    strengthColorText = 'text-orange-400';
    strengthColorBar = 'bg-orange-500';
  } else if (strengthScore === 3) {
    strengthLabel = 'Fair';
    strengthColorText = 'text-yellow-400';
    strengthColorBar = 'bg-yellow-500';
  } else if (strengthScore === 4) {
    strengthLabel = 'Strong';
    strengthColorText = 'text-emerald-400';
    strengthColorBar = 'bg-emerald-500';
  }

  const handleChange = (field: 'password' | 'confirmPassword', val: string) => {
    if (field === 'password') {
      setPassword(val);
      if (touched.password || touched.confirmPassword) {
        setErrors(validate(val, confirmPassword));
      }
    } else {
      setConfirmPassword(val);
      if (touched.password || touched.confirmPassword) {
        setErrors(validate(password, val));
      }
    }
  };

  const handleBlur = (field: 'password' | 'confirmPassword') => {
    setTouched((t) => ({ ...t, [field]: true }));
    setErrors(validate(password, confirmPassword));
  };

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (submitGuard.current) return;

      const validationErrors = validate(password, confirmPassword);
      setErrors(validationErrors);
      setTouched({ password: true, confirmPassword: true });
      setServerError(null);

      if (Object.keys(validationErrors).length > 0) return;

      if (!token) {
        setServerError('Invite token is missing from the URL. Please copy the complete link from your invitation email.');
        return;
      }

      submitGuard.current = true;
      setStatus('loading');

      try {
        await apiSetPassword({ token, password });
        setStatus('success');
      } catch (err: any) {
        setStatus('error');
        setServerError(err.message || 'Failed to set password. Link may be expired or invalid.');
      } finally {
        submitGuard.current = false;
      }
    },
    [password, confirmPassword, token]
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
              <h1 className="text-2xl font-semibold text-white">
                {status === 'success' ? 'Account Setup Complete' : 'Activate Your Account'}
              </h1>
              <p className="mt-1.5 text-sm text-white/45">
                {status === 'success'
                  ? 'Your WebSage account has been activated successfully.'
                  : 'Please set a secure password to activate your WebSage account.'}
              </p>
            </div>

            <AnimatePresence mode="wait">
              {status === 'success' ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="space-y-6 text-center"
                >
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                    <ShieldCheck className="h-8 w-8" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">Welcome to WebSage</h2>
                    <p className="mt-2 text-sm text-zinc-400">You're all set. Sign in to begin monitoring your infrastructure.</p>
                  </div>
                  <motion.button
                    onClick={() => (window.location.href = '/login')}
                    whileTap={{ scale: 0.98 }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 py-2.5 text-sm font-semibold text-black shadow-[0_0_25px_rgba(45,212,191,0.35)] transition-all hover:shadow-[0_0_35px_rgba(45,212,191,0.5)]"
                  >
                    Proceed to Login <ArrowRight className="ml-2 h-4 w-4" />
                  </motion.button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {serverError && (
                    <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3.5 text-xs text-rose-400">
                      {serverError}
                    </div>
                  )}

                  {!token && (
                    <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3.5 text-xs text-amber-400">
                      Invite token is missing from the URL. Please copy the complete link from your invitation email.
                    </div>
                  )}

                  {/* Password */}
                  <div className="space-y-1.5">
                    <Label htmlFor="password" className="text-xs font-medium text-white/60">
                      New Password
                    </Label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
                      <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => handleChange('password', e.target.value)}
                        onBlur={() => handleBlur('password')}
                        disabled={status === 'loading' || !token}
                        className={`w-full rounded-xl border bg-white/5 py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-white/25 outline-none transition-all focus:bg-white/[0.07] focus:ring-2 ${touched.password && errors.password
                          ? 'border-red-500/50 focus:ring-red-500/30'
                          : 'border-white/10 focus:border-cyan-400/40 focus:ring-cyan-400/20'
                          }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/35 hover:text-white/70 transition-colors"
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

                    {/* Password Strength Meter & Guidelines */}
                    {password && (
                      <div className="mt-2.5 space-y-2 rounded-xl bg-white/[0.02] border border-white/5 p-3">
                        {/* Strength Meter Bar */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-white/45">Password strength</span>
                            <span className={`font-semibold ${strengthColorText}`}>
                              {strengthLabel}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                            <div
                              className={`h-full transition-all duration-300 ${strengthColorBar}`}
                              style={{ width: `${(strengthScore / 4) * 100}%` }}
                            />
                          </div>
                        </div>

                        {/* Guidelines Checklist */}
                        <div className="space-y-1 text-[11px]">
                          <div className="flex items-center gap-1.5">
                            <span className={isCapitalFirst.test(password) ? "text-emerald-400 font-bold" : "text-white/30 font-bold"}>
                              {isCapitalFirst.test(password) ? "✓" : "○"}
                            </span>
                            <span className={isCapitalFirst.test(password) ? "text-white/70" : "text-white/45"}>
                              First letter must be capital
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className={(password.length >= 8 && password.length <= 25) ? "text-emerald-400 font-bold" : "text-white/30 font-bold"}>
                              {(password.length >= 8 && password.length <= 25) ? "✓" : "○"}
                            </span>
                            <span className={(password.length >= 8 && password.length <= 25) ? "text-white/70" : "text-white/45"}>
                              8-25 characters in length
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className={hasSpecialChar.test(password) ? "text-emerald-400 font-bold" : "text-white/30 font-bold"}>
                              {hasSpecialChar.test(password) ? "✓" : "○"}
                            </span>
                            <span className={hasSpecialChar.test(password) ? "text-white/70" : "text-white/45"}>
                              Includes a special character (e.g. @, #)
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-1.5">
                    <Label htmlFor="confirmPassword" className="text-xs font-medium text-white/60">
                      Confirm Password
                    </Label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
                      <input
                        id="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={confirmPassword}
                        onChange={(e) => handleChange('confirmPassword', e.target.value)}
                        onBlur={() => handleBlur('confirmPassword')}
                        disabled={status === 'loading' || !token}
                        className={`w-full rounded-xl border bg-white/5 py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-white/25 outline-none transition-all focus:bg-white/[0.07] focus:ring-2 ${touched.confirmPassword && errors.confirmPassword
                          ? 'border-red-500/50 focus:ring-red-500/30'
                          : 'border-white/10 focus:border-cyan-400/40 focus:ring-cyan-400/20'
                          }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/35 hover:text-white/70 transition-colors"
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <AnimatePresence>
                      {touched.confirmPassword && errors.confirmPassword && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="text-xs text-red-400"
                        >
                          {errors.confirmPassword}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Submit Button */}
                  <motion.button
                    type="submit"
                    disabled={status === 'loading' || !token}
                    whileTap={{ scale: 0.98 }}
                    className="group relative mt-2 flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 py-2.5 text-sm font-semibold text-black shadow-[0_0_25px_rgba(45,212,191,0.35)] transition-all hover:shadow-[0_0_35px_rgba(45,212,191,0.5)] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {status === 'loading' ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Setting Password…
                      </>
                    ) : (
                      'Set Password & Activate'
                    )}
                  </motion.button>
                </form>
              )}
            </AnimatePresence>

            <div className="mt-7 flex items-center justify-center gap-1.5 text-[11px] text-white/30">
              <ShieldCheck className="h-3.5 w-3.5" />
              Access restricted to authorized employees only
            </div>
          </div>
        </motion.div>

        {/* Footer info below card */}
        <div className="mt-8 text-center text-xs text-white/20">
          &copy; {new Date().getFullYear()} Growth Natives &mdash; Internal Systems
        </div>
      </div>
    </div>
  );
}
