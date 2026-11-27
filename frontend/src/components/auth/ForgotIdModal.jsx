import React, { useState, useEffect } from 'react';
import { 
  X, 
  Smartphone, 
  ShieldCheck, 
  Copy, 
  Check, 
  ArrowRight, 
  AlertCircle, 
  RefreshCw,
  KeyRound,
  CheckCircle2
} from 'lucide-react';
import { api } from '../../services/api';
import OtpInput from '../common/OtpInput';
import ActionButton from '../common/ActionButton';

/**
 * Forgot Customer ID Recovery Flow Modal
 * Step 1: Registered Mobile Number
 * Step 2: 6-Digit OTP verification
 * Step 3: Display recovered Customer ID with copy and auto-fill buttons
 */
export default function ForgotIdModal({
  isOpen,
  onClose,
  onApplyCustomerId
}) {
  const [step, setStep] = useState(1); // 1: Mobile | 2: OTP | 3: Retrieved ID
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [recoveredId, setRecoveredId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [copied, setCopied] = useState(false);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // 30s resend countdown
  useEffect(() => {
    let interval;
    if (step === 2 && resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [step, resendTimer]);

  if (!isOpen) return null;

  // Step 1: Request Recovery OTP
  const handleRequestOtp = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setError('');

    const clean = mobile.replace(/\D/g, '').slice(-10);
    if (clean.length !== 10 || !/^[6-9]\d{9}$/.test(clean)) {
      setError('Please enter a valid 10-digit Indian registered mobile number.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.requestForgotIdOtp(clean);
      setCustomerName(res.name || 'Valued Customer');
      setStep(2);
      setResendTimer(30);
      setCanResend(false);
    } catch (err) {
      setError(err.message || 'Unable to find an account with this mobile number. Please check or open a digital account.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify Recovery OTP
  const handleVerifyOtp = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setError('');

    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 6) {
      setError('Please enter the full 6-digit verification code.');
      return;
    }

    setLoading(true);
    try {
      const cleanMob = mobile.replace(/\D/g, '').slice(-10);
      const res = await api.verifyForgotIdOtp(cleanMob, cleanOtp);
      setRecoveredId(res.customerId);
      setCustomerName(res.name || customerName);
      setStep(3);
    } catch (err) {
      setError(err.message || 'Invalid or expired OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(recoveredId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleUseId = () => {
    if (onApplyCustomerId) {
      onApplyCustomerId(recoveredId);
    }
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="forgot-id-title"
    >
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-4">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-[#85142a] flex items-center justify-center">
              <KeyRound className="w-4 h-4 text-[#85142a]" />
            </div>
            <div>
              <h2 id="forgot-id-title" className="font-extrabold text-sm text-[#500a18]">
                Recover Customer ID
              </h2>
              <span className="text-[10px] text-slate-400 font-medium">Instant SMS Retrieval</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a]"
            aria-label="Close recovery dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-600" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        {/* STEP 1: Enter Mobile */}
        {step === 1 && (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              Enter your registered 10-digit mobile number. We will dispatch a verification code to authenticate your identity.
            </p>

            <div className="space-y-1">
              <label htmlFor="recoveryMobile" className="block text-xs font-bold text-slate-700">
                Registered Mobile Number
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">
                  +91
                </span>
                <input
                  id="recoveryMobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="9820010001"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                  className="w-full pl-12 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-bold focus:ring-2 focus:ring-[#85142a] focus:bg-white focus:outline-none"
                  autoFocus
                />
              </div>
            </div>

            <ActionButton
              type="submit"
              variant="primary"
              fullWidth
              loading={loading}
              icon={ArrowRight}
              iconPosition="right"
            >
              Send Verification OTP
            </ActionButton>
          </form>
        )}

        {/* STEP 2: Verify OTP */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="text-xs text-slate-600 leading-relaxed">
              <span>Enter the 6-digit OTP sent to your registered mobile </span>
              <strong className="font-mono text-slate-900">+91 ••••• •{mobile.slice(-4)}</strong>.
            </div>

            <div className="space-y-2">
              <OtpInput
                value={otp}
                onChange={setOtp}
                disabled={loading}
                hasError={Boolean(error)}
              />
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              {canResend ? (
                <button
                  type="button"
                  onClick={handleRequestOtp}
                  disabled={loading}
                  className="text-[#85142a] hover:text-[#500a18] font-bold flex items-center space-x-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Resend Code</span>
                </button>
              ) : (
                <span className="text-slate-400">
                  Resend code in <strong className="font-mono text-slate-700">{resendTimer}s</strong>
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setOtp('');
                  setError('');
                }}
                className="text-slate-500 hover:text-slate-800 underline"
              >
                Change Number
              </button>
            </div>

            <ActionButton
              type="submit"
              variant="primary"
              fullWidth
              loading={loading}
              disabled={otp.length !== 6}
              icon={ShieldCheck}
            >
              Verify &amp; Retrieve Customer ID
            </ActionButton>
          </form>
        )}

        {/* STEP 3: Retrieved Customer ID Success */}
        {step === 3 && (
          <div className="space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            </div>

            <div className="space-y-1">
              <h3 className="font-bold text-sm text-slate-900">
                Customer ID Recovered
              </h3>
              <p className="text-xs text-slate-500">
                Hello {customerName}, here is your registered Customer ID:
              </p>
            </div>

            {/* Customer ID Display Box with Copy */}
            <div className="p-4 bg-slate-50 rounded-2xl border-2 border-emerald-300 flex items-center justify-between">
              <div className="text-left">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Your Customer ID
                </span>
                <span className="font-mono font-black text-xl text-[#500a18] tracking-wider">
                  {recoveredId}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold border border-slate-300 transition-colors flex items-center space-x-1 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-400">
              An SMS confirmation has also been dispatched to +91 ••••• •{mobile.slice(-4)}.
            </p>

            <div className="flex gap-2 pt-2">
              <ActionButton
                variant="primary"
                fullWidth
                onClick={handleUseId}
              >
                Sign In With This ID
              </ActionButton>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
