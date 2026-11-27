import React, { useState } from 'react';
import { 
  Send, 
  Building2, 
  MoreVertical, 
  PlusCircle, 
  Download, 
  QrCode, 
  Copy, 
  Check, 
  Crown, 
  ShieldCheck,
  ChevronDown
} from 'lucide-react';
import { formatAccountNumber, getGreeting } from '../../utils/formatters';

/**
 * Slimmed Executive Hero Banner
 * - Greets customer with single tier badge
 * - Displays masked account number (XXXX0300) with copy button
 * - Two primary actions: "Pay via UPI" and "Transfer (IMPS)"
 * - "More actions" menu for secondary options (Deposit, CSV Statement, QR, Concierge)
 * - Daily transfer limit progress bar integrated alongside transfer actions
 */
export default function HeroBanner({
  customerName = 'Valued Customer',
  accountNumber = 'INDUS100200300',
  dailyUsed = 0,
  dailyLimit = 100000,
  onPayUpi,
  onTransferImps,
  onAddFunds,
  onDownloadStatement,
  onShowQr
}) {
  const [copied, setCopied] = useState(false);
  const [showMoreActions, setShowMoreActions] = useState(false);

  const greeting = getGreeting();
  const maskedAcc = formatAccountNumber(accountNumber, true);
  const rawAcc = String(accountNumber);

  const handleCopy = () => {
    navigator.clipboard.writeText(rawAcc);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const limitPct = Math.min(100, Math.round((dailyUsed / dailyLimit) * 100));
  const isHighUsage = limitPct >= 80;

  return (
    <div className="relative overflow-hidden bg-gradient-to-r from-[#591024] via-[#85142a] to-[#670f21] text-white rounded-3xl shadow-xl border-t-4 border-t-[#cfa052] border border-[#a31934]/40 p-6 sm:p-7">
      
      {/* Subtle luxury ambient glows */}
      <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-80 h-80 bg-[#cfa052]/15 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute left-1/3 bottom-0 w-64 h-64 bg-rose-500/10 rounded-full blur-2xl pointer-events-none"></div>

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        
        {/* Left: Greeting, Single Tier Badge, Masked Account Number */}
        <div className="space-y-2">
          
          <div className="flex items-center space-x-2">
            <span className="inline-flex items-center space-x-1.5 px-3 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-white/10 text-amber-200 border border-white/20 backdrop-blur-xs">
              <Crown className="w-3 h-3 text-[#e5c158]" />
              <span>IndusInd Pioneer Platinum</span>
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            {greeting}, {customerName}!
          </h1>

          {/* Masked Account Number */}
          <div className="flex items-center space-x-2 text-xs sm:text-sm text-rose-100/90 font-medium pt-0.5">
            <span className="text-rose-200">A/c:</span>
            <span className="font-mono font-bold tracking-wider text-white bg-white/10 px-2 py-0.5 rounded-md border border-white/15">
              {maskedAcc}
            </span>
            <button
              onClick={handleCopy}
              className="p-1 rounded-md hover:bg-white/15 text-amber-200 hover:text-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              title="Copy full account number"
              aria-label={`Copy account number ${maskedAcc}`}
            >
              {copied ? (
                <span className="flex items-center space-x-1 text-emerald-300 text-[11px] font-bold">
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </span>
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

        </div>

        {/* Right: 2 Primary Actions + More Actions Menu + Daily Limit Progress Bar */}
        <div className="flex flex-col sm:items-end gap-3.5">
          
          {/* Action Buttons Cluster */}
          <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
            
            {/* Primary Action 1: Pay via UPI */}
            <button
              onClick={onPayUpi}
              className="flex items-center space-x-2 px-5 py-3 bg-gradient-to-r from-[#cfa052] to-[#b5863c] hover:from-[#e5c158] hover:to-[#cfa052] text-[#500a18] font-black text-xs sm:text-sm rounded-xl shadow-lg shadow-amber-500/25 transition-all transform hover:-translate-y-0.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <Send className="w-4 h-4 text-[#500a18]" />
              <span>Pay via UPI</span>
            </button>

            {/* Primary Action 2: Transfer (IMPS) */}
            <button
              onClick={onTransferImps}
              className="flex items-center space-x-2 px-4 py-3 bg-white/15 hover:bg-white/25 text-white font-bold text-xs sm:text-sm rounded-xl backdrop-blur-xs transition-all border border-white/20 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Building2 className="w-4 h-4 text-rose-200" />
              <span>Transfer (IMPS)</span>
            </button>

            {/* More Actions Dropdown Menu */}
            <div className="relative">
              <button
                onClick={() => setShowMoreActions(!showMoreActions)}
                className="flex items-center space-x-1 px-3 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl border border-white/20 transition-all cursor-pointer text-xs font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                aria-haspopup="true"
                aria-expanded={showMoreActions}
                aria-label="More account actions"
              >
                <span>More</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {showMoreActions && (
                <div 
                  className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-200 py-1.5 z-40 text-slate-800 animate-in fade-in slide-in-from-top-2"
                  role="menu"
                >
                  <button
                    onClick={() => {
                      setShowMoreActions(false);
                      onAddFunds && onAddFunds();
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-rose-50 hover:text-[#85142a] flex items-center space-x-2.5 cursor-pointer"
                    role="menuitem"
                  >
                    <PlusCircle className="w-4 h-4 text-emerald-600" />
                    <span>Add / Deposit Funds</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowMoreActions(false);
                      onDownloadStatement && onDownloadStatement();
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-rose-50 hover:text-[#85142a] flex items-center space-x-2.5 cursor-pointer"
                    role="menuitem"
                  >
                    <Download className="w-4 h-4 text-blue-600" />
                    <span>Download Statement (CSV)</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowMoreActions(false);
                      onShowQr && onShowQr();
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-rose-50 hover:text-[#85142a] flex items-center space-x-2.5 cursor-pointer border-t border-slate-100"
                    role="menuitem"
                  >
                    <QrCode className="w-4 h-4 text-purple-600" />
                    <span>Show My Account QR</span>
                  </button>
                </div>
              )}
            </div>

          </div>

          {/* Daily Transfer Limit Progress Bar */}
          <div className="w-full sm:w-64 bg-black/20 p-2 rounded-xl border border-white/10 space-y-1">
            <div className="flex items-center justify-between text-[10px] text-rose-200">
              <span>Daily Transfer Limit</span>
              <span className="font-mono font-bold text-white">
                ₹{dailyUsed.toLocaleString('en-IN')} / ₹{dailyLimit.toLocaleString('en-IN')}
              </span>
            </div>
            
            <div className="w-full bg-white/20 h-1.5 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-500 rounded-full ${
                  isHighUsage ? 'bg-amber-400' : 'bg-gradient-to-r from-emerald-400 to-[#cfa052]'
                }`}
                style={{ width: `${limitPct}%` }}
                role="progressbar"
                aria-valuenow={limitPct}
                aria-valuemin="0"
                aria-valuemax="100"
              />
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
