import React from 'react';
import logoImg from '../assets/IndusIndBankLogo.png';

/**
 * Official IndusInd Bank Logo Component
 * Displays the authentic IndusInd Bank Logo (featuring the red Zebu Bull emblem & wordmark)
 * with the signature tagline: "We Make You Feel Richer"
 */
export default function IndusIndLogo({ 
  className = '', 
  size = 'md', // 'sm' | 'md' | 'lg' | 'xl'
  showTagline = true,
  variant = 'default', // 'default' | 'white'
  onClick
}) {
  const sizeClasses = {
    sm: 'h-8 sm:h-9',
    md: 'h-11 sm:h-12',
    lg: 'h-14 sm:h-16',
    xl: 'h-18 sm:h-20'
  };

  const taglineSizes = {
    sm: 'text-[8.5px]',
    md: 'text-[10px]',
    lg: 'text-[11.5px]',
    xl: 'text-xs'
  };

  const isWhite = variant === 'white';

  return (
    <div 
      className={`inline-flex flex-col justify-center select-none ${onClick ? 'cursor-pointer' : ''} ${className}`}
      onClick={onClick}
    >
      <div className="flex items-center space-x-2">
        <img 
          src={logoImg || '/IndusIndBankLogo.png'} 
          alt="IndusInd Bank Official Logo" 
          className={`${sizeClasses[size] || 'h-12'} w-auto object-contain select-none filter drop-shadow-xs`}
          onError={(e) => {
            e.currentTarget.src = '/IndusIndBankLogo.png';
          }}
        />
      </div>

      {showTagline && (
        <span className={`font-semibold tracking-wide uppercase mt-0.5 select-none ${
          isWhite ? 'text-[#cfa052]' : 'text-[#85142a]'
        } ${taglineSizes[size] || 'text-[10px]'}`}>
          We Make You Feel Richer
        </span>
      )}
    </div>
  );
}
