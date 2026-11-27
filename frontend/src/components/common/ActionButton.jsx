import React from 'react';
import { Loader2 } from 'lucide-react';

/**
 * Accessible Action Button for IndusInd Bank
 * Supports primary maroon, gold, outline, and ghost variants with WCAG AA compliance.
 */
export default function ActionButton({
  children,
  onClick,
  type = 'button',
  variant = 'primary', // 'primary' | 'gold' | 'secondary' | 'ghost' | 'danger'
  size = 'md', // 'sm' | 'md' | 'lg'
  disabled = false,
  loading = false,
  icon: Icon = null,
  iconPosition = 'left',
  fullWidth = false,
  className = '',
  ariaLabel,
  ...props
}) {
  const baseStyles = 'inline-flex items-center justify-center font-bold tracking-tight rounded-xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed select-none active:scale-[0.98] cursor-pointer';

  const sizeStyles = {
    sm: 'text-xs px-3 py-1.5 gap-1.5',
    md: 'text-sm px-4 py-2.5 gap-2',
    lg: 'text-base px-6 py-3.5 gap-2.5 font-extrabold rounded-2xl shadow-md'
  };

  const variantStyles = {
    primary: 'bg-gradient-to-r from-[#85142a] to-[#670f21] hover:from-[#670f21] hover:to-[#500a18] text-white shadow-sm shadow-[#85142a]/25 focus-visible:ring-[#85142a] border border-[#a31934]/40',
    gold: 'bg-gradient-to-r from-[#cfa052] to-[#b5863c] hover:from-[#e5c158] hover:to-[#cfa052] text-[#500a18] font-black shadow-md shadow-amber-500/20 focus-visible:ring-[#cfa052] border border-amber-300/40',
    secondary: 'bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 hover:border-slate-400 focus-visible:ring-slate-500 shadow-xs',
    maroonOutline: 'bg-transparent hover:bg-[#85142a]/5 text-[#85142a] border border-[#85142a]/40 hover:border-[#85142a] focus-visible:ring-[#85142a]',
    ghost: 'bg-transparent hover:bg-slate-100 text-slate-700 focus-visible:ring-slate-400',
    danger: 'bg-red-600 hover:bg-red-700 text-white shadow-sm focus-visible:ring-red-600'
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading}
      aria-label={ariaLabel}
      className={`
        ${baseStyles}
        ${sizeStyles[size] || sizeStyles.md}
        ${variantStyles[variant] || variantStyles.primary}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin text-current" />
          <span>Please wait...</span>
        </>
      ) : (
        <>
          {Icon && iconPosition === 'left' && <Icon className="w-4 h-4 flex-shrink-0" />}
          <span>{children}</span>
          {Icon && iconPosition === 'right' && <Icon className="w-4 h-4 flex-shrink-0" />}
        </>
      )}
    </button>
  );
}
