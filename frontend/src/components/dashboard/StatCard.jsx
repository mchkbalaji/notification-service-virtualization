import React, { useState, useEffect } from 'react';
import { formatCurrencyParts } from '../../utils/formatters';

/**
 * Premium StatCard Component
 * - Card padding 24px (p-6), radius 18px, soft banking shadow
 * - Hero figure (40-44px) for Balance; secondary figures (26px) for In/Out
 * - Minimum 12px for any label or caption, never smaller
 * - Tabular sans-serif digits with muted currency symbol
 */
export default function StatCard({
  title,
  amount = 0,
  icon: Icon,
  iconBgColor = 'bg-rose-50',
  iconColor = 'text-[#85142a]',
  amountColor = 'text-slate-900',
  sign = '',
  subtitle,
  footerLeft,
  footerRight,
  animateCount = false,
  isHero = false,
  className = ''
}) {
  const [displayAmount, setDisplayAmount] = useState(() => (animateCount ? 0 : amount));

  useEffect(() => {
    if (!animateCount) {
      setDisplayAmount(amount);
      return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setDisplayAmount(amount);
      return;
    }

    const target = Number(amount) || 0;
    const duration = 700;
    const steps = 25;
    const stepTime = duration / steps;
    const increment = target / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if ((increment >= 0 && current >= target) || (increment < 0 && current <= target)) {
        setDisplayAmount(target);
        clearInterval(timer);
      } else {
        setDisplayAmount(current);
      }
    }, stepTime);

    return () => clearInterval(timer);
  }, [amount, animateCount]);

  const parts = formatCurrencyParts(displayAmount);

  return (
    <div className={`bg-white p-6 rounded-[20px] border border-slate-200/80 shadow-banking-card flex flex-col justify-between card-hover ${className}`}>
      
      {/* Top Header: Card title (16px semibold) & Icon */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-[15px] sm:text-[16px] font-semibold text-slate-700">
          {title}
        </span>
        {Icon && (
          <div className={`w-9 h-9 rounded-xl ${iconBgColor} ${iconColor} flex items-center justify-center flex-shrink-0`}>
            <Icon className="w-4 h-4" strokeWidth={1.75} />
          </div>
        )}
      </div>

      {/* Main Metric Figure */}
      <div className="my-2">
        <div className="flex items-baseline space-x-1.5 flex-wrap">
          {sign && (
            <span className={`font-bold ${isHero ? 'text-[32px]' : 'text-[22px]'} ${amountColor}`}>
              {sign}
            </span>
          )}
          {/* Muted Currency Symbol */}
          <span className={`text-slate-400 font-normal select-none ${isHero ? 'text-[28px]' : 'text-[20px]'}`}>
            {parts.symbol}
          </span>
          {/* Amount: 40-44px bold for Hero Balance; 26px bold for secondary In/Out */}
          <span className={`tabular-nums font-bold tracking-tight ${amountColor} ${
            isHero ? 'text-[36px] sm:text-[42px] font-extrabold text-[#500a18]' : 'text-[24px] sm:text-[26px]'
          }`}>
            {parts.integer}
            <span className={`${isHero ? 'text-[24px]' : 'text-[18px]'} opacity-80 font-semibold`}>
              {parts.decimal}
            </span>
          </span>
        </div>

        {subtitle && (
          <p className="text-[13px] font-medium text-slate-500 mt-2">
            {subtitle}
          </p>
        )}
      </div>

      {/* Footer Info: minimum 12-13px */}
      {(footerLeft || footerRight) && (
        <div className="pt-3.5 mt-2 border-t border-slate-100 flex items-center justify-between text-[13px] text-slate-500">
          <span>{footerLeft}</span>
          <span className="font-semibold text-slate-700 tabular-nums">{footerRight}</span>
        </div>
      )}

    </div>
  );
}
