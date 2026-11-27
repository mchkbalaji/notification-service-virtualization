import React from 'react';

/**
 * Reusable Friendly Empty State Component
 * Avoids dead ends by providing clear context and an actionable recovery button.
 */
export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className = ''
}) {
  return (
    <div className={`p-8 sm:p-12 text-center flex flex-col items-center justify-center space-y-3.5 ${className}`}>
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-1">
          <Icon className="w-6 h-6 stroke-[1.5]" />
        </div>
      )}
      
      <div className="space-y-1 max-w-sm">
        <h3 className="font-bold text-sm text-slate-800">{title}</h3>
        {description && (
          <p className="text-xs text-slate-500 leading-relaxed">{description}</p>
        )}
      </div>

      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-2 inline-flex items-center space-x-1.5 px-4 py-2 bg-[#85142a] hover:bg-[#670f21] text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a]"
        >
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}
