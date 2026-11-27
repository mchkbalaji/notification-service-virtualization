import React, { useState, useEffect, useRef } from 'react';
import { 
  CheckCircle2, 
  Printer, 
  X, 
  Copy, 
  ShieldCheck, 
  Download,
  Share2,
  Check,
  FileCheck,
  Building2,
  ArrowUpRight,
  ArrowDownLeft
} from 'lucide-react';
import IndusIndLogo from './IndusIndLogo';

export default function ReceiptModal({ transaction, onClose }) {
  if (!transaction) return null;

  const [copiedRef, setCopiedRef] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);
  const [shareNotice, setShareNotice] = useState('');
  
  const backdropRef = useRef(null);
  const modalRef = useRef(null);
  const prevActiveElementRef = useRef(null);

  const isCredit = transaction.transactionType === 'CREDIT';
  const amountVal = Number(transaction.amount) || 0;

  const formattedDate = transaction.createdAt 
    ? new Date(transaction.createdAt).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'medium'
      })
    : new Date().toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'medium'
      });

  // Convert amount to words approx (for receipt authenticity)
  const numToWords = (num) => {
    const n = Math.floor(Number(num) || 0);
    if (n === 0) return 'Zero Rupees';
    return `Rupees ${n.toLocaleString('en-IN')} Only`;
  };

  // Lock body scroll while open and restore on unmount/route change
  useEffect(() => {
    prevActiveElementRef.current = document.activeElement;
    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;
    
    // Prevent layout shift from scrollbar disappearing
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    document.body.style.overflow = 'hidden';

    // Focus first focusable element inside modal
    if (modalRef.current) {
      const focusable = modalRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length > 0) {
        focusable[0].focus();
      }
    }

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
      if (prevActiveElementRef.current && typeof prevActiveElementRef.current.focus === 'function') {
        prevActiveElementRef.current.focus();
      }
    };
  }, []);

  // Trap focus & Escape key handling
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Copy reference
  const handleCopyReference = () => {
    const ref = transaction.transactionReference || 'REF-' + transaction.id;
    navigator.clipboard.writeText(ref);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  // Print / Download PDF
  const handlePrint = () => {
    window.print();
  };

  // Share receipt
  const handleShare = async () => {
    const ref = transaction.transactionReference || 'REF-' + transaction.id;
    const shareText = `IndusInd Bank E-Receipt: ₹${amountVal.toLocaleString('en-IN', { minimumFractionDigits: 2 })} ${isCredit ? 'credited' : 'paid'} to ${transaction.receiverName || transaction.accountNumber}. Bank UTR: ${ref}. Status: Successful.`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'IndusInd Bank Payment Receipt',
          text: shareText
        });
        return;
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.log('Share canceled or failed:', err);
        }
      }
    }

    // Fallback: copy receipt summary to clipboard
    navigator.clipboard.writeText(shareText);
    setCopiedAll(true);
    setShareNotice('Receipt summary copied to clipboard!');
    setTimeout(() => {
      setCopiedAll(false);
      setShareNotice('');
    }, 3000);
  };

  // Remitter account masked
  const rawAccount = transaction.accountNumber || 'INDUS100200300';
  const maskedRemitter = rawAccount.startsWith('INDUS') 
    ? `INDUS••••${rawAccount.slice(-4)}` 
    : `••••${rawAccount.slice(-4)}`;

  // Beneficiary details
  const beneficiaryName = transaction.receiverName || transaction.beneficiaryName || 'IndusInd Payee';
  const beneficiaryIdentifier = transaction.accountNumber || transaction.receiverId || 'indusind.payee@indus';

  // Balance after transaction
  const balanceAfter = transaction.balanceAfterTransaction != null 
    ? `₹ ${Number(transaction.balanceAfterTransaction).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` 
    : null;

  return (
    <div 
      ref={backdropRef}
      onClick={(e) => {
        if (e.target === backdropRef.current) onClose();
      }}
      className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto overscroll-contain animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-title"
    >
      {/* Modal Container: Safe centering using margin: auto */}
      <div 
        ref={modalRef}
        className="relative w-full max-w-[560px] my-auto max-h-[calc(100dvh-32px)] flex flex-col bg-white rounded-[20px] shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150 max-sm:my-0 max-sm:mt-auto max-sm:rounded-b-none max-sm:rounded-t-[24px] max-sm:max-h-[92dvh] max-sm:w-full font-['Plus_Jakarta_Sans',sans-serif]"
      >
        
        {/* Mobile Drag Indicator Bar */}
        <div className="w-12 h-1.5 bg-slate-300 rounded-full mx-auto mt-2.5 mb-1 sm:hidden shrink-0" />

        {/* 1. STICKY HEADER (Fixed at top, responsive padding for short viewports) */}
        <div className="bg-gradient-to-r from-[#500a18] via-[#85142a] to-[#500a18] text-white p-5 sm:p-6 shrink-0 relative border-b border-[#cfa052]/40 shadow-sm max-h-[700px]:p-4">
          
          {/* Top-Right Close Button */}
          <button 
            onClick={onClose}
            className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#cfa052] z-10"
            title="Close Receipt"
            aria-label="Close Receipt"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          
          {/* Logo & Bank Title */}
          <div className="flex items-center space-x-3 mb-3 max-h-[700px]:mb-2">
            <div className="bg-white p-1.5 sm:p-2 rounded-xl shadow-md shrink-0">
              <IndusIndLogo size="sm" showTagline={false} />
            </div>
            <div className="min-w-0 pr-8">
              <h3 id="receipt-title" className="font-black text-sm sm:text-base tracking-tight text-white truncate">
                IndusInd Bank Limited
              </h3>
              <p className="text-[11px] text-amber-200/90 font-medium">
                Electronic Funds Transfer Advice (E-Receipt)
              </p>
            </div>
          </div>

          {/* Success Badge & Amount */}
          <div className="text-center pt-1 pb-1">
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 shadow-xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>TRANSACTION SUCCESSFUL &amp; SETTLED</span>
            </span>
            
            <div 
              title={`₹ ${amountVal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              className="mt-2 sm:mt-2.5 text-3xl sm:text-4xl max-h-[700px]:text-2xl font-black tracking-tight text-white font-mono min-w-0 max-w-full overflow-hidden truncate drop-shadow-sm"
            >
              ₹ {amountVal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            
            <p className="text-[12px] text-rose-100 mt-1 font-medium">
              {isCredit ? 'Credited to IndusInd Pioneer Account' : 'Debited from IndusInd Pioneer Savings A/c'}
            </p>
            
            <p className="text-[11px] text-amber-200/80 italic mt-0.5 font-mono truncate max-w-full">
              {numToWords(amountVal)}
            </p>
          </div>
        </div>

        {/* Share Feedback Toast inside Modal */}
        {shareNotice && (
          <div className="mx-4 mt-3 p-2.5 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-bold flex items-center space-x-2 animate-fade-in shrink-0">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{shareNotice}</span>
          </div>
        )}

        {/* 2. SCROLLABLE MODAL BODY */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs bg-white -webkit-overflow-scrolling-touch">
          
          {/* Bank Reference UTR Banner */}
          <div className="flex items-center justify-between p-3.5 bg-rose-50/60 rounded-2xl border border-rose-100 shadow-xs gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                Bank UTR / Reference Number
              </p>
              <p className="font-mono font-bold text-[#500a18] text-xs sm:text-sm tracking-wide mt-0.5 [overflow-wrap:anywhere] break-all">
                {transaction.transactionReference || 'INDUS-TXN-' + transaction.id}
              </p>
            </div>
            <button
              onClick={handleCopyReference}
              className="p-2 sm:px-3 sm:py-1.5 text-[#85142a] hover:text-[#500a18] bg-white rounded-xl border border-rose-200 shadow-xs transition-all flex items-center space-x-1.5 text-xs font-bold cursor-pointer shrink-0"
              title="Copy Reference Number"
            >
              {copiedRef ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-600 hidden sm:inline">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Copy UTR</span>
                </>
              )}
            </button>
          </div>

          {/* Details Grid (Collapses to 1 column under 520px) */}
          <div className="grid grid-cols-2 max-[520px]:grid-cols-1 gap-2.5 sm:gap-3">
            
            {/* Remitter Account */}
            <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1">
              <p className="text-[11px] text-slate-400 font-medium">Remitter Account</p>
              <p className="font-bold text-slate-800 font-mono text-xs [overflow-wrap:anywhere] break-all">
                {maskedRemitter} <span className="font-normal text-slate-500">(Pioneer)</span>
              </p>
            </div>

            {/* Beneficiary Name */}
            <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1">
              <p className="text-[11px] text-slate-400 font-medium">Beneficiary Legal Name</p>
              <p className="font-bold text-slate-800 text-xs truncate" title={beneficiaryName}>
                {beneficiaryName}
              </p>
            </div>

            {/* Destination UPI ID / Account */}
            <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1">
              <p className="text-[11px] text-slate-400 font-medium">Destination UPI ID / Account</p>
              <p className="font-bold text-slate-800 font-mono text-xs [overflow-wrap:anywhere] break-all" title={beneficiaryIdentifier}>
                {beneficiaryIdentifier}
              </p>
            </div>

            {/* Transaction Date & Time */}
            <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1">
              <p className="text-[11px] text-slate-400 font-medium">Transaction Date &amp; Time</p>
              <p className="font-semibold text-slate-800 text-xs">
                {formattedDate}
              </p>
            </div>

            {/* Payment Mode */}
            <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1">
              <p className="text-[11px] text-slate-400 font-medium">Payment Channel / Mode</p>
              <p className="font-bold mt-0.5">
                <span className="inline-block px-2 py-0.5 rounded text-[10px] font-extrabold bg-rose-100 text-[#85142a] border border-rose-200">
                  {transaction.paymentApp || (beneficiaryIdentifier.includes('@') ? 'IndusPay UPI' : 'IMPS Instant 24x7')}
                </span>
              </p>
            </div>

            {/* Transfer Fee */}
            <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1">
              <p className="text-[11px] text-slate-400 font-medium">Bank Fee / Convenience Charges</p>
              <p className="font-bold text-emerald-700 text-xs font-mono">
                ₹0.00 <span className="font-medium text-emerald-600">(Complimentary)</span>
              </p>
            </div>

            {/* Balance after transaction (if available) */}
            {balanceAfter && (
              <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1 col-span-2 max-[520px]:col-span-1">
                <p className="text-[11px] text-slate-400 font-medium">Available Balance After Transaction</p>
                <p className="font-black text-slate-900 text-xs sm:text-sm font-mono">
                  {balanceAfter}
                </p>
              </div>
            )}

          </div>

          {/* Description & Remarks */}
          <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200/70 text-xs space-y-1">
            <p className="text-slate-500 font-medium text-[11px]">Purpose / Remarks</p>
            <p className="font-semibold text-[#500a18] [overflow-wrap:anywhere] break-all">
              {transaction.description || 'IndusInd Bank Digital Settlement'}
            </p>
          </div>

          {/* Security & Regulatory Dispatch Seal */}
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between text-[11px] text-slate-400 gap-2">
            <span className="flex items-center space-x-1.5 text-emerald-700 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Instant SMS &amp; Email Dispatch Verified</span>
            </span>
            <span className="font-mono text-slate-400">
              Txn ID #{transaction.id || transaction.transactionReference?.slice(-6) || '001'}
            </span>
          </div>

        </div>

        {/* 3. STICKY FOOTER (Always visible with all requested action buttons) */}
        <div className="shrink-0 sticky bottom-0 p-3.5 sm:p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
          <p className="text-[10px] text-slate-400 max-w-[170px] leading-tight hidden sm:block">
            Computer generated advice. Member DICGC.
          </p>

          <div className="flex flex-wrap items-center space-x-2 w-full sm:w-auto justify-end gap-y-2">
            
            {/* Copy Reference Button */}
            <button
              onClick={handleCopyReference}
              className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center space-x-1.5 shadow-xs cursor-pointer"
              title="Copy reference UTR"
            >
              {copiedRef ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
              <span className="whitespace-nowrap">Copy reference</span>
            </button>

            {/* Share Button */}
            <button
              onClick={handleShare}
              className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center space-x-1.5 shadow-xs cursor-pointer"
              title="Share Receipt"
            >
              {copiedAll ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5 text-slate-500" />}
              <span className="whitespace-nowrap">Share</span>
            </button>

            {/* Download PDF / Print Button */}
            <button
              onClick={handlePrint}
              className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center space-x-1.5 shadow-xs cursor-pointer"
              title="Download or Print PDF"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span className="whitespace-nowrap">Download PDF</span>
            </button>

            {/* Done Primary Button */}
            <button
              onClick={onClose}
              className="px-5 py-2 bg-[#85142a] hover:bg-[#670f21] text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-rose-950/20 cursor-pointer min-w-[70px]"
            >
              Done
            </button>

          </div>
        </div>

      </div>
    </div>
  );
}
