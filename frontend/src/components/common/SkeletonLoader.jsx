import React from 'react';

/**
 * Accessible Skeleton Loaders for Banking UI
 */
export function SkeletonBox({ className = '', rounded = 'rounded-xl' }) {
  return (
    <div 
      className={`bg-slate-200/80 animate-pulse ${rounded} ${className}`}
      aria-hidden="true"
    />
  );
}

export function SkeletonSummaryRow() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full" aria-label="Loading summary figures...">
      {[1, 2, 3].map((i) => (
        <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <SkeletonBox className="h-4 w-28" />
            <SkeletonBox className="h-8 w-8 rounded-lg" />
          </div>
          <SkeletonBox className="h-8 w-44" />
          <SkeletonBox className="h-3 w-32" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTransactionList({ count = 5 }) {
  return (
    <div className="divide-y divide-slate-100 w-full" aria-label="Loading transactions...">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="py-4 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5 min-w-0 flex-1">
            <SkeletonBox className="w-10 h-10 rounded-xl flex-shrink-0" />
            <div className="space-y-1.5 flex-1 min-w-0">
              <SkeletonBox className="h-4 w-36" />
              <SkeletonBox className="h-3 w-24" />
            </div>
          </div>
          <div className="space-y-1 text-right flex-shrink-0">
            <SkeletonBox className="h-4 w-24 ml-auto" />
            <SkeletonBox className="h-3 w-16 ml-auto" />
          </div>
        </div>
      ))}
    </div>
  );
}
