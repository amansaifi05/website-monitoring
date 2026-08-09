import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router';

export default function NotFound() {
  const navigate = useNavigate();
  const [count, setCount] = useState(0);

  // Animated Count-up growth counter (0 -> 404)
  useEffect(() => {
    let startTime: number | null = null;
    const duration = 1400;
    const target = 404;

    const animateCount = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const current = Math.floor(easeOut * target);
      setCount(current);

      if (progress < 1) {
        requestAnimationFrame(animateCount);
      } else {
        setCount(target);
      }
    };

    const animFrame = requestAnimationFrame(animateCount);
    return () => cancelAnimationFrame(animFrame);
  }, []);

  return (
    <div className="h-screen max-h-screen w-screen overflow-hidden bg-white dark:bg-[#050608] text-black dark:text-white font-sans flex flex-col justify-start items-start p-8 sm:p-16 md:p-24 select-none relative transition-colors duration-300">
      {/* Background Animated Gradient Blobs */}
      <div className="absolute top-[10%] left-[20%] -z-20 h-[300px] sm:h-[450px] w-[300px] sm:w-[450px] rounded-full bg-cyan-500/20 dark:bg-cyan-500/10 blur-[80px] sm:blur-[120px] animate-pulse" />
      <div className="absolute bottom-[10%] right-[20%] -z-20 h-[300px] sm:h-[450px] w-[300px] sm:w-[450px] rounded-full bg-purple-500/20 dark:bg-purple-500/10 blur-[80px] sm:blur-[120px]" />

      {/* Full-Screen Frosted Glass Overlay */}
      <div className="absolute inset-0 -z-10 backdrop-blur-[40px] bg-white/45 dark:bg-[#050608]/45 border border-white/20 dark:border-white/5" />

      {/* Noise overlay for texture */}
      <div className="noise-overlay" />

      {/* Content Container - Left-aligned matching the reference layout */}
      <div className="relative z-10 flex flex-col items-start w-full h-full justify-center">
        {/* Top Section: 404 & PAGE NOT FOUND */}
        <div className="flex flex-col items-start">
          {/* Animated Growth 404 Counter */}
          <motion.h1
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-[5.5rem] xs:text-[6.5rem] sm:text-[9.5rem] md:text-[11.5rem] lg:text-[13rem] font-black leading-none tracking-tighter text-black dark:text-white drop-shadow-[0_8px_16px_rgba(0,0,0,0.15)] dark:drop-shadow-[0_8px_20px_rgba(255,255,255,0.08)]"
            style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
          >
            {String(count).padStart(3, '0')}
          </motion.h1>

          {/* Spacer between 404 and PAGE NOT FOUND */}
          <div className="h-4 sm:h-6 md:h-8" />

          {/* Stacked PAGE NOT FOUND Label */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex flex-col font-black uppercase text-2xl sm:text-[2rem] md:text-[2.5rem] lg:text-[3rem] leading-[0.86] tracking-tight text-black dark:text-white"
          >
            <span>PAGE</span>
            <span>NOT</span>
            <span>FOUND</span>
          </motion.div>
        </div>

        {/* Spacing / Gap between top section and bottom section */}
        <div className="h-10 sm:h-14 md:h-20 lg:h-24" />

        {/* Bottom Section: Massive Stacked RETURN TO DASHBOARD Link */}
        <div className="w-full">
          <motion.button
            onClick={() => navigate('/dashboard')}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            whileHover={{ x: 6 }}
            whileTap={{ scale: 0.99 }}
            className="flex flex-col text-left font-black uppercase text-[2.2rem] xs:text-[2.8rem] sm:text-[4.5rem] md:text-[6.5rem] lg:text-[7.5rem] leading-[0.82] tracking-tighter text-black dark:text-white hover:text-neutral-700 dark:hover:text-neutral-300 transition-colors duration-200 cursor-pointer group drop-shadow-[0_10px_20px_rgba(0,0,0,0.12)] dark:drop-shadow-[0_10px_25px_rgba(255,255,255,0.08)]"
          >
            <span className="group-hover:translate-x-2 transition-transform duration-200">
              RETURN
            </span>
            <span className="group-hover:translate-x-2 transition-transform duration-200 delay-75">
              TO
            </span>
            <span className="group-hover:translate-x-2 transition-transform duration-200 delay-150">
              DASHBOARD
            </span>
          </motion.button>
        </div>
      </div>
    </div>
  );
}
