import { type FormEvent, type ReactNode, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { Activity, AlertCircle, CheckCircle2, Clock, Globe, Loader2, Search, Server } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { checkWebsite, validateWebsiteUrl, type WebsiteCheckResponse } from '@/services/websiteApi';

function formatCheckedAt(value: string) {
  const checkedAt = new Date(value);

  if (Number.isNaN(checkedAt.getTime())) {
    return value;
  }

  return checkedAt.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function displayHost(value: string) {
  try {
    return new URL(value).hostname;
  } catch {
    return value;
  }
}

export default function CTASection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });
  const [url, setUrl] = useState('https://google.com');
  const [error, setError] = useState('');
  const [result, setResult] = useState<WebsiteCheckResponse | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationError = validateWebsiteUrl(url);
    if (validationError) {
      setError(validationError);
      setResult(null);
      return;
    }

    setIsChecking(true);
    setError('');

    try {
      const response = await checkWebsite(url.trim());
      setResult(response);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Unable to check this website.');
    } finally {
      setIsChecking(false);
    }
  }

  return (
    <section id="cta" className="py-24 md:py-32 relative" ref={ref}>
      <div className="container max-w-5xl mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="relative liquid-glass rounded-2xl p-6 sm:p-8 lg:p-10 overflow-hidden"
        >
          <div className="relative z-10 grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="space-y-6"
            >
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-green-500/10 px-3 py-1 text-xs font-mono text-green-500">
                  <Activity className="h-3 w-3" />
                  Live website check
                </div>

                <h2 className="mt-5 font-display text-3xl sm:text-4xl font-medium leading-tight text-foreground">
                  Check any public website in seconds.
                </h2>

                <p className="mt-4 text-sm sm:text-base text-muted-foreground leading-relaxed">
                  Website Monitoring validates the URL, calls the Go API, measures response time, captures the HTTP status code, and returns a clean UP or DOWN result.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                <label htmlFor="website-url" className="text-sm font-medium text-foreground">
                  Website URL
                </label>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="website-url"
                      value={url}
                      onChange={(event) => setUrl(event.target.value)}
                      placeholder="https://example.com"
                      className="h-12 rounded-lg pl-10 text-sm"
                      disabled={isChecking}
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={isChecking}
                    className="h-12 rounded-lg bg-foreground px-6 text-sm font-medium text-background hover:bg-foreground/90"
                  >
                    {isChecking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                    {isChecking ? 'Checking' : 'Check Website'}
                  </Button>
                </div>
                {error ? (
                  <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-500">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                ) : null}
              </form>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.35 }}
              className="rounded-xl border border-white/30 bg-black/[0.03] p-4 dark:border-white/10 dark:bg-white/[0.04] sm:p-5"
            >
              {result ? (
                <motion.div
                  key={`${result.website}-${result.checkedAt}`}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs uppercase text-muted-foreground">Website</p>
                      <h3 className="mt-1 break-all font-mono text-lg font-medium text-foreground">
                        {displayHost(result.website)}
                      </h3>
                    </div>
                    <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-mono ${result.status === 'UP' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                      {result.status === 'UP' ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
                      {result.status}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Metric icon={<Server className="h-4 w-4" />} label="HTTP Code" value={String(result.statusCode)} />
                    <Metric icon={<Activity className="h-4 w-4" />} label="Response" value={result.responseTime} />
                    <Metric icon={<Clock className="h-4 w-4" />} label="Checked" value={formatCheckedAt(result.checkedAt)} />
                  </div>

                  {result.error ? (
                    <div className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-500">
                      {result.error}
                    </div>
                  ) : null}
                </motion.div>
              ) : (
                <div className="flex min-h-[210px] flex-col items-center justify-center text-center">
                  <div className="mb-4 rounded-full bg-green-500/10 p-3 text-green-500">
                    <Search className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-medium text-foreground">No check result yet</p>
                  <p className="mt-2 max-w-xs text-sm text-muted-foreground">
                    Submit a public HTTP or HTTPS URL to see status, code, response time, and checked time.
                  </p>
                </div>
              )}
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg bg-background/45 p-3 dark:bg-white/[0.04]">
      <div className="mb-2 flex items-center gap-2 text-muted-foreground">
        {icon}
        <span className="text-xs uppercase">{label}</span>
      </div>
      <p className="min-h-6 break-words font-mono text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}
