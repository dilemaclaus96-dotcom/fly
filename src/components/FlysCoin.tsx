import React, { useId } from 'react';

interface FlysCoinProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<FlysCoinProps['size']>, string> = {
  xs: 'h-4 w-4',
  sm: 'h-[18px] w-[18px]',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
};

/**
 * Custom beveled metallic hexagonal aerospace credit emblem (replaces crude letter-F circle).
 */
export const FlysCoin: React.FC<FlysCoinProps> = ({ size = 'sm', className = '' }) => {
  const uid = useId();
  const rimGrad = `${uid}-rim`;
  const coreGrad = `${uid}-core`;
  const wingGrad = `${uid}-wing`;

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center drop-shadow-[0_0_6px_rgba(245,194,73,0.45)] ${SIZE_CLASSES[size]} ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-full w-full" fill="none">
        <defs>
          <linearGradient id={rimGrad} x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fff3b0" />
            <stop offset="42%" stopColor="#f5b832" />
            <stop offset="100%" stopColor="#9a5607" />
          </linearGradient>
          <linearGradient id={coreGrad} x1="5" y1="4" x2="19" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#462806" />
            <stop offset="100%" stopColor="#1e1103" />
          </linearGradient>
          <linearGradient id={wingGrad} x1="7" y1="6" x2="17" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fff9d6" />
            <stop offset="55%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>
        {/* Outer beveled hexagonal metallic coin rim */}
        <polygon
          points="12,1.4 21.1,6.7 21.1,17.3 12,22.6 2.9,17.3 2.9,6.7"
          fill={`url(#${rimGrad})`}
        />
        {/* Recessed dark metallic inner chamber */}
        <polygon
          points="12,3.7 19.1,7.8 19.1,16.2 12,20.3 4.9,16.2 4.9,7.8"
          fill={`url(#${coreGrad})`}
          stroke="#fde68a"
          strokeOpacity="0.45"
          strokeWidth="0.6"
        />
        {/* Aerospace winged-diamond credit insignia */}
        <path
          d="M12 5.9L16.8 12.1L12 10.6L7.2 12.1L12 5.9Z"
          fill={`url(#${wingGrad})`}
        />
        <path
          d="M12 12.4L15.1 13.4L12 18.1L8.9 13.4L12 12.4Z"
          fill={`url(#${wingGrad})`}
          fillOpacity="0.9"
        />
      </svg>
    </span>
  );
};
