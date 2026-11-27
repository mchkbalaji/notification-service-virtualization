import React from 'react';
import { 
  Receipt, 
  Smartphone, 
  PiggyBank, 
  FileSpreadsheet, 
  BookOpen, 
  HelpCircle
} from 'lucide-react';

/**
 * QuickServices - Compact & Balanced Banking Actions
 * - Fits seamlessly into the right column of the executive dashboard or as a standalone card
 * - Clean 3x2 responsive grid (2 cols on mobile, 3 cols on tablet/desktop)
 * - Proportional 40px icon containers with 20px icons and 13px crisp labels
 * - Standardized 20px border radius, banking shadow, and consistent padding
 */
export default function QuickServices({
  onPayBills,
  onRecharge,
  onFixedDeposit,
  onStatements,
  onChequeBook,
  onHelp
}) {
  const services = [
    { id: 'bills', title: 'Pay Bills', icon: Receipt, action: onPayBills },
    { id: 'recharge', title: 'Recharge', icon: Smartphone, action: onRecharge },
    { id: 'fd', title: 'Fixed Deposit', icon: PiggyBank, action: onFixedDeposit },
    { id: 'statements', title: 'Statements', icon: FileSpreadsheet, action: onStatements },
    { id: 'cheque', title: 'Cheque Book', icon: BookOpen, action: onChequeBook },
    { id: 'help', title: '24x7 Help', icon: HelpCircle, action: onHelp }
  ];

  return (
    <div className="bg-white rounded-[20px] border border-slate-200/80 shadow-banking-card p-5 sm:p-6 space-y-3.5 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[15px] sm:text-[16px] font-semibold text-slate-900 tracking-tight">
            Everyday Banking Services
          </h2>
          <p className="text-[12px] text-slate-500 mt-0.5">
            Instant digital operations and service requests
          </p>
        </div>
      </div>

      {/* Grid: 2 cols on mobile, 3 cols on tablet/desktop */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {services.map((s) => {
          const Icon = s.icon;
          return (
            <button
              key={s.id}
              onClick={s.action}
              className="min-h-[96px] p-2.5 sm:p-3 flex flex-col items-center justify-center text-center rounded-xl bg-slate-50/70 hover:bg-rose-50/50 border border-slate-200/80 hover:border-[#85142a]/30 transition-all duration-200 card-hover cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a] focus-visible:ring-offset-1 hover:-translate-y-0.5 hover:shadow-xs"
              aria-label={`Open ${s.title}`}
            >
              {/* Soft Maroon-Tinted Circle with Centered Icon */}
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#85142a] flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform flex-shrink-0">
                <Icon className="w-5 h-5 text-[#85142a]" strokeWidth={1.75} />
              </div>

              {/* 13px Label */}
              <span className="text-[13px] font-semibold text-slate-800 group-hover:text-[#500a18] transition-colors leading-snug text-center px-1">
                {s.title}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
