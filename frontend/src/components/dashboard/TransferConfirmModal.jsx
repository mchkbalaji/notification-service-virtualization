import React from 'react';
import { ShieldCheck, ArrowRight, Building2, Smartphone, Check, Lock, X } from 'lucide-react';
import { formatINR, toTitleCase } from '../../utils/formatters';

/**
 * TransferConfirmModal - Pre-Transfer Review & Confirmation Screen
 * Shows a transparent, calm review of the transfer before actual execution:
 * - Payee, Amount, Zero Fees (₹0.00), From Account, and Security badge.
 */
export default function TransferConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  isSubmitting = false,
  isCardFrozen = false,
  transferData = {}
}) {
  if (!isOpen) return null;

  const {
    beneficiaryName = 'Recipient',
    accountNumber = '',
    amount = 0,
    paymentMode = 'UPI',
    description = 'Personal Transfer',
    fromAccount = 'INDUS100200300'
  } = transferData;

  const numAmount = parseFloat(amount) || 0;
  const isUpi = paymentMode === 'UPI';

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-transfer-title"
    >
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 animate-in zoom-in-95">
        
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#591024] via-[#85142a] to-[#670f21] text-white p-5 sm:p-6 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center border border-white/20">
                <Lock className="w-4 h-4 text-[#cfa052]" />
              </div>
              <h2 id="confirm-transfer-title" className="text-base font-bold text-white tracking-tight">
                Review &amp; Confirm Transfer
              </h2>
            </div>
            
            <button
              onClick={onClose}
              disabled={isSubmitting}
              className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close review modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Amount Display */}
          <div className="mt-4 text-center py-2">
            <span className="text-xs text-rose-200/80 uppercase font-semibold tracking-wider">
              Transfer Amount
            </span>
            <p className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight tabular-nums mt-0.5">
              {formatINR(numAmount)}
            </p>
          </div>
        </div>

        {/* Details Breakdown */}
        <div className="p-5 sm:p-6 space-y-4">
          
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3 text-xs">
            
            {/* Payee */}
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Recipient Name</span>
              <span className="font-bold text-slate-900 text-sm">{toTitleCase(beneficiaryName)}</span>
            </div>

            {/* Recipient Account / VPA */}
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">{isUpi ? 'UPI ID / VPA' : 'Beneficiary A/c'}</span>
              <span className="font-mono font-bold text-slate-800">{accountNumber}</span>
            </div>

            {/* Debited From */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
              <span className="text-slate-500 font-medium">Pay From</span>
              <span className="font-semibold text-slate-800">Primary Savings (XXXX{fromAccount.slice(-4)})</span>
            </div>

            {/* Transfer Rail */}
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Payment Mode</span>
              <span className="font-bold text-[#85142a] bg-rose-50 px-2 py-0.5 rounded-md border border-rose-100">
                {paymentMode}
              </span>
            </div>

            {/* Fee */}
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Convenience Fee</span>
              <span className="font-bold text-emerald-600">₹0.00 (Zero Fee)</span>
            </div>

            {/* Purpose / Note */}
            {description && (
              <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                <span className="text-slate-500 font-medium">Note</span>
                <span className="font-medium text-slate-700 truncate max-w-[180px]">{description}</span>
              </div>
            )}

          </div>

          {/* Security Reassurance or Frozen Warning */}
          {isCardFrozen ? (
            <div className="flex items-center space-x-2 text-[12px] text-rose-800 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
              <Lock className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span className="font-medium">Your card is currently frozen. Unfreeze your card to continue.</span>
            </div>
          ) : (
            <div className="flex items-center space-x-2 text-[11px] text-slate-500 bg-emerald-50/60 p-2.5 rounded-xl border border-emerald-200/60">
              <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Protected by 256-bit bank encryption and real-time AI fraud monitoring.</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex items-center space-x-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
            >
              Back / Edit
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={isSubmitting || isCardFrozen}
              title={isCardFrozen ? "Your card is frozen. Unfreeze to continue." : undefined}
              className="flex-1 py-2.5 bg-[#85142a] hover:bg-[#670f21] text-white font-bold rounded-xl text-xs shadow-md shadow-rose-900/20 transition-all cursor-pointer flex items-center justify-center space-x-1.5 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a]"
            >
              {isSubmitting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Authorizing...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Confirm &amp; Pay</span>
                </>
              )}
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
