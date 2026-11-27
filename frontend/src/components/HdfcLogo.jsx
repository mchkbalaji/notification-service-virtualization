import React from 'react';

/**
 * Official HDFC Bank Logo Component
 * Rendered with vector SVG for crisp display on high-DPI screens.
 */
export default function HdfcLogo({ 
  className = '', 
  size = 'md', // 'sm' | 'md' | 'lg' | 'xl'
  showTagline = true,
  variant = 'default', // 'default' | 'white' | 'iconOnly'
  onClick
}) {
  const iconSizeClasses = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-11 h-11',
    xl: 'w-14 h-14'
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
    xl: 'text-3xl'
  };

  const taglineSizes = {
    sm: 'text-[8px]',
    md: 'text-[9.5px]',
    lg: 'text-[11px]',
    xl: 'text-xs'
  };

  const isWhite = variant === 'white';

  return (
    <div 
      className={`inline-flex items-center space-x-2.5 select-none ${onClick ? 'cursor-pointer' : ''} ${className}`}
      onClick={onClick}
    >
      {/* Iconic Geometric HDFC Emblem */}
      <div className={`relative flex-shrink-0 ${iconSizeClasses[size] || 'w-9 h-9'} rounded-md bg-[#004c8f] shadow-sm flex items-center justify-center overflow-hidden border ${isWhite ? 'border-white/30' : 'border-[#003870]'}`}>
        {/* Outer White Frame */}
        <div className="w-[74%] h-[74%] bg-white rounded-[2px] flex items-center justify-center relative">
          {/* Blue Inner Box */}
          <div className="w-[80%] h-[80%] bg-[#004c8f] flex items-center justify-center">
            {/* Red Core */}
            <div className="w-[56%] h-[56%] bg-[#ed232a]" />
          </div>
          {/* Cross Dividing Bars */}
          <div className="absolute inset-x-0 h-[16%] top-1/2 -translate-y-1/2 bg-white pointer-events-none" />
          <div className="absolute inset-y-0 w-[16%] left-1/2 -translate-x-1/2 bg-white pointer-events-none" />
        </div>
      </div>

      {variant !== 'iconOnly' && (
        <div className="flex flex-col justify-center leading-none">
          <div className="flex items-baseline space-x-1">
            <span className={`font-black tracking-tight ${textSizes[size] || 'text-xl'} ${isWhite ? 'text-white' : 'text-[#004c8f]'}`}>
              HDFC BANK
            </span>
          </div>
          {showTagline && (
            <span className={`font-semibold tracking-wider uppercase mt-0.5 ${taglineSizes[size] || 'text-[9.5px]'} ${isWhite ? 'text-red-200' : 'text-[#ed232a]'}`}>
              We understand your world
            </span>
          )}
        </div>
      )}
    </div>
  );
}
