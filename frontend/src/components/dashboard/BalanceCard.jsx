import React, { useState } from 'react';
import { Eye, EyeOff, ShieldCheck, Sparkles, CreditCard, Lock } from 'lucide-react';
import { formatINR } from '../../utils/formatters';
import IndusIndLogo from '../IndusIndLogo';

/**
 * Balance Card & Pioneer Signature Metal Card
 * Clearly explains the difference between Primary Savings Account Balance and Pioneer Credit Card Limit.
 */
export default function BalanceCard({
  accountBalance = 0,
  cardholderName = 'Aarav Sharma',
  creditLimit = 300000,
  availableCredit = 245000
}) {
  const [showCardDetails, setShowCardDetails] = useState(false);

  return (
    <div className="bg-gradient-to-br from-[#1a050a] via-[#3a0b16] to-[#120306] p-6 rounded-3xl shadow-xl text-white flex flex-col justify-between min-h-[290px] relative border border-[#cfa052]/40 overflow-hidden">
      
      {/* Brushed ambient glows */}
      <div className="absolute right-0 top-0 w-48 h-48 bg-[#cfa052]/15 rounded-full blur-2xl pointer-events-none"></div>
      <div className="absolute left-0 bottom-0 w-36 h-36 bg-rose-600/10 rounded-full blur-2xl pointer-events-none"></div>

      {/* Card Header: Brand Logo & Tier */}
      <div className="relative z-10">
        <div className="flex items-center justify-between">
          <IndusIndLogo size="sm" variant="white" showTagline={false} />
          <span className="text-[10px] uppercase font-black tracking-widest px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#cfa052] to-[#b5863c] text-[#500a18] shadow-xs">
            PIONEER SIGNATURE
          </span>
        </div>

        {/* EMV Chip & Waves */}
        <div className="mt-4 flex items-center space-x-3">
          <div className="w-10 h-7 rounded-md bg-gradient-to-r from-amber-200 via-amber-300 to-amber-400 border border-amber-200/50 flex items-center justify-center shadow-inner">
            <div className="w-6 h-4 border border-amber-900/40 rounded-xs"></div>
          </div>
          <svg className="w-5 h-5 text-amber-200/70" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.14 0M1.393 9.393c5.857-5.857 15.355-5.857 21.213 0" />
          </svg>
        </div>
      </div>

      {/* Credit Limit vs Savings Balance Clarity */}
      <div className="my-3 min-w-0 w-full overflow-hidden relative z-10">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] text-amber-200/80 uppercase tracking-wider font-bold">
              Available Card Credit Limit
            </p>
            <p 
              className="text-xl sm:text-2xl font-black tracking-tight font-mono font-tabular text-white truncate max-w-full"
              title={formatINR(availableCredit)}
            >
              {formatINR(availableCredit)}
            </p>
          </div>
          <div className="text-right">
            <span className="text-[9px] uppercase tracking-wider text-rose-300/80 block">Total Limit</span>
            <span className="text-xs font-mono font-bold text-amber-200">{formatINR(creditLimit)}</span>
          </div>
        </div>
        <p className="text-[10px] text-rose-200/70 mt-1">
          *Revolving credit facility; independent from your Savings A/c balance.
        </p>
      </div>

      {/* Masked Card Number & Security Credentials */}
      <div className="relative z-10 pt-2 border-t border-white/15">
        <div className="flex items-center justify-between text-xs text-rose-200/80 mb-1">
          <span className="text-[10px] tracking-wider uppercase font-semibold">Pioneer Metal Card</span>
          <button 
            onClick={() => setShowCardDetails(!showCardDetails)}
            className="text-[#cfa052] hover:text-white flex items-center space-x-1 cursor-pointer font-bold focus:outline-none"
            aria-label={showCardDetails ? 'Hide card number' : 'Reveal card number'}
          >
            {showCardDetails ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span className="text-[10px]">{showCardDetails ? 'Hide' : 'Reveal'}</span>
          </button>
        </div>

        <p className="font-mono text-base tracking-widest font-bold text-white select-all">
          {showCardDetails ? '4214  8890  1234  7892' : '••••  ••••  ••••  7892'}
        </p>

        <div className="flex items-center justify-between mt-3 text-xs">
          <div className="min-w-0">
            <p className="text-[9px] uppercase tracking-wider text-[#cfa052]">Cardholder</p>
            <p className="font-bold text-white tracking-wide uppercase truncate max-w-[140px]">
              {cardholderName}
            </p>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-wider text-[#cfa052]">Valid Thru</p>
            <p className="font-mono font-bold text-white">10/29</p>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-wider text-[#cfa052]">CVV</p>
            <p className="font-mono font-bold text-amber-300">{showCardDetails ? '824' : '•••'}</p>
          </div>
        </div>
      </div>

    </div>
  );
}
