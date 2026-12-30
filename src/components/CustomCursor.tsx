import { useEffect, useState } from 'react';
import { motion, useReducedMotion, useSpring } from 'framer-motion';

export function CustomCursor() {
  const prefersReduced = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [hidden, setHidden] = useState(true);

  const springConfig = { damping: 28, stiffness: 360, mass: 0.4 };
  const x = useSpring(-100, springConfig);
  const y = useSpring(-100, springConfig);

  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (!finePointer) return;
    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      setHidden(false);
      x.set(e.clientX);
      y.set(e.clientY);

      const target = e.target as HTMLElement | null;
      const isInteractive = Boolean(
        target?.closest('a, button, [role="button"], video, input, select, textarea')
      );
      setHovered(isInteractive);
    };

    const onLeave = () => setHidden(true);

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [prefersReduced, x, y]);

  if (!enabled || prefersReduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-0 left-0 z-[80] pointer-events-none rounded-full border border-[#D4BA8A]/60 mix-blend-difference"
      style={{
        x,
        y,
        translateX: '-50%',
        translateY: '-50%',
      }}
      animate={{
        width: hovered ? 42 : 20,
        height: hovered ? 42 : 20,
        opacity: hidden ? 0 : hovered ? 0.9 : 0.45,
        backgroundColor: hovered ? 'rgba(212, 186, 138, 0.14)' : 'rgba(212, 186, 138, 0)',
      }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
    />
  );
}
