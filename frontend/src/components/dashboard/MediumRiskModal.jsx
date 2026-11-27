import React, { useState, useEffect } from 'react';
import { ShieldAlert, AlertTriangle, Smartphone, Lock, X, Check, ArrowRight } from 'lucide-react';
import { formatINR, toTitleCase } from '../../utils/formatters';
import { api } from '../../services/api';

/**
 * MediumRiskModal - Risk-Based Transaction Flow (MEDIUM RISK)
 * Rules:
 * - Pause the transaction before transferring money.
 * - Display the transaction amount, beneficiary details, and a warning that additional verification is required.
 * - Ask: "Did you initiate this transaction?"
 * - Provide two options: "Yes, it was me" and "No, I did not initiate this."
 * - If customer confirms, perform required additional authentication (OTP) before proceeding.
 * - If customer denies, block transfer and trigger configured fraud alert process.
 */
export default function MediumRiskModal({
  isOpen,
  onClose,
  payload = {},
  preCheck = {},
  notifStatus = 'UP',
  deliveryStatus = null,
  onConfirmWithOtp,
  onDeny
}) {
  const [step, setStep] = useState('CONFIRM_INITIATION'); // 'CONFIRM_INITIATION' | 'ENTER_OTP' | 'DENIED_BLOCKED'
  const [otp, setOtp] = useState('');
  const [demoOtp, setDemoOtp] = useState('123456');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setStep('CONFIRM_INITIATION');
      setOtp('');
      setErrorMsg('');
      setIsSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const numAmount = parseFloat(payload.amount) || 0;
  const beneficiary = payload.receiverName || payload.accountNumber || 'Beneficiary';
  const account = payload.accountNumber || 'N/A';

  // Handler: Customer confirms "Yes, it was me" -> Dispatch OTP & prompt entry
  const handleInitiatedYes = async () => {
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      const res = await api.sendTransactionOtp();
      if (res?.demoOtp) {
        setDemoOtp(res.demoOtp);
      }
    } catch {
      setDemoOtp('123456');
    } finally {
      setIsSubmitting(false);
      setStep('ENTER_OTP');
    }
  };

  // Handler: Customer denies "No, I did not initiate this" -> Block transfer immediately & trigger fraud alert
  const handleInitiatedNo = async () => {
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      if (onDeny) {
        await onDeny();
      }
      setStep('DENIED_BLOCKED');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit fraud alert.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handler: Submit OTP for verified execution
  const handleVerifyOtpSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!otp || otp.trim().length < 4) {
      setErrorMsg('Please enter the verification code sent to your phone.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    try {
      await onConfirmWithOtp(otp.trim());
      // onConfirmWithOtp handles closing modal on success
    } catch (err) {
      setErrorMsg(err.message || 'OTP verification failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="medium-risk-title"
    >
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-amber-200 animate-in zoom-in-95">

        {/* STEP 1: CUSTOMER CONFIRMATION SCREEN */}
        {step === 'CONFIRM_INITIATION' && (
          <div>
            {/* Header */}
            <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-amber-800 text-white p-5 sm:p-6 relative">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center border border-white/30">
                    <AlertTriangle className="w-5 h-5 text-amber-200" />
                  </div>
                  <h2 id="medium-risk-title" className="text-base font-bold text-white tracking-tight">
                    Additional Verification Required
                  </h2>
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

              <p className="text-xs text-amber-100/90 mt-2">
                A security pause has been placed on this transaction. Additional verification is required before any money is transferred.
              </p>
            </div>

            {/* Content Body */}
            <div className="p-5 sm:p-6 space-y-4">
              {/* Transaction Summary Card */}
              <div className="bg-amber-50/70 border border-amber-200/90 rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-amber-800 font-medium">Transaction Amount:</span>
                  <span className="text-base font-extrabold text-amber-950 font-mono">
                    {formatINR(numAmount)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-amber-200/60">
                  <span className="text-amber-800 font-medium">Beneficiary:</span>
                  <span className="font-bold text-slate-800">{toTitleCase(beneficiary)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-amber-800 font-medium">Account / VPA:</span>
                  <span className="font-mono text-slate-700 font-semibold">{account}</span>
                </div>
              </div>

              {/* Security Warning Notice */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-600 text-[12px] flex items-start space-x-2">
                <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <span>
                  Our neural fraud model flagged behavioral variance. Transfer is paused pending your direct confirmation and one-time authentication.
                </span>
              </div>

              {(notifStatus === 'DOWN' || deliveryStatus?.serviceHealth === 'DOWN' || (deliveryStatus?.pendingRetries?.length || 0) > 0) && (
                <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-rose-900 text-[11px] leading-relaxed">
                  <strong>Notification Service (8082) is Down:</strong> External SMS/Email dispatch failed and will <strong>auto-retry in {deliveryStatus?.pendingRetries?.[0]?.secondsUntilNextRetry ?? 10}s</strong>. Fallback In-App 2FA verification remains active.
                </div>
              )}

              {/* Mandatory Prompt */}
              <div className="text-center pt-1">
                <p className="text-sm font-bold text-slate-900 tracking-tight">
                  Did you initiate this transaction?
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Select an option below to proceed or safeguard your funds.
                </p>
              </div>

              {errorMsg && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-medium">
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
                  <span>Yes, it was me (Proceed to OTP)</span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleInitiatedNo}
                  className="w-full py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold rounded-xl text-xs border border-rose-200 transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                  <span>No, I did not initiate this (Block Transfer)</span>
                </button>
              </div>

            </div>
          </div>
        )}

        {/* STEP 2: ADDITIONAL AUTHENTICATION (OTP) */}
        {step === 'ENTER_OTP' && (
          <div>
            {/* Header */}
            <div className="bg-gradient-to-r from-[#591024] via-[#85142a] to-[#670f21] text-white p-5 sm:p-6 relative">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center border border-white/30">
                    <Smartphone className="w-5 h-5 text-[#cfa052]" />
                  </div>
                  <h2 className="text-base font-bold text-white tracking-tight">
                    Additional Authentication (2FA)
                  </h2>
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
              <p className="text-xs text-rose-200/90 mt-2">
                Customer confirmation recorded. Please verify the 6-digit OTP code to complete transfer of {formatINR(numAmount)}.
              </p>
            </div>

            {/* OTP Form Body */}
            <form onSubmit={handleVerifyOtpSubmit} className="p-5 sm:p-6 space-y-4">
              <div className="text-center space-y-1">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Verification Code (OTP)
                </span>
                <p className="text-xs text-slate-600">
                  Dispatched to registered mobile &amp; email
                </p>
                {demoOtp && (
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-mono">
                    Demo Code: <strong className="text-slate-900">{demoOtp}</strong>
                  </span>
                )}
              </div>

              {/* OTP Input */}
              <div className="max-w-[200px] mx-auto">
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="• • • • • •"
                  className="w-full text-center tracking-[0.4em] font-mono font-extrabold text-2xl py-2.5 px-3 rounded-xl border border-slate-300 focus:border-[#85142a] focus:ring-2 focus:ring-rose-900/20 outline-none text-slate-900"
                  autoFocus
                />
              </div>

              {errorMsg && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-medium text-center">
                  {errorMsg}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center space-x-2 pt-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setStep('CONFIRM_INITIATION')}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || otp.length < 4}
                  className="flex-2 py-2.5 bg-[#85142a] hover:bg-[#670f21] text-white font-bold rounded-xl text-xs shadow-md shadow-rose-900/20 transition-all flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span className="flex items-center space-x-1">
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Verifying...</span>
                    </span>
                  ) : (
                    <>
                      <span>Verify &amp; Complete Transfer</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* STEP 3: CUSTOMER DENIED -> BLOCKED CONFIRMATION */}
        {step === 'DENIED_BLOCKED' && (
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-700 mx-auto flex items-center justify-center border border-rose-200">
              <ShieldAlert className="w-7 h-7 text-rose-600" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-slate-900">
                Transfer Blocked Immediately
              </h3>
              <p className="text-xs text-slate-500">
                You reported that you did not initiate this transaction.
              </p>
            </div>

            <div className="p-3.5 bg-rose-50 border border-rose-200/80 rounded-2xl text-left space-y-2 text-xs text-rose-900">
              <div className="flex items-center space-x-2">
                <Lock className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span className="font-semibold">Security Action Executed:</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-slate-700 text-[11px]">
                <li>Payment of {formatINR(numAmount)} to {beneficiary} was cancelled immediately.</li>
                <li>Zero money was debited from your account.</li>
                <li>An urgent fraud incident alert was dispatched to IndusInd Fraud Prevention Division.</li>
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

      </div>
    </div>
  );
}
