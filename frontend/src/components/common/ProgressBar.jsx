import React from 'react';

/**
 * Accessible Progress Bar Component
 * @param {object} props
 * @param {number} props.value Current progress value
 * @param {number} props.max Maximum progress value (default 100)
 * @param {string} props.label Descriptive label for screen readers
 * @param {string} props.size 'sm' | 'md' | 'lg'
 * @param {string} props.colorStyle 'default' | 'gold' | 'emerald' | 'maroon'
 * @param {string} props.className Additional container styling
 */
export default function ProgressBar({
  value = 0,
  max = 100,
  label = 'Progress',
  size = 'md',
  colorStyle = 'default',
  className = ''
}) {
  const percentage = Math.min(100, Math.max(0, Math.round((value / (max || 1)) * 100)));
  const isHigh = percentage >= 80;
  const isCritical = percentage >= 95;

  const heightClass = {
    sm: 'h-1.5',
    md: 'h-2',
    lg: 'h-3'
  }[size] || 'h-2';

  let barColor = 'bg-gradient-to-r from-emerald-500 to-[#cfa052]';
  if (colorStyle === 'maroon') {
    barColor = 'bg-gradient-to-r from-[#85142a] to-[#a31934]';
  } else if (colorStyle === 'gold') {
    barColor = 'bg-gradient-to-r from-[#cfa052] to-[#b5863c]';
  } else {
    if (isCritical) {
      barColor = 'bg-rose-500';
    } else if (isHigh) {
      barColor = 'bg-amber-500';
    }
  }

  return (
    <div className={`w-full bg-slate-200/80 rounded-full overflow-hidden ${heightClass} ${className}`}>
      <div
        className={`${barColor} ${heightClass} rounded-full transition-all duration-500 ease-out`}
        style={{ width: `${percentage}%` }}
        role="progressbar"
        aria-label={label}
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
      />
    </div>
  );
}
