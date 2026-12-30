import type { SoftwareTool } from '../types/portfolio';
import { resolveMediaUrl } from '../lib/media';

interface SoftwareLogoProps {
  tool: Pick<SoftwareTool, 'id' | 'name' | 'shortCode' | 'accentColor' | 'iconUrl'>;
  className?: string;
}

export function SoftwareLogo({ tool, className = 'w-12 h-12' }: SoftwareLogoProps) {
  if (tool.iconUrl) {
    return (
      <img
        src={resolveMediaUrl(tool.iconUrl)}
        alt={tool.name}
        className={`${className} object-contain select-none`}
        loading="lazy"
      />
    );
  }

  const key = tool.name.toLowerCase();

  // DaVinci Resolve — iconic tri-lobed color wheel emblem
  if (key.includes('davinci') || key.includes('resolve')) {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="14"
          fill="#15151C"
          stroke="#F5F5F5"
          strokeOpacity="0.22"
          strokeWidth="1.5"
        />
        <g transform="translate(32 32)">
          <circle cx="0" cy="-10.5" r="9.6" fill="#FF4B42" />
          <circle cx="-9.3" cy="5.8" r="9.6" fill="#FFC533" />
          <circle cx="9.3" cy="5.8" r="9.6" fill="#3B93FF" />
          <circle cx="0" cy="0.5" r="4.6" fill="#15151C" />
        </g>
      </svg>
    );
  }

  // Fusion — interconnected node triad inspired by Fusion Studio
  if (key.includes('fusion')) {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="14"
          fill="#15151C"
          stroke="#F5F5F5"
          strokeOpacity="0.22"
          strokeWidth="1.5"
        />
        <path
          d="M21 20 L43 20 L32 45 Z"
          fill="none"
          stroke="#F5F5F5"
          strokeOpacity="0.52"
          strokeWidth="2.2"
        />
        <circle cx="21" cy="20" r="6.4" fill="#FF554A" />
        <circle cx="43" cy="20" r="6.4" fill="#F59E0B" />
        <circle cx="32" cy="45" r="6.4" fill="#4ADE80" />
        <circle cx="21" cy="20" r="2.1" fill="#15151C" />
        <circle cx="43" cy="20" r="2.1" fill="#15151C" />
        <circle cx="32" cy="45" r="2.1" fill="#15151C" />
      </svg>
    );
  }

  // Adobe Premiere Pro — Pr badge
  if (key.includes('premiere')) {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="12"
          fill="#0F0633"
          stroke="#A6A6FF"
          strokeOpacity="0.9"
          strokeWidth="2.2"
        />
        <text
          x="32"
          y="41.5"
          textAnchor="middle"
          fill="#B3B3FF"
          fontFamily="Space Grotesk, system-ui, sans-serif"
          fontWeight="700"
          fontSize="28"
          letterSpacing="-1"
        >
          Pr
        </text>
      </svg>
    );
  }

  // Adobe After Effects — Ae badge
  if (key.includes('after effects')) {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="12"
          fill="#0B052C"
          stroke="#B49BFF"
          strokeOpacity="0.9"
          strokeWidth="2.2"
        />
        <text
          x="32"
          y="41.5"
          textAnchor="middle"
          fill="#C5B3FF"
          fontFamily="Space Grotesk, system-ui, sans-serif"
          fontWeight="700"
          fontSize="27"
          letterSpacing="-1"
        >
          Ae
        </text>
      </svg>
    );
  }

  // CapCut — crossed dual-cut mark
  if (key.includes('capcut')) {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="14"
          fill="#15151C"
          stroke="#FFFFFF"
          strokeOpacity="0.34"
          strokeWidth="1.75"
        />
        <g stroke="#FFFFFF" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M16 20 L48 39 L40 44" />
          <path d="M16 44 L48 25 L40 20" />
          <path d="M16 20 L16 26" />
          <path d="M16 44 L16 38" />
        </g>
      </svg>
    );
  }

  // Generic badge for any custom software added via Admin Studio
  const accent = tool.accentColor || '#F1EFEA';
  const code = (tool.shortCode || tool.name.slice(0, 2)).slice(0, 3).toUpperCase();
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="12"
        fill="#111114"
        stroke={accent}
        strokeOpacity="0.55"
        strokeWidth="2"
      />
      <text
        x="32"
        y="40.5"
        textAnchor="middle"
        fill={accent}
        fontFamily="IBM Plex Mono, monospace"
        fontWeight="600"
        fontSize={code.length >= 3 ? '19' : '24'}
      >
        {code}
      </text>
    </svg>
  );
}
