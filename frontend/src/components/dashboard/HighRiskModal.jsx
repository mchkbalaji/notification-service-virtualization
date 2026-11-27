import React, { useState, useEffect } from 'react';
import { ShieldAlert, Lock, X, Check, AlertOctagon, HelpCircle, ArrowRight } from 'lucide-react';
import { formatINR, toTitleCase } from '../../utils/formatters';

/**
 * HighRiskModal - Risk-Based Transaction Flow (HIGH RISK)
 * Rules:
 * - Do not transfer money automatically.
 * - Display a prominent suspicious-transaction warning and ask the customer whether they initiated the transaction.
 * - If customer denies it, block the transaction immediately and trigger the configured fraud alert process.
 * - If customer confirms it, keep the transaction blocked or pending the required enhanced verification
 *   or authorized manual review. Customer confirmation alone must not bypass high-risk security controls.
 */
export default function HighRiskModal({
  isOpen,
  onClose,
  payload = {},
  preCheck = {},
  notifStatus = 'UP',
  deliveryStatus = null,
  onConfirmInitiation,
  onDeny
}) {
  const [step, setStep] = useState('WARNING_PROMPT'); // 'WARNING_PROMPT' | 'DENIED_BLOCKED' | 'CONFIRMED_HELD'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setStep('WARNING_PROMPT');
      setErrorMsg('');
      setIsSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const numAmount = parseFloat(payload.amount) || 0;
  const beneficiary = payload.receiverName || payload.accountNumber || 'Beneficiary';
  const account = payload.accountNumber || 'N/A';

  // Handler: Customer confirms "Yes, it was me"
  // Rule: Keep transaction blocked or pending authorized manual review. Customer confirmation ALONE MUST NOT bypass controls!
  const handleInitiatedYes = async () => {
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      if (onConfirmInitiation) {
        await onConfirmInitiation();
      }
      setStep('CONFIRMED_HELD');
    } catch (err) {
      // Even if error or 403 returned, it's held/blocked
      setStep('CONFIRMED_HELD');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handler: Customer denies "No, I did not initiate this"
  // Rule: Block transaction immediately and trigger configured fraud alert process.
  const handleInitiatedNo = async () => {
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      if (onDeny) {
        await onDeny();
      }
      setStep('DENIED_BLOCKED');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit denial.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="high-risk-title"
    >
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border-2 border-red-500 animate-in zoom-in-95">

        {/* STEP 1: PROMINENT SUSPICIOUS-TRANSACTION WARNING */}
        {step === 'WARNING_PROMPT' && (
          <div>
            {/* Header */}
            <div className="bg-gradient-to-r from-red-700 via-rose-800 to-red-900 text-white p-5 sm:p-6 relative">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center border border-white/30 animate-pulse">
                    <ShieldAlert className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-red-200 bg-red-950/40 px-2 py-0.5 rounded-full border border-red-400/30">
                      Security Lockdown
                    </span>
                    <h2 id="high-risk-title" className="text-base font-extrabold text-white tracking-tight mt-0.5">
                      Suspicious Transaction Warning
                    </h2>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-rose-100/90 mt-2.5 font-medium leading-relaxed">
                Automated funds transfer is halted. Our AI fraud engine detected high-risk anomaly patterns for this transfer.
              </p>
            </div>

            {/* Content Body */}
            <div className="p-5 sm:p-6 space-y-4">
              
              {/* Transaction Details Box */}
              <div className="bg-red-50/80 border border-red-200 rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-red-900 font-medium">Attempted Amount:</span>
                  <span className="text-base font-extrabold text-red-950 font-mono">
                    {formatINR(numAmount)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-red-200/70">
                  <span className="text-red-900 font-medium">Beneficiary:</span>
                  <span className="font-bold text-slate-900">{toTitleCase(beneficiary)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-red-900 font-medium">Account / VPA:</span>
                  <span className="font-mono text-slate-800 font-semibold">{account}</span>
                </div>
              </div>

              {/* Prominent High-Risk Security Advisory */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/90 text-slate-700 text-[11px] space-y-1">
                <div className="flex items-center space-x-1.5 font-bold text-red-800 text-xs">
                  <AlertOctagon className="w-4 h-4 text-red-600 flex-shrink-0" />
                  <span>Automated Processing Prohibited</span>
                </div>
                <p className="text-slate-600 leading-normal">
                  In accordance with IndusInd Bank risk controls, money will not be transferred automatically. Customer review is mandatory.
                </p>
              </div>

              {(notifStatus === 'DOWN' || deliveryStatus?.serviceHealth === 'DOWN' || (deliveryStatus?.pendingRetries?.length || 0) > 0) && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-300 text-amber-950 text-[11px] leading-relaxed">
                  <strong>Notification Service (8082) Unreachable:</strong> Fraud alert delivery failed and is queued for <strong>10-second auto-retry</strong> ({deliveryStatus?.lastError || 'Downstream fault'}). Your account security block remains enforced.
                </div>
              )}

              {/* Mandatory Prompt */}
              <div className="text-center pt-1">
                <p className="text-sm font-extrabold text-slate-900 tracking-tight">
                  Did you initiate this transaction?
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Confirm whether this transfer was requested by you.
                </p>
              </div>

              {errorMsg && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-medium text-center">
                  {errorMsg}
                </div>
              )}

              {/* 2 Mandatory Action Options */}
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleInitiatedYes}
                  className="w-full py-3 bg-[#85142a] hover:bg-[#670f21] text-white font-bold rounded-xl text-xs shadow-md shadow-rose-900/10 transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>Yes, it was me (Submit for Review)</span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleInitiatedNo}
                  className="w-full py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold rounded-xl text-xs border border-rose-200 transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                  <span>No, I did not initiate this (Block Immediately)</span>
                </button>
              </div>

            </div>
          </div>
        )}

        {/* STEP 2A: CUSTOMER DENIED -> BLOCKED IMMEDIATELY & FRAUD ALERT TRIGGERED */}
        {step === 'DENIED_BLOCKED' && (
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-700 mx-auto flex items-center justify-center border border-red-200">
              <ShieldAlert className="w-7 h-7 text-red-600" />
            </div>

            <div className="space-y-1">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 border border-red-200 text-[10px] font-bold uppercase tracking-wider">
                Threat Neutralized
              </span>
              <h3 className="text-base font-extrabold text-slate-900">
                Transaction Blocked Immediately
              </h3>
              <p className="text-xs text-slate-500">
                You denied initiating this transaction.
              </p>
            </div>

            <div className="p-4 bg-red-50/80 border border-red-200 rounded-2xl text-left space-y-2 text-xs text-red-950">
              <div className="flex items-center space-x-2">
                <Lock className="w-4 h-4 text-red-600 flex-shrink-0" />
                <span className="font-bold">Fraud Alert Process Triggered:</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-slate-700 text-[11px]">
                <li>Attempted transfer of {formatINR(numAmount)} to {beneficiary} has been terminated.</li>
                <li>Zero money was transferred or debited from your balance.</li>
                <li>An urgent security incident ticket was submitted to the Fraud Monitoring Desk.</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs cursor-pointer shadow-md"
            >
              Close &amp; Return to Dashboard
            </button>
          </div>
        )}

        {/* STEP 2B: CUSTOMER CONFIRMED -> HELD / BLOCKED PENDING SECURITY REVIEW */}
        {/* MANDATORY RULE: Customer confirmation alone must not bypass high-risk security controls! */}
        {step === 'CONFIRMED_HELD' && (
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 mx-auto flex items-center justify-center border border-amber-300">
              <Lock className="w-7 h-7 text-amber-700" />
            </div>

            <div className="space-y-1">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold uppercase tracking-wider">
                Held Pending Manual Review
              </span>
              <h3 className="text-base font-extrabold text-slate-900">
                Transaction Blocked Pending Security Review
              </h3>
              <p className="text-xs text-slate-500">
                Customer confirmation has been logged.
              </p>
            </div>

            <div className="p-4 bg-amber-50/90 border border-amber-200 rounded-2xl text-left space-y-2.5 text-xs text-amber-950">
              <div className="flex items-center space-x-2">
                <AlertOctagon className="w-4 h-4 text-amber-800 flex-shrink-0" />
                <span className="font-bold">High-Risk Security Protocol Enforced:</span>
              </div>
              <p className="text-slate-700 text-[11px] leading-relaxed">
                Customer confirmation alone cannot bypass high-risk security controls. Because this transaction was flagged with severe risk anomalies, money has <strong>NOT</strong> been transferred automatically.
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-700 text-[11px]">
                <li><strong>Status:</strong> Blocked pending authorized manual review.</li>
                <li><strong>Account Impact:</strong> No money debited from your savings balance.</li>
                <li><strong>Next Steps:</strong> An IndusInd Fraud &amp; Risk Officer will review this request or contact you for enhanced verification.</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 bg-[#85142a] hover:bg-[#670f21] text-white font-bold rounded-xl text-xs cursor-pointer shadow-md"
            >
              Acknowledge &amp; Return to Dashboard
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
