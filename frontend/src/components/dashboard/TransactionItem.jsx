import React, { useState, useRef, useEffect } from 'react';
import { 
  ArrowDownLeft, 
  ArrowUpRight, 
  Smartphone, 
  Building2, 
  FileText, 
  Sparkles, 
  AlertTriangle, 
  ShieldAlert,
  X
} from 'lucide-react';
import { formatINR, formatDate, toTitleCase } from '../../utils/formatters';

/**
 * TransactionItem - Premium Retail Banking Transaction Row
 * - Fixed/min row height 72px (min-h-[72px])
 * - 40px circular category icon
 * - Payee name 15-16px semibold
 * - Secondary line 13px grey
 * - Amount right-aligned 16px bold (red debit, green credit)
 * - Status as a small neutral chip ("Completed")
 * - "Risk Alert" chip ONLY if genuinely flagged (isFraud === 1 or riskScore >= 70)
 * - Icon buttons with tooltips for Receipt and Explain (visible on hover/focus, always on mobile)
 */
export default function TransactionItem({
  transaction,
  onViewReceipt,
  onAuditTxn,
  onAcknowledgeRisk,
  onReportRisk
}) {
  const [showRiskPopover, setShowRiskPopover] = useState(false);
  const [riskDismissed, setRiskDismissed] = useState(false);
  const popoverRef = useRef(null);

  const t = transaction;
  const isCredit = t.transactionType === 'CREDIT';
  const isUpi = Boolean(t.accountNumber?.includes('@') || t.paymentApp?.includes('UPI'));
  const isFlaggedFraud = !riskDismissed && (t.isFraud === 1 || (t.riskScore && t.riskScore >= 70));

  // Close risk popover on outside click
  useEffect(() => {
    const handleOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setShowRiskPopover(false);
      }
    };
    if (showRiskPopover) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showRiskPopover]);

  // Normalize payee name to Title Case
  const rawTitle = t.receiverName || t.description || t.accountNumber || 'Cleared Transaction';
  const payeeTitle = toTitleCase(rawTitle);
  const method = t.paymentApp || (isCredit ? 'NEFT / Deposit' : 'IMPS');
  const dateFormatted = formatDate(t.createdAt);

  return (
    <div className="min-h-[72px] px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-2.5 sm:gap-4 hover:bg-slate-50/70 transition-colors group">
      
      {/* Left: 40px Circular Category Icon & Payee Details */}
      <div className="flex items-center space-x-3 sm:space-x-4 min-w-0 flex-1">
        
        {/* 40px Circular Icon */}
        <div 
          className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
            isCredit 
              ? 'bg-emerald-50 text-emerald-700' 
              : isUpi 
                ? 'bg-rose-50 text-[#85142a]' 
                : 'bg-slate-100 text-slate-700'
          }`}
          aria-hidden="true"
        >
          {isCredit ? (
            <ArrowDownLeft className="w-5 h-5" strokeWidth={1.75} />
          ) : isUpi ? (
            <Smartphone className="w-5 h-5" strokeWidth={1.75} />
          ) : (
            <Building2 className="w-5 h-5" strokeWidth={1.75} />
          )}
        </div>

        {/* Payee Name & Metadata */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center space-x-2.5 flex-wrap">
            {/* Payee Name: 15-16px semibold */}
            <p className="text-[15px] sm:text-[16px] font-semibold text-slate-900 truncate" title={payeeTitle}>
              {payeeTitle}
            </p>

            {/* Risk Alert Tag (ONLY if genuinely flagged) */}
            {isFlaggedFraud ? (
              <div className="relative inline-block" ref={popoverRef}>
                <button
                  type="button"
                  onClick={() => setShowRiskPopover(!showRiskPopover)}
                  className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[12px] font-bold bg-rose-100 text-rose-800 border border-rose-300 hover:bg-rose-200 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  aria-haspopup="dialog"
                  aria-expanded={showRiskPopover}
                  aria-label="Transaction flagged with Risk Alert"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600" strokeWidth={1.75} />
                  <span>Risk Alert</span>
                </button>

                {/* Risk Explanation Popover */}
                {showRiskPopover && (
                  <div 
                    className="absolute left-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl border border-rose-200 p-4 z-50 text-slate-800 animate-in fade-in zoom-in-95"
                    role="dialog"
                    aria-label="Risk Alert Details"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-1.5 text-rose-700 font-bold text-[13px]">
                        <ShieldAlert className="w-4 h-4 text-rose-600" strokeWidth={1.75} />
                        <span>Security Risk Notice</span>
                      </div>
                      <button
                        onClick={() => setShowRiskPopover(false)}
                        className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                        aria-label="Close popover"
                      >
                        <X className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    </div>

                    <p className="text-[13px] text-slate-600 mt-2 leading-relaxed">
                      AI fraud engine detected unusual recipient activity (Risk Score: {t.riskScore || 75}%).
                    </p>

                    <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRiskDismissed(true);
                          setShowRiskPopover(false);
                          onAcknowledgeRisk && onAcknowledgeRisk(t);
                        }}
                        className="flex-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[12px] font-bold rounded-xl transition-all cursor-pointer text-center"
                      >
                        This was me
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowRiskPopover(false);
                          onReportRisk && onReportRisk(t);
                        }}
                        className="flex-1 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-[12px] font-bold rounded-xl transition-all shadow-xs cursor-pointer text-center"
                      >
                        Report Issue
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              // Normal Small Neutral Chip ("Completed")
              <span className="hidden sm:inline-block px-2 py-0.5 rounded-full text-[12px] font-medium bg-slate-100 text-slate-600 flex-shrink-0">
                Completed
              </span>
            )}
          </div>

          {/* Secondary Line: 13px grey */}
          <div className="flex items-center space-x-1.5 sm:space-x-2 text-[12px] sm:text-[13px] text-slate-500 mt-0.5 truncate">
            <span className="font-medium text-slate-600">{method}</span>
            <span className="hidden sm:inline">•</span>
            <span className="hidden sm:inline tabular-nums font-mono text-[12px] text-slate-400">Ref: {t.transactionReference || 'N/A'}</span>
            <span>•</span>
            <span className="whitespace-nowrap">{dateFormatted}</span>
          </div>
        </div>

      </div>

      {/* Right: Amount & Clean Icon Buttons with Tooltips */}
      <div className="flex items-center space-x-2 sm:space-x-4 flex-shrink-0">
        
        {/* Amount: Right-aligned 16px bold */}
        <div className="text-right">
          <p className={`text-[15px] sm:text-[16px] font-bold tabular-nums tracking-tight ${
            isCredit ? 'text-[#059669]' : 'text-[#dc2626]'
          }`}>
            {isCredit ? `+${formatINR(t.amount)}` : `-${formatINR(t.amount)}`}
          </p>
        </div>

        {/* Clean Icon Buttons (Visible on hover/focus on desktop; always on mobile) */}
        <div className="flex items-center space-x-0.5 sm:space-x-1 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity duration-150">
          
          {/* Receipt Icon Button */}
          <div className="relative group/tooltip">
            <button
              type="button"
              onClick={() => onViewReceipt && onViewReceipt(t)}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a]"
              title="Official Receipt"
              aria-label={`Official Receipt for transaction ${payeeTitle}`}
            >
              <FileText className="w-4 h-4" strokeWidth={1.75} />
            </button>
            <span className="hidden sm:block absolute bottom-full mb-1 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-slate-800 text-white text-[11px] font-medium rounded-md whitespace-nowrap opacity-0 group-hover/tooltip:opacity-100 pointer-events-none transition-opacity">
              Receipt
            </span>
          </div>

          {/* AI Explain Icon Button */}
          <div className="relative group/tooltip">
            <button
              type="button"
              onClick={() => onAuditTxn && onAuditTxn(t.id)}
              className="p-2 rounded-xl text-[#85142a] hover:bg-rose-50 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a]"
              title="Explain Risk"
              aria-label={`Explain security analysis for ${payeeTitle}`}
            >
              <Sparkles className="w-4 h-4 text-[#cfa052]" strokeWidth={1.75} />
            </button>
            <span className="hidden sm:block absolute bottom-full mb-1 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-slate-800 text-white text-[11px] font-medium rounded-md whitespace-nowrap opacity-0 group-hover/tooltip:opacity-100 pointer-events-none transition-opacity">
              Explain
            </span>
          </div>

        </div>

      </div>

    </div>
  );
}
