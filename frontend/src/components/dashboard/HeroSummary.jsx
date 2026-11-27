import React, { useState } from 'react';
import { 
  Send, 
  Building2, 
  PlusCircle, 
  Download, 
  QrCode, 
  Copy, 
  Check, 
  Crown, 
  ChevronDown,
  Eye,
  EyeOff
} from 'lucide-react';
import { formatAccountNumber, getGreeting, toTitleCase } from '../../utils/formatters';

/**
 * HeroSummary - Clean, Spacious Executive Hero
 * - Height ~180-200px with generous 32px padding (p-8)
 * - Two-zone layout:
 *     Left: Single tier badge, 26-28px greeting, masked account with reveal & copy
 *     Right: Two primary buttons (Pay via UPI, Transfer) and a "More" menu, each >= 44px tall
 * - Mobile responsive: balanced button layout that fills width cleanly
 * - Daily limit bar moved OUT into its own dedicated card
 * - Subtle maroon gradient with a faint gold accent line; no heavy glow
 */
export default function HeroSummary({
  customerName = 'Valued Customer',
  accountNumber = 'INDUS100200300',
  onPayUpi,
  onTransferImps,
  onAddFunds,
  onDownloadStatement,
  onShowQr
}) {
  const [copied, setCopied] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);
  const [showMoreActions, setShowMoreActions] = useState(false);

  const greeting = getGreeting();
  const formattedName = toTitleCase(customerName);
  const rawAcc = String(accountNumber);
  const displayedAcc = formatAccountNumber(rawAcc, !isRevealed);

  const handleCopy = () => {
    navigator.clipboard.writeText(rawAcc);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="relative overflow-hidden bg-gradient-to-r from-[#591024] via-[#85142a] to-[#670f21] border-t-2 border-t-[#cfa052] text-white rounded-[20px] shadow-banking-card p-6 sm:p-8 min-h-[180px] sm:min-h-[190px] flex flex-col justify-center">
      
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        
        {/* Left Zone: Single Tier Badge, Greeting (28px), Masked Account with Copy/Reveal */}
        <div className="space-y-2">
          
          <div className="flex items-center space-x-2">
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[12px] font-bold uppercase tracking-wider bg-white/10 text-amber-200 border border-white/20">
              <Crown className="w-3.5 h-3.5 text-[#e5c158]" strokeWidth={1.75} />
              <span>IndusInd Pioneer Platinum</span>
            </span>
          </div>

          <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-white leading-tight">
            {greeting}, {formattedName}!
          </h1>

          {/* Masked Account Number with Copy and Reveal Controls (14px) */}
          <div className="flex items-center space-x-2.5 text-[14px] text-rose-100 font-medium pt-0.5">
            <span className="text-rose-200">A/c:</span>
            <span className="tabular-nums font-bold tracking-wider text-white bg-white/10 px-2.5 py-1 rounded-lg border border-white/15">
              {displayedAcc}
            </span>

            {/* Reveal / Mask Toggle */}
            <button
              onClick={() => setIsRevealed(!isRevealed)}
              className="p-1.5 rounded-lg hover:bg-white/15 text-rose-200 hover:text-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              title={isRevealed ? "Hide account number" : "Reveal full account number"}
              aria-label={isRevealed ? "Hide account number" : "Reveal full account number"}
            >
              {isRevealed ? <EyeOff className="w-4 h-4" strokeWidth={1.75} /> : <Eye className="w-4 h-4" strokeWidth={1.75} />}
            </button>

            {/* Copy Button */}
            <button
              onClick={handleCopy}
              className="p-1.5 rounded-lg hover:bg-white/15 text-amber-200 hover:text-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              title="Copy account number"
              aria-label={`Copy account number ${displayedAcc}`}
            >
              {copied ? (
                <span className="flex items-center space-x-1 text-emerald-300 text-[12px] font-bold">
                  <Check className="w-4 h-4" strokeWidth={1.75} />
                  <span>Copied</span>
                </span>
              ) : (
                <Copy className="w-4 h-4" strokeWidth={1.75} />
              )}
            </button>
          </div>

        </div>

        {/* Right Zone: Action Buttons (each >= 44px tall, >= 16px horizontal padding) */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          
          {/* Primary Action 1: Pay via UPI */}
          <button
            onClick={onPayUpi}
            className="h-11 min-h-[44px] px-5 bg-gradient-to-r from-[#cfa052] to-[#b5863c] hover:from-[#e5c158] hover:to-[#cfa052] text-[#500a18] font-bold text-[14px] rounded-xl shadow-md transition-all transform hover:-translate-y-0.5 cursor-pointer flex items-center justify-center space-x-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 flex-1 sm:flex-initial"
          >
            <Send className="w-4 h-4 text-[#500a18]" strokeWidth={1.75} />
            <span>Pay via UPI</span>
          </button>

          <div className="flex items-center gap-3 flex-1 sm:flex-initial">
            {/* Primary Action 2: Transfer (IMPS) */}
            <button
              onClick={onTransferImps}
              className="h-11 min-h-[44px] px-5 bg-white/15 hover:bg-white/25 text-white font-semibold text-[14px] rounded-xl transition-all border border-white/20 cursor-pointer flex items-center justify-center space-x-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-white flex-1 sm:flex-initial"
            >
              <Building2 className="w-4 h-4 text-rose-200" strokeWidth={1.75} />
              <span>Transfer (IMPS)</span>
            </button>

            {/* More Actions Dropdown Menu */}
            <div className="relative">
              <button
                onClick={() => setShowMoreActions(!showMoreActions)}
                className="h-11 min-h-[44px] px-4 bg-white/10 hover:bg-white/20 text-white font-medium text-[14px] rounded-xl border border-white/15 transition-all cursor-pointer flex items-center justify-center space-x-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                aria-haspopup="true"
                aria-expanded={showMoreActions}
                aria-label="More account options"
              >
                <span>More</span>
                <ChevronDown className="w-4 h-4" strokeWidth={1.75} />
              </button>

              {showMoreActions && (
                <div 
                  className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-40 text-slate-800 animate-in fade-in"
                  role="menu"
                >
                  <button
                    onClick={() => {
                      setShowMoreActions(false);
                      onAddFunds && onAddFunds();
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-[#85142a] flex items-center space-x-3 cursor-pointer"
                    role="menuitem"
                  >
                    <PlusCircle className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
                    <span>Add / Deposit Funds</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowMoreActions(false);
                      onDownloadStatement && onDownloadStatement();
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-[#85142a] flex items-center space-x-3 cursor-pointer"
                    role="menuitem"
                  >
                    <Download className="w-4 h-4 text-blue-600" strokeWidth={1.75} />
                    <span>Download Statement (CSV)</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowMoreActions(false);
                      onShowQr && onShowQr();
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-[#85142a] flex items-center space-x-3 cursor-pointer border-t border-slate-100"
                    role="menuitem"
                  >
                    <QrCode className="w-4 h-4 text-purple-600" strokeWidth={1.75} />
                    <span>Show My Account QR</span>
                  </button>
                </div>
              )}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
