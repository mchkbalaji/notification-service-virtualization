import React, { useState, useEffect } from 'react';
import { 
  Lock, 
  Smartphone, 
  ArrowRight, 
  ShieldCheck, 
  AlertCircle, 
  CheckCircle2, 
  RefreshCw, 
  ChevronDown, 
  ChevronUp, 
  Mail, 
  KeyRound,
  ArrowLeft
} from 'lucide-react';
import { api } from '../services/api';
import AuthLayout from './auth/AuthLayout';
import ForgotIdModal from './auth/ForgotIdModal';
import OtpInput from './common/OtpInput';
import ActionButton from './common/ActionButton';

const SAMPLE_PROFILES = [
  { name: 'Aarav Sharma', id: '9820010001', label: 'Aarav Sharma (9820010001)' },
  { name: 'Priya Patel', id: '9820010002', label: 'Priya Patel (9820010002)' },
  { name: 'Rajesh Kumar', id: '9820010003', label: 'Rajesh Kumar (9820010003)' }
];

export default function Login({ 
  onLoginSuccess, 
  onNavigateRegister, 
  onNavigateAdmin,
  initialIdentifier = ''
}) {
  const [step, setStep] = useState(1);
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [fieldError, setFieldError] = useState('');
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Step 2 OTP State
  const [otp, setOtp] = useState('');
  const [otpChannel, setOtpChannel] = useState('SMS'); // 'SMS' | 'EMAIL'
  const [resendTimer, setResendTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [identifiedCustomer, setIdentifiedCustomer] = useState(null);
  const [maskedTarget, setMaskedTarget] = useState('');
  const [demoOtpCode, setDemoOtpCode] = useState('');
  const [copiedDemo, setCopiedDemo] = useState(false);

  // Recovery Flow Modal
  const [showForgotModal, setShowForgotModal] = useState(false);

  // Dev Demo Mode flag
  const isDemoMode = Boolean(
    import.meta.env.DEV || 
    import.meta.env.VITE_DEMO_MODE === 'true' || 
    import.meta.env.VITE_DEMO_MODE === '1'
  );
  const [demoExpanded, setDemoExpanded] = useState(false);

  // 30s Countdown timer for OTP resend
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

  // Handle identification & continue to Step 2
  const handleIdentifyAndContinue = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setFieldError('');
    setGeneralError('');
    setSuccessMsg('');

    const cleanInput = identifier.trim();
    if (!cleanInput) {
      setFieldError('Please enter your Registered Mobile Number or Customer ID.');
      return;
    }

    const digitsOnly = cleanInput.replace(/\D/g, '');
    const isMobileFormat = digitsOnly.length >= 10;
    const isUserIdFormat = /^USR\d+/i.test(cleanInput) || cleanInput.length >= 4;

    if (!isMobileFormat && !isUserIdFormat) {
      setFieldError('Please enter a valid 10-digit mobile number or Customer ID (e.g. USR00001).');
      return;
    }

    setLoading(true);

    try {
      // 1. Identify customer
      const customer = await api.identifyCustomer(cleanInput);
      setIdentifiedCustomer(customer);

      const resolvedName = customer.name || 'Valued Customer';
      const resolvedMobile = customer.mobileNumber || digitsOnly;
      const resolvedEmail = customer.email || '';

      // 2. Dispatch OTP
      const loginRes = await api.mobileLogin(resolvedName, resolvedMobile, resolvedEmail);

      const targetMask = otpChannel === 'EMAIL' 
        ? (customer.maskedEmail || resolvedEmail) 
        : (customer.maskedMobile || resolvedMobile);
      setMaskedTarget(targetMask);

      if (loginRes.demoOtp) {
        setDemoOtpCode(loginRes.demoOtp);
      }

      setStep(2);
      setResendTimer(30);
      setCanResend(false);
      setSuccessMsg(`Verification code dispatched to your registered ${otpChannel === 'EMAIL' ? 'email' : 'mobile'}.`);
    } catch (err) {
      setGeneralError(err.message || 'Unable to identify customer. If you are new to IndusInd, please Open a Digital Account.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOtp = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setGeneralError('');
    setSuccessMsg('');

    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 6) {
      setGeneralError('Please enter the full 6-digit verification code.');
      return;
    }

    setLoading(true);

    try {
      const customerName = identifiedCustomer?.name || 'Valued Customer';
      const customerMobile = identifiedCustomer?.mobileNumber || identifier;
      const customerEmail = identifiedCustomer?.email || '';

      const res = await api.verifyOtp(customerName, customerMobile, cleanOtp, customerEmail);
      setSuccessMsg(`Identity verified! Welcome to IndusNet, ${res.name || customerName}.`);

      setTimeout(() => {
        onLoginSuccess(res);
      }, 400);
    } catch (err) {
      setGeneralError(err.message || 'Invalid or expired OTP. Please verify the code or request a new one.');
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (!canResend) return;
    setGeneralError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const customerName = identifiedCustomer?.name || 'Valued Customer';
      const customerMobile = identifiedCustomer?.mobileNumber || identifier;
      const customerEmail = identifiedCustomer?.email || '';

      const loginRes = await api.mobileLogin(customerName, customerMobile, customerEmail);
      if (loginRes.demoOtp) {
        setDemoOtpCode(loginRes.demoOtp);
      }

      setResendTimer(30);
      setCanResend(false);
      setSuccessMsg(`A fresh verification code has been dispatched via ${otpChannel}.`);
    } catch (err) {
      setGeneralError(err.message || 'Failed to resend OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemo = (prof) => {
    setIdentifier(prof.id);
    setFieldError('');
    setGeneralError('');
  };

  return (
    <AuthLayout
      heroTitle="Welcome to IndusNet Digital Banking"
      heroSubtitle="Experience seamless real-time transfers, multi-app UPI routing, and 24x7 AI-protected transactions."
      formTitle={step === 1 ? 'Customer Sign In' : 'Two-Factor Verification'}
      formSubtitle={step === 1 
        ? 'Sign in to access your accounts, statements and cards' 
        : `Enter the 6-digit verification code sent to your registered ${otpChannel === 'EMAIL' ? 'Email' : 'Mobile'}`
      }
      stepBadge={`Step ${step} of 2`}
      onNavigateAdmin={onNavigateAdmin}
      activePage="login"
    >
      <div className="space-y-5">
        
        {/* Global Error Banner */}
        {generalError && (
          <div 
            className="p-3.5 rounded-2xl bg-red-50 border border-red-200 flex items-start space-x-2.5 text-xs text-red-900 animate-in fade-in"
            role="alert"
          >
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
            <span className="leading-relaxed">{generalError}</span>
          </div>
        )}

        {/* Global Success Banner */}
        {successMsg && (
          <div 
            className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start space-x-2.5 text-xs text-emerald-900 animate-in fade-in"
            role="status"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            <span className="leading-relaxed">{successMsg}</span>
          </div>
        )}

        {/* ==================== STEP 1: SINGLE IDENTIFIER FIELD ==================== */}
        {step === 1 && (
          <form onSubmit={handleIdentifyAndContinue} className="space-y-4">
            
            <div className="space-y-1.5">
              <label 
                htmlFor="identifier"
                className="block text-xs font-bold text-slate-800"
              >
                Registered Mobile Number or Customer ID
              </label>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Smartphone className="w-4 h-4" />
                </div>
                
                <input
                  id="identifier"
                  name="identifier"
                  type="text"
                  autoComplete="tel username"
                  inputMode="numeric"
                  placeholder="e.g. 9820010001 or USR00001"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (fieldError) setFieldError('');
                  }}
                  disabled={loading}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError ? 'identifier-error' : undefined}
                  className={`
                    w-full pl-10 pr-4 py-3 bg-slate-50 border text-xs sm:text-sm rounded-xl font-medium font-mono text-slate-900 transition-all
                    focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#85142a]/30 focus:border-[#85142a]
                    ${fieldError ? 'border-red-400 bg-red-50/30' : 'border-slate-300 hover:border-slate-400'}
                  `}
                />
              </div>

              {fieldError && (
                <p id="identifier-error" className="text-[11px] font-semibold text-red-600 flex items-center space-x-1 mt-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{fieldError}</span>
                </p>
              )}
            </div>

            {/* Forgot Customer ID Recovery Link */}
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-slate-500 hover:text-[#85142a] font-semibold cursor-pointer underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a] rounded"
              >
                Forgot Customer ID?
              </button>
              <span className="text-slate-400 text-[11px]">Instant SMS OTP</span>
            </div>

            {/* Continue Button */}
            <ActionButton
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
              icon={ArrowRight}
              iconPosition="right"
            >
              Continue
            </ActionButton>

            {/* Prominent Link: New to IndusInd? Open a Digital Account */}
            <div className="pt-2 text-center border-t border-slate-100">
              <span className="text-xs text-slate-600">New to IndusInd? </span>
              <button
                type="button"
                onClick={onNavigateRegister}
                className="text-xs font-bold text-[#85142a] hover:text-[#500a18] hover:underline underline-offset-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a] rounded p-0.5"
              >
                Open a Digital Account
              </button>
            </div>

          </form>
        )}

        {/* ==================== STEP 2: OTP VERIFICATION ==================== */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            
            {/* Channel Selection Toggle (SMS / Email) */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                Verification Channel
              </span>
              <div 
                className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl"
                role="radiogroup"
                aria-label="OTP dispatch channel"
              >
                <button
                  type="button"
                  onClick={() => {
                    setOtpChannel('SMS');
                    setMaskedTarget(identifiedCustomer?.maskedMobile || 'Mobile');
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                    otpChannel === 'SMS' 
                      ? 'bg-white text-[#85142a] shadow-xs font-black' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  role="radio"
                  aria-checked={otpChannel === 'SMS'}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Send via SMS</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOtpChannel('EMAIL');
                    setMaskedTarget(identifiedCustomer?.maskedEmail || 'Email');
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                    otpChannel === 'EMAIL' 
                      ? 'bg-white text-[#85142a] shadow-xs font-black' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  role="radio"
                  aria-checked={otpChannel === 'EMAIL'}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Send via Email</span>
                </button>
              </div>
            </div>

            {/* Destination Info & Change Number */}
            <div className="flex items-center justify-between text-xs text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
              <div className="flex items-center space-x-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-600" />
                <span>Sent to: <strong className="text-slate-800 font-mono">{maskedTarget}</strong></span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setOtp('');
                  setGeneralError('');
                }}
                className="text-[#85142a] font-bold hover:underline cursor-pointer"
              >
                Change
              </button>
            </div>

            {/* 6-Digit Separate Input Boxes */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-800">
                Enter 6-Digit One-Time Password
              </label>

              <OtpInput
                value={otp}
                onChange={setOtp}
                disabled={loading}
                hasError={Boolean(generalError)}
              />
            </div>

            {/* Resend Timer & Action */}
            <div className="flex items-center justify-between text-xs pt-1">
              {canResend ? (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading}
                  className="text-[#85142a] hover:text-[#500a18] font-bold flex items-center space-x-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Resend Verification Code</span>
                </button>
              ) : (
                <span className="text-slate-400 font-medium">
                  Resend code in <strong className="font-mono text-slate-700">{resendTimer}s</strong>
                </span>
              )}

              <span className="text-slate-400 text-[11px]">Valid for 5 mins</span>
            </div>

            {/* Demo Mode Quick Auto-fill */}
            {isDemoMode && demoOtpCode && (
              <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-300/70 text-xs flex items-center justify-between">
                <div className="flex items-center space-x-1.5 text-amber-900">
                  <KeyRound className="w-3.5 h-3.5 text-amber-700" />
                  <span>Demo OTP: <strong className="font-mono font-black">{demoOtpCode}</strong></span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOtp(demoOtpCode);
                    setCopiedDemo(true);
                    setTimeout(() => setCopiedDemo(false), 2000);
                  }}
                  className="text-[11px] font-bold text-amber-900 hover:text-black underline cursor-pointer"
                >
                  {copiedDemo ? 'Filled!' : 'Auto-fill'}
                </button>
              </div>
            )}

            {/* Verify Button */}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setOtp('');
                }}
                className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer flex items-center justify-center"
              >
                <ArrowLeft className="w-4 h-4 mr-1" />
                <span>Back</span>
              </button>

              <div className="flex-1">
                <ActionButton
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={loading}
                  disabled={otp.length !== 6}
                  icon={ShieldCheck}
                >
                  Verify &amp; Sign In
                </ActionButton>
              </div>
            </div>

          </form>
        )}

        {/* Collapsed Demo Accounts (Only rendered if dev / demo flag is active) */}
        {isDemoMode && (
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setDemoExpanded(!demoExpanded)}
              className="w-full flex items-center justify-between text-[11px] font-bold text-slate-500 hover:text-slate-800 p-2 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-expanded={demoExpanded}
            >
              <span className="flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                <span>Demo test accounts (Dev Mode)</span>
              </span>
              {demoExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {demoExpanded && (
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2 animate-in fade-in">
                {SAMPLE_PROFILES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleFillDemo(p)}
                    className="p-2 rounded-xl border border-slate-200 hover:border-[#85142a] bg-white hover:bg-rose-50/50 text-left text-xs transition-all cursor-pointer"
                  >
                    <p className="font-bold text-slate-800 truncate">{p.name}</p>
                    <p className="font-mono text-[10px] text-slate-500">{p.id}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      {/* Forgot ID Recovery Flow Dialog */}
      <ForgotIdModal
        isOpen={showForgotModal}
        onClose={() => setShowForgotModal(false)}
        onApplyCustomerId={(cid) => {
          setIdentifier(cid);
          setFieldError('');
          setGeneralError('');
        }}
      />
    </AuthLayout>
  );
}
