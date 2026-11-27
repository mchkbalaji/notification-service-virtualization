import React, { useState, useEffect } from 'react';
import { 
  User, 
  Smartphone, 
  Mail, 
  Lock, 
  ArrowRight, 
  ArrowLeft, 
  ShieldCheck, 
  AlertCircle, 
  CheckCircle2, 
  RefreshCw, 
  Copy, 
  Check, 
  Eye, 
  EyeOff,
  Sparkles,
  Building2,
  KeyRound,
  FileCheck
} from 'lucide-react';
import { api } from '../services/api';
import AuthLayout from './auth/AuthLayout';
import OtpInput from './common/OtpInput';
import ActionButton from './common/ActionButton';

export default function Register({ 
  onNavigateLogin, 
  onNavigateAdmin 
}) {
  const [step, setStep] = useState(1); // 1: Details | 2: Verify OTP | 3: Password & Terms | 4: Success
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [duplicateNotice, setDuplicateNotice] = useState(null);

  // Step 1: Personal Details
  const [formData, setFormData] = useState({
    name: '',
    mobileNumber: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreedTerms: false
  });
  const [fieldErrors, setFieldErrors] = useState({});

  // Step 2: OTP State
  const [otp, setOtp] = useState('');
  const [resendTimer, setResendTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [demoOtp, setDemoOtp] = useState('');

  // Step 3: Password Security & Visibility
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Step 4: Success Results
  const [createdAccount, setCreatedAccount] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');

  // 30s Countdown timer for Step 2 OTP resend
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

  // Password strength calculation
  const getPasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, label: 'Empty', color: 'bg-slate-200' };
    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score += 1;
    if (/\d/.test(pwd)) score += 1;
    if (/[^a-zA-Z0-9]/.test(pwd)) score += 1;

    switch (score) {
      case 1:
        return { score: 1, label: 'Weak', color: 'bg-red-500', text: 'text-red-600' };
      case 2:
        return { score: 2, label: 'Fair', color: 'bg-amber-500', text: 'text-amber-600' };
      case 3:
        return { score: 3, label: 'Good', color: 'bg-blue-500', text: 'text-blue-600' };
      case 4:
        return { score: 4, label: 'Strong', color: 'bg-emerald-600', text: 'text-emerald-600' };
      default:
        return { score: 0, label: 'Very Weak', color: 'bg-red-400', text: 'text-red-500' };
    }
  };

  const strength = getPasswordStrength(formData.password);

  // STEP 1: Details Validation & Duplicate Check
  const handleStep1Submit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setGeneralError('');
    setDuplicateNotice(null);
    const errors = {};

    const cleanName = formData.name.trim();
    if (!cleanName || cleanName.length < 2) {
      errors.name = 'Please enter your full name as printed on official ID.';
    }

    const cleanMobile = formData.mobileNumber.replace(/\D/g, '').slice(-10);
    if (!cleanMobile || cleanMobile.length !== 10 || !/^[6-9]\d{9}$/.test(cleanMobile)) {
      errors.mobileNumber = 'Please enter a valid 10-digit Indian mobile number.';
    }

    const cleanEmail = formData.email.trim();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      // 1. Duplicate check with backend
      const dupCheck = await api.checkDuplicate(cleanMobile, cleanEmail);
      if (dupCheck.exists) {
        setDuplicateNotice(dupCheck.message || 'An account already exists with these details. Sign in instead.');
        setLoading(false);
        return;
      }

      // 2. Dispatch OTP to mobile and email
      const otpRes = await api.sendRegistrationOtp(cleanName, cleanMobile, cleanEmail);
      if (otpRes.demoOtp) {
        setDemoOtp(otpRes.demoOtp);
      }

      setStep(2);
      setResendTimer(30);
      setCanResend(false);
    } catch (err) {
      setGeneralError(err.message || 'Unable to proceed with registration. Please verify details.');
    } finally {
      setLoading(false);
    }
  };

  // STEP 2: Verify OTP
  const handleStep2Submit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setGeneralError('');

    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 6) {
      setGeneralError('Please enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    try {
      const cleanMobile = formData.mobileNumber.replace(/\D/g, '').slice(-10);
      await api.verifyRegistrationOtp(cleanMobile, cleanOtp);
      setStep(3);
    } catch (err) {
      setGeneralError(err.message || 'Invalid or expired OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP in Step 2
  const handleResendOtp = async () => {
    if (!canResend) return;
    setGeneralError('');
    setLoading(true);
    try {
      const cleanMobile = formData.mobileNumber.replace(/\D/g, '').slice(-10);
      const res = await api.sendRegistrationOtp(formData.name.trim(), cleanMobile, formData.email.trim());
      if (res.demoOtp) setDemoOtp(res.demoOtp);
      setResendTimer(30);
      setCanResend(false);
    } catch (err) {
      setGeneralError(err.message || 'Failed to resend code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // STEP 3: Complete Account Activation
  const handleStep3Submit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setGeneralError('');
    const errors = {};

    if (!formData.password || formData.password.length < 6) {
      errors.password = 'Password must be at least 6 characters long.';
    }

    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    if (!formData.agreedTerms) {
      errors.agreedTerms = 'You must agree to the Terms & Conditions and Privacy Policy.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const cleanMobile = formData.mobileNumber.replace(/\D/g, '').slice(-10);
      const result = await api.registerDigitalAccount({
        name: formData.name.trim(),
        mobileNumber: cleanMobile,
        email: formData.email.trim(),
        password: formData.password,
        otp: otp.trim()
      });

      setCreatedAccount(result);
      setStep(4);
    } catch (err) {
      setGeneralError(err.message || 'Account activation failed. Please verify your details.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (key, text) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 2000);
  };

  return (
    <AuthLayout
      heroTitle="Open your IndusInd Digital Account in minutes"
      heroSubtitle="Join India's premier digital banking network with zero account opening fees, instant UPI setup, and exclusive Pioneer wealth privileges."
      formTitle={
        step === 4 
          ? 'Digital Account Activated!' 
          : 'Open a Digital Account'
      }
      formSubtitle={
        step === 1 ? 'Step 1 of 3: Provide your personal details' :
        step === 2 ? 'Step 2 of 3: Authenticate your mobile and email' :
        step === 3 ? 'Step 3 of 3: Set your security credentials' :
        'Your IndusInd digital savings account is ready to use'
      }
      stepBadge={step <= 3 ? `Step ${step} of 3` : null}
      onNavigateAdmin={onNavigateAdmin}
      activePage="register"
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

        {/* Duplicate Account Detected Notice */}
        {duplicateNotice && (
          <div 
            className="p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-2 text-xs text-amber-950 animate-in fade-in"
            role="alert"
          >
            <div className="flex items-center space-x-2 font-bold text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-700" />
              <span>Account Already Exists</span>
            </div>
            <p className="leading-relaxed">{duplicateNotice}</p>
            <div className="pt-1">
              <button
                type="button"
                onClick={onNavigateLogin}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-[#85142a] text-white rounded-lg font-bold text-xs hover:bg-[#670f21] transition-colors cursor-pointer"
              >
                <span>Sign in instead</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* ==================== STEP 1: PERSONAL DETAILS ==================== */}
        {step === 1 && (
          <form onSubmit={handleStep1Submit} className="space-y-4">
            
            {/* Full Name */}
            <div className="space-y-1">
              <label htmlFor="regName" className="block text-xs font-bold text-slate-700">
                Full Name (as per Aadhaar / PAN)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  id="regName"
                  type="text"
                  placeholder="e.g. Aarav Sharma"
                  value={formData.name}
                  onChange={(e) => {
                    setFormData({ ...formData, name: e.target.value });
                    if (fieldErrors.name) setFieldErrors({ ...fieldErrors, name: '' });
                  }}
                  disabled={loading}
                  className={`
                    w-full pl-10 pr-4 py-2.5 bg-slate-50 border text-xs sm:text-sm rounded-xl font-medium text-slate-900 transition-all
                    focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#85142a]/30 focus:border-[#85142a]
                    ${fieldErrors.name ? 'border-red-400 bg-red-50/30' : 'border-slate-300 hover:border-slate-400'}
                  `}
                />
              </div>
              {fieldErrors.name && (
                <p className="text-[11px] font-semibold text-red-600 flex items-center space-x-1">
                  <AlertCircle className="w-3 h-3" />
                  <span>{fieldErrors.name}</span>
                </p>
              )}
            </div>

            {/* Mobile Number */}
            <div className="space-y-1">
              <label htmlFor="regMobile" className="block text-xs font-bold text-slate-700">
                Mobile Number (+91)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">
                  +91
                </span>
                <input
                  id="regMobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="9820010001"
                  value={formData.mobileNumber}
                  onChange={(e) => {
                    setFormData({ ...formData, mobileNumber: e.target.value.replace(/\D/g, '') });
                    if (fieldErrors.mobileNumber) setFieldErrors({ ...fieldErrors, mobileNumber: '' });
                  }}
                  disabled={loading}
                  className={`
                    w-full pl-12 pr-4 py-2.5 bg-slate-50 border text-xs sm:text-sm rounded-xl font-mono font-bold text-slate-900 transition-all
                    focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#85142a]/30 focus:border-[#85142a]
                    ${fieldErrors.mobileNumber ? 'border-red-400 bg-red-50/30' : 'border-slate-300 hover:border-slate-400'}
                  `}
                />
              </div>
              {fieldErrors.mobileNumber && (
                <p className="text-[11px] font-semibold text-red-600 flex items-center space-x-1">
                  <AlertCircle className="w-3 h-3" />
                  <span>{fieldErrors.mobileNumber}</span>
                </p>
              )}
            </div>

            {/* Email Address */}
            <div className="space-y-1">
              <label htmlFor="regEmail" className="block text-xs font-bold text-slate-700">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="regEmail"
                  type="email"
                  placeholder="name@domain.com"
                  value={formData.email}
                  onChange={(e) => {
                    setFormData({ ...formData, email: e.target.value });
                    if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: '' });
                  }}
                  disabled={loading}
                  className={`
                    w-full pl-10 pr-4 py-2.5 bg-slate-50 border text-xs sm:text-sm rounded-xl font-medium text-slate-900 transition-all
                    focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#85142a]/30 focus:border-[#85142a]
                    ${fieldErrors.email ? 'border-red-400 bg-red-50/30' : 'border-slate-300 hover:border-slate-400'}
                  `}
                />
              </div>
              {fieldErrors.email && (
                <p className="text-[11px] font-semibold text-red-600 flex items-center space-x-1">
                  <AlertCircle className="w-3 h-3" />
                  <span>{fieldErrors.email}</span>
                </p>
              )}
            </div>

            {/* Continue Button */}
            <div className="pt-2">
              <ActionButton
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={loading}
                icon={ArrowRight}
                iconPosition="right"
              >
                Continue to Verification
              </ActionButton>
            </div>

            {/* Footer link to Login */}
            <div className="text-center pt-2 border-t border-slate-100">
              <span className="text-xs text-slate-600">Already have an account? </span>
              <button
                type="button"
                onClick={onNavigateLogin}
                className="text-xs font-bold text-[#85142a] hover:text-[#500a18] hover:underline underline-offset-2 transition-colors cursor-pointer"
              >
                Sign in
              </button>
            </div>

          </form>
        )}

        {/* ==================== STEP 2: OTP VERIFICATION ==================== */}
        {step === 2 && (
          <form onSubmit={handleStep2Submit} className="space-y-4">
            
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
              <div>
                <span>OTP dispatched to registered mobile: </span>
                <strong className="font-mono text-slate-900">+91 ••••• •{formData.mobileNumber.slice(-4)}</strong>
              </div>
              <div>
                <span>and email: </span>
                <strong className="font-mono text-slate-900">{formData.email}</strong>
              </div>
            </div>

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

            {/* Demo auto-fill banner */}
            {demoOtp && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs flex items-center justify-between">
                <span className="text-amber-900">
                  Demo Test OTP: <strong className="font-mono font-black">{demoOtp}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setOtp(demoOtp)}
                  className="text-[11px] font-bold text-amber-900 underline cursor-pointer"
                >
                  Auto-fill
                </button>
              </div>
            )}

            {/* Back & Verify Buttons */}
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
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
                  icon={CheckCircle2}
                >
                  Verify &amp; Continue
                </ActionButton>
              </div>
            </div>

            <div className="text-center pt-2 border-t border-slate-100">
              <span className="text-xs text-slate-600">Already a customer? </span>
              <button
                type="button"
                onClick={onNavigateLogin}
                className="text-xs font-bold text-[#85142a] hover:underline"
              >
                Sign in
              </button>
            </div>

          </form>
        )}

        {/* ==================== STEP 3: SECURE YOUR ACCOUNT ==================== */}
        {step === 3 && (
          <form onSubmit={handleStep3Submit} className="space-y-4">
            
            {/* Create Password */}
            <div className="space-y-1">
              <label htmlFor="regPassword" className="block text-xs font-bold text-slate-700">
                Create NetBanking Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="regPassword"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Min 8 characters with letters & numbers"
                  value={formData.password}
                  onChange={(e) => {
                    setFormData({ ...formData, password: e.target.value });
                    if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: '' });
                  }}
                  disabled={loading}
                  className={`
                    w-full pl-10 pr-10 py-2.5 bg-slate-50 border text-xs sm:text-sm rounded-xl font-mono text-slate-900 transition-all
                    focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#85142a]/30 focus:border-[#85142a]
                    ${fieldErrors.password ? 'border-red-400 bg-red-50/30' : 'border-slate-300 hover:border-slate-400'}
                  `}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password Strength Meter */}
              {formData.password && (
                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Password Strength:</span>
                    <span className={`font-bold ${strength.text}`}>{strength.label}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 h-1.5">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`rounded-full transition-colors ${
                          i <= strength.score ? strength.color : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {fieldErrors.password && (
                <p className="text-[11px] font-semibold text-red-600">{fieldErrors.password}</p>
              )}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1">
              <label htmlFor="regConfirmPassword" className="block text-xs font-bold text-slate-700">
                Confirm NetBanking Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="regConfirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Re-enter password"
                  value={formData.confirmPassword}
                  onChange={(e) => {
                    setFormData({ ...formData, confirmPassword: e.target.value });
                    if (fieldErrors.confirmPassword) setFieldErrors({ ...fieldErrors, confirmPassword: '' });
                  }}
                  disabled={loading}
                  className={`
                    w-full pl-10 pr-10 py-2.5 bg-slate-50 border text-xs sm:text-sm rounded-xl font-mono text-slate-900 transition-all
                    focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#85142a]/30 focus:border-[#85142a]
                    ${fieldErrors.confirmPassword ? 'border-red-400 bg-red-50/30' : 'border-slate-300 hover:border-slate-400'}
                  `}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {formData.confirmPassword && formData.password === formData.confirmPassword && (
                <p className="text-[11px] text-emerald-600 font-semibold flex items-center space-x-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>Passwords match</span>
                </p>
              )}
              {fieldErrors.confirmPassword && (
                <p className="text-[11px] font-semibold text-red-600">{fieldErrors.confirmPassword}</p>
              )}
            </div>

            {/* Required Terms Checkbox */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <label className="flex items-start space-x-2.5 cursor-pointer text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={formData.agreedTerms}
                  onChange={(e) => {
                    setFormData({ ...formData, agreedTerms: e.target.checked });
                    if (fieldErrors.agreedTerms) setFieldErrors({ ...fieldErrors, agreedTerms: '' });
                  }}
                  className="mt-0.5 w-4 h-4 rounded text-[#85142a] focus:ring-[#85142a] cursor-pointer"
                />
                <span className="leading-relaxed">
                  I agree to the <a href="#terms" className="text-[#85142a] font-bold underline">Terms &amp; Conditions</a>, DICGC deposit protection regulations, and <a href="#privacy" className="text-[#85142a] font-bold underline">Privacy Policy</a> of IndusInd Bank.
                </span>
              </label>
              {fieldErrors.agreedTerms && (
                <p className="text-[11px] font-semibold text-red-600 mt-1">{fieldErrors.agreedTerms}</p>
              )}
            </div>

            {/* Back & Submit Buttons */}
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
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
                  disabled={!formData.agreedTerms || !formData.password}
                  icon={ShieldCheck}
                >
                  Activate Digital Account
                </ActionButton>
              </div>
            </div>

            <div className="text-center pt-2 border-t border-slate-100">
              <span className="text-xs text-slate-600">Already a customer? </span>
              <button
                type="button"
                onClick={onNavigateLogin}
                className="text-xs font-bold text-[#85142a] hover:underline"
              >
                Sign in
              </button>
            </div>

          </form>
        )}

        {/* ==================== STEP 4: SUCCESS CONFIRMATION SCREEN ==================== */}
        {step === 4 && createdAccount && (
          <div className="space-y-5 text-center animate-in zoom-in-95 duration-200">
            
            {/* Celebration Icon */}
            <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-800 mx-auto flex items-center justify-center shadow-inner">
              <CheckCircle2 className="w-9 h-9 text-emerald-600" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-black text-slate-900 tracking-tight">
                Welcome to IndusInd Bank, {createdAccount.name}!
              </h3>
              <p className="text-xs text-slate-500">
                Your Pioneer Digital Savings Account has been successfully generated and activated.
              </p>
            </div>

            {/* Credentials Card with Copy Buttons */}
            <div className="bg-gradient-to-br from-slate-50 to-rose-50/40 p-5 rounded-2xl border-2 border-emerald-300 text-left space-y-3.5 shadow-sm">
              
              {/* Customer ID */}
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/80">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                    Customer ID (User ID)
                  </span>
                  <span className="font-mono font-black text-base text-[#500a18]">
                    {createdAccount.customerId || 'USR00004'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('cid', createdAccount.customerId || 'USR00004')}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold border border-slate-300 transition-colors flex items-center space-x-1 cursor-pointer"
                >
                  {copiedKey === 'cid' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'cid' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              {/* Account Number */}
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/80">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                    Savings Account Number
                  </span>
                  <span className="font-mono font-black text-base text-slate-900">
                    {createdAccount.accountNumber || 'INDUS100200004'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('acc', createdAccount.accountNumber || 'INDUS100200004')}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold border border-slate-300 transition-colors flex items-center space-x-1 cursor-pointer"
                >
                  {copiedKey === 'acc' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'acc' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              {/* IFSC & Branch */}
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">IFSC Code</span>
                  <span className="font-mono font-bold text-[#85142a]">INDB0000001</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Branch</span>
                  <span className="font-bold text-slate-800">Digital Banking, Mumbai</span>
                </div>
              </div>

            </div>

            <p className="text-[11px] text-slate-400">
              A welcome kit and verification confirmation have been dispatched to your email and mobile.
            </p>

            {/* Go to Login Button */}
            <div className="pt-2">
              <ActionButton
                variant="primary"
                size="lg"
                fullWidth
                onClick={() => onNavigateLogin(createdAccount.customerId)}
                icon={ArrowRight}
                iconPosition="right"
              >
                Go to Login
              </ActionButton>
            </div>

          </div>
        )}

      </div>
    </AuthLayout>
  );
}
