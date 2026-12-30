import React, { useRef, useState } from 'react';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  children: React.ReactNode;
}

export function MagneticButton({
  variant = 'secondary',
  children,
  className = '',
  onMouseMove,
  onMouseLeave,
  ...props
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (
      typeof window !== 'undefined' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      window.matchMedia('(pointer: fine)').matches &&
      ref.current
    ) {
      const rect = ref.current.getBoundingClientRect();
      const relX = (e.clientX - rect.left - rect.width / 2) * 0.16;
      const relY = (e.clientY - rect.top - rect.height / 2) * 0.22;
      setOffset({ x: relX, y: relY });
    }
    onMouseMove?.(e);
  };

  const handleLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    setOffset({ x: 0, y: 0 });
    onMouseLeave?.(e);
  };

  const base =
    'group relative inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-[14px] font-body font-semibold tracking-[0.01em] overflow-hidden transition-transform duration-200 ease-out whitespace-nowrap cursor-pointer';

  const variants = {
    primary:
      'bg-[#F5F5F5] text-[#040404] border border-[#F5F5F5] hover:bg-transparent hover:text-[#F5F5F5]',
    secondary:
      'bg-[#040404]/55 text-[#F5F5F5] border border-white/40 hover:border-[#F5F5F5]',
    ghost:
      'bg-transparent text-[#C5C5C5] border border-white/22 hover:border-white/65 hover:text-[#F5F5F5]',
  };

  return (
    <button
      ref={ref}
      type={props.type ?? 'button'}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
      className={`${base} ${variants[variant]} ${className}`}
      {...props}
    >
      {/* Subtle animated bottom sweep hairline */}
      <span
        aria-hidden="true"
        className={`absolute bottom-0 left-0 h-[1.5px] w-full origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out ${
          variant === 'primary' ? 'bg-[#E03131]' : 'bg-[#F1EFEA]'
        }`}
      />
      <span className="relative z-10 inline-flex items-center gap-2.5">{children}</span>
    </button>
  );
}
