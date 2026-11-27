import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { formatINR } from '../../utils/formatters';

/**
 * DailyLimitBar - Dedicated Card for Daily Transfer Limit
 * Positioned in the balanced dual-deck layout alongside CardWidget and quick services.
 */
export default function DailyLimitBar({
  dailyUsed = 0,
  dailyLimit = 100000
}) {
  const limitPct = Math.min(100, Math.max(0, Math.round((dailyUsed / (dailyLimit || 1)) * 100)));
  const remaining = Math.max(0, dailyLimit - dailyUsed);
  const isHigh = limitPct >= 80;

  return (
    <div className="bg-white rounded-[20px] border border-slate-200/80 p-5 sm:p-6 shadow-banking-card space-y-3">
      
      {/* Header with Shield Icon and Status */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#85142a] flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="w-5 h-5 text-[#85142a]" strokeWidth={1.75} />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-slate-900 tracking-tight">
              Daily Transfer Limit
            </h3>
            <p className="text-[12px] text-slate-500">
              Resets at 00:00 IST
            </p>
          </div>
        </div>
        <span className="text-[12px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex-shrink-0">
          Active
        </span>
      </div>

      {/* Progress & Usage Numbers */}
      <div className="pt-1">
        <div className="flex items-baseline justify-between text-[13px] mb-1.5">
          <span className="tabular-nums font-bold text-slate-900">
            {formatINR(dailyUsed)} <span className="text-slate-400 font-normal">of</span> {formatINR(dailyLimit)}
          </span>
          <span className="text-[12px] text-slate-500 font-medium">used today</span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
          <div 
            className={`h-full rounded-full transition-all duration-500 ease-out ${
              isHigh ? 'bg-amber-500' : 'bg-gradient-to-r from-emerald-500 to-[#cfa052]'
            }`}
            style={{ width: `${limitPct}%` }}
            role="progressbar"
            aria-label="Daily transfer limit usage"
            aria-valuenow={limitPct}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
      </div>

      {/* Remaining Limit Info */}
      <div className="flex items-center justify-between text-[13px] pt-2 border-t border-slate-100">
        <span className="text-slate-500 font-medium">Remaining limit:</span>
        <span className="tabular-nums font-bold text-emerald-700 text-[14px]">
          {formatINR(remaining)}
        </span>
      </div>

    </div>
  );
}
