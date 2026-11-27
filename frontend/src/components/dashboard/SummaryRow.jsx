import React from 'react';
import { Wallet, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import StatCard from './StatCard';

/**
 * SummaryRow - Financial Snapshot
 * - Section title 20px, subtitle 14px
 * - Balance is the HERO number (40-44px bold)
 * - Money In / Money Out are secondary (26px figures, muted labels)
 * - Calmer zero-states: neutral text color when 0, green/red only when active
 * - Period selector: 7D | 30D | 90D
 * - 24px card padding, 24px grid gap, 18px radius
 */
export default function SummaryRow({
  currentBalance = 0,
  period = '30d',
  onPeriodChange,
  moneyIn = 0,
  moneyOut = 0,
  inCount = 0,
  outCount = 0,
  accountNumber = 'INDUS100200300'
}) {
  const periods = [
    { key: '7d', label: '7D' },
    { key: '30d', label: '30D' },
    { key: '90d', label: '90D' }
  ];

  return (
    <div className="space-y-4">
      
      {/* Header with Section Title (20px) and Period Filter Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-bold text-slate-900 tracking-tight">
            Financial Snapshot
          </h2>
          <p className="text-[14px] text-slate-500 mt-0.5">
            Real-time cleared funds &amp; cash flows
          </p>
        </div>

        {/* Period Selector Filter Pills */}
        <div 
          className="inline-flex items-center p-1 bg-slate-200/70 rounded-xl text-[13px] font-bold"
          role="group"
          aria-label="Summary time period filter"
        >
          {periods.map((p) => {
            const isActive = period === p.key;
            return (
              <button
                key={p.key}
                onClick={() => onPeriodChange && onPeriodChange(p.key)}
                className={`
                  px-3.5 py-1.5 rounded-lg transition-all duration-150 cursor-pointer text-[13px]
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a]
                  ${isActive 
                    ? 'bg-white text-[#85142a] shadow-xs font-bold' 
                    : 'text-slate-600 hover:text-slate-900'
                  }
                `}
                aria-pressed={isActive}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 Metric Cards - 24px Gap */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Metric 1: Account Balance - HERO NUMBER OF THE PAGE (40-44px) */}
        <StatCard
          title="Account Balance"
          amount={currentBalance}
          icon={Wallet}
          iconBgColor="bg-rose-50"
          iconColor="text-[#85142a]"
          amountColor="text-[#500a18]"
          subtitle="● Available for Instant UPI & IMPS"
          footerLeft="Primary Savings"
          footerRight={accountNumber ? `XXXX${String(accountNumber).slice(-4)}` : 'XXXX0300'}
          animateCount={true}
          isHero={true}
        />

        {/* Metric 2: Money In - Secondary (smaller figure, muted label) */}
        <StatCard
          title={`Money In (${period.toUpperCase()})`}
          amount={moneyIn}
          icon={ArrowDownLeft}
          iconBgColor="bg-emerald-50"
          iconColor="text-emerald-700"
          amountColor={moneyIn > 0 ? 'text-emerald-600' : 'text-slate-700'}
          sign={moneyIn > 0 ? '+' : ''}
          subtitle={
            inCount > 0 
              ? `${inCount} credit transaction${inCount > 1 ? 's' : ''}` 
              : 'No money received yet in this period'
          }
          footerLeft="Total Inflows"
          footerRight={`${inCount} credits`}
          isHero={false}
        />

        {/* Metric 3: Money Out - Secondary (smaller figure, muted label) */}
        <StatCard
          title={`Money Out (${period.toUpperCase()})`}
          amount={moneyOut}
          icon={ArrowUpRight}
          iconBgColor="bg-rose-50"
          iconColor="text-[#85142a]"
          amountColor={moneyOut > 0 ? 'text-[#dc2626]' : 'text-slate-700'}
          sign={moneyOut > 0 ? '-' : ''}
          subtitle={
            outCount > 0 
              ? `${outCount} transfer${outCount > 1 ? 's' : ''} executed` 
              : 'No outflows recorded in this period'
          }
          footerLeft="Total Outflows"
          footerRight={`${outCount} debits`}
          isHero={false}
        />

      </div>

    </div>
  );
}
