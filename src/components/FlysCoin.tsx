import React from 'react';

interface FlysCoinProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<FlysCoinProps['size']>, string> = {
  xs: 'h-3.5 w-3.5 text-[9px]',
  sm: 'h-4 w-4 text-[10px]',
  md: 'h-5 w-5 text-xs',
  lg: 'h-6 w-6 text-sm',
};

export const FlysCoin: React.FC<FlysCoinProps> = ({ size = 'sm', className = '' }) => {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-[#fef08a]/90 bg-gradient-to-br from-[#fef08a] via-[#f59e0b] to-[#b45309] font-racing font-black leading-none text-[#2b1603] shadow-[0_0_10px_rgba(245,194,73,0.55),inset_0_1px_1px_rgba(255,255,255,0.65)] ${SIZE_CLASSES[size]} ${className}`}
    >
      F
    </span>
  );
};
