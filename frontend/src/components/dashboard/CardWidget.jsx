import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  Lock, 
  Unlock,
  Eye, 
  EyeOff, 
  ShieldCheck, 
  Wifi, 
  ChevronDown, 
  ChevronUp, 
  SlidersHorizontal,
  Loader2,
  AlertTriangle,
  Globe,
  PhoneCall,
  X,
  AlertOctagon,
  CheckCircle2
} from 'lucide-react';
import { formatINR, toTitleCase } from '../../utils/formatters';

/**
 * CardWidget - Realistic Retail Bank Card & Complete Card Controls
 * - 100% Vector CSS/SVG card visual with zero printed artifacts
 * - Synchronized with database source of truth via CardSecurityService
 * - Spinners on active toggles, instant rollback on failure
 * - Freeze confirmation modal, Unfreeze OTP verification modal
 * - International confirmation modal
 * - Disabled & greyed-out controls while frozen with explicit helper text
 * - "Report lost or stolen card" flow
 * - WCAG AA accessible switches (role="switch", aria-checked, 44px targets, live announcements)
 */
export default function CardWidget({
  customerName = 'Valued Customer',
  accountNumber = 'INDUS100200300',
  cardLast4,
  cardNumber,
  cardExpiry = '09/30',
  cardVariant = 'Pioneer RuPay Platinum',
  cvv = '842',
  creditLimit = 200000,
  usedLimit = 42500,
  cardFrozen = false,
  onlineActive = true,
  intlActive = false,
  onUpdateSetting,
  onRequestUnfreezeOtp
}) {
  const [revealCardNumber, setRevealCardNumber] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [showSettings, setShowSettings] = useState(true);

  // Modal Dialogs
  const [showFreezeConfirmModal, setShowFreezeConfirmModal] = useState(false);
  const [showUnfreezeModal, setShowUnfreezeModal] = useState(false);
  const [showIntlConfirmModal, setShowIntlConfirmModal] = useState(false);
  const [showReportLostModal, setShowReportLostModal] = useState(false);

  // Unfreeze OTP State
  const [unfreezeOtp, setUnfreezeOtp] = useState('');
  const [unfreezeError, setUnfreezeError] = useState('');
  const [isRequestingOtp, setIsRequestingOtp] = useState(false);
  const [otpSentNotice, setOtpSentNotice] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [maskedMobile, setMaskedMobile] = useState('');

  // Active Async Action
  const [updatingSetting, setUpdatingSetting] = useState(null); // 'isFrozen' | 'onlineEnabled' | 'internationalEnabled'
  const [screenReaderAnnouncement, setScreenReaderAnnouncement] = useState('');

  // 10-second automatic re-mask timer for card security
  useEffect(() => {
    let timer;
    if (revealCardNumber) {
      setCountdown(10);
      timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setRevealCardNumber(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      setCountdown(0);
    }
    return () => clearInterval(timer);
  }, [revealCardNumber]);

  // Resend OTP Countdown timer
  useEffect(() => {
    let timer;
    if (resendTimer > 0) {
      timer = setInterval(() => {
        setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendTimer]);

  // Derived user data
  const last4 = cardLast4 || (accountNumber ? accountNumber.replace(/\D/g, '').slice(-4) : '0300') || '0300';
  const fullNumber = cardNumber || `4092  8410  9920  ${last4}`;
  const maskedNumber = `••••  ••••  ••••  ${last4}`;
  const titleCaseName = toTitleCase(customerName || 'Valued Customer');
  const upperCaseCardholder = (customerName || 'VALUED CUSTOMER').toUpperCase();

  const availableLimit = Math.max(0, creditLimit - usedLimit);
  const usedPercentage = Math.min(100, Math.round((usedLimit / creditLimit) * 100));

  // Handle Freeze Switch Click
  const handleFreezeToggleClick = async () => {
    if (updatingSetting) return;

    if (!cardFrozen) {
      // Freezing: Show confirmation modal
      setShowFreezeConfirmModal(true);
    } else {
      // Unfreezing: Sensitive action, show OTP modal and dispatch code
      setShowUnfreezeModal(true);
      setUnfreezeOtp('');
      setUnfreezeError('');
      await triggerOtpDispatch();
    }
  };

  const triggerOtpDispatch = async () => {
    if (onRequestUnfreezeOtp && resendTimer === 0) {
      setIsRequestingOtp(true);
      setUnfreezeError('');
      try {
        const res = await onRequestUnfreezeOtp();
        if (res && res.maskedMobile) {
          setMaskedMobile(res.maskedMobile);
        }
        setOtpSentNotice(res?.message || 'Verification code dispatched to mobile and email');
        setResendTimer(30);
      } catch (err) {
        setUnfreezeError(err.message || 'Failed to dispatch verification code');
      } finally {
        setIsRequestingOtp(false);
      }
    }
  };

  // Confirm Freeze Action
  const handleConfirmFreeze = async () => {
    setShowFreezeConfirmModal(false);
    setUpdatingSetting('isFrozen');
    setScreenReaderAnnouncement('Freezing card, please wait...');
    try {
      if (onUpdateSetting) {
        await onUpdateSetting('isFrozen', true);
      }
      setScreenReaderAnnouncement('Card frozen successfully. All payments halted.');
    } catch (err) {
      setScreenReaderAnnouncement(`Failed to freeze card: ${err.message}`);
    } finally {
      setUpdatingSetting(null);
    }
  };

  // Confirm Unfreeze Action with OTP
  const handleConfirmUnfreeze = async (e) => {
    if (e) e.preventDefault();
    if (!unfreezeOtp || unfreezeOtp.trim().length < 4) {
      setUnfreezeError('Please enter the 6-digit verification code.');
      return;
    }

    setUpdatingSetting('isFrozen');
    setUnfreezeError('');
    setScreenReaderAnnouncement('Verifying security code and unfreezing card...');
    try {
      if (onUpdateSetting) {
        await onUpdateSetting('isFrozen', false, unfreezeOtp.trim());
      }
      setShowUnfreezeModal(false);
      setUnfreezeOtp('');
      setScreenReaderAnnouncement('Card unfrozen successfully. Normal operations resumed.');
    } catch (err) {
      setUnfreezeError(err.message || 'Verification code failed. Please check and retry.');
      setScreenReaderAnnouncement(`Unfreeze failed: ${err.message}`);
    } finally {
      setUpdatingSetting(null);
    }
  };

  // Handle Online Toggle Click
  const handleOnlineToggleClick = async () => {
    if (cardFrozen || updatingSetting) return;

    const targetVal = !onlineActive;
    setUpdatingSetting('onlineEnabled');
    setScreenReaderAnnouncement(`Updating Online Transactions to ${targetVal ? 'Enabled' : 'Disabled'}...`);
    try {
      if (onUpdateSetting) {
        await onUpdateSetting('onlineEnabled', targetVal);
      }
      setScreenReaderAnnouncement(`Online Transactions ${targetVal ? 'Enabled' : 'Disabled'}.`);
    } catch (err) {
      setScreenReaderAnnouncement(`Failed to update Online Transactions: ${err.message}`);
    } finally {
      setUpdatingSetting(null);
    }
  };

  // Handle International Toggle Click
  const handleIntlToggleClick = async () => {
    if (cardFrozen || updatingSetting) return;

    if (!intlActive) {
      // Enabling international usage requires warning confirmation
      setShowIntlConfirmModal(true);
    } else {
      // Disabling international usage is immediate
      setUpdatingSetting('internationalEnabled');
      setScreenReaderAnnouncement('Disabling International Usage...');
      try {
        if (onUpdateSetting) {
          await onUpdateSetting('internationalEnabled', false);
        }
        setScreenReaderAnnouncement('International Usage Disabled.');
      } catch (err) {
        setScreenReaderAnnouncement(`Failed to disable International Usage: ${err.message}`);
      } finally {
        setUpdatingSetting(null);
      }
    }
  };

  const handleConfirmIntlEnable = async () => {
    setShowIntlConfirmModal(false);
    setUpdatingSetting('internationalEnabled');
    setScreenReaderAnnouncement('Enabling International Usage...');
    try {
      if (onUpdateSetting) {
        await onUpdateSetting('internationalEnabled', true);
      }
      setScreenReaderAnnouncement('International Usage Enabled.');
    } catch (err) {
      setScreenReaderAnnouncement(`Failed to enable International Usage: ${err.message}`);
    } finally {
      setUpdatingSetting(null);
    }
  };

  return (
    <div className="bg-white rounded-[20px] border border-slate-200/80 shadow-banking-card p-6 space-y-6 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Live Region for Screen Reader Announcements */}
      <div aria-live="polite" className="sr-only">
        {screenReaderAnnouncement}
      </div>

      {/* Widget Header (Title Case) */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[16px] font-semibold text-slate-900 tracking-tight">
            Pioneer Platinum Card
          </h2>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Cardholder: <span className="font-semibold text-slate-700">{titleCaseName}</span>
          </p>
        </div>

        {/* Status Badge */}
        <span 
          role="status"
          className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[12px] font-bold transition-all ${
            cardFrozen 
              ? 'bg-rose-100 text-rose-800 border border-rose-300' 
              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          }`}
        >
          {cardFrozen ? (
            <Lock className="w-3.5 h-3.5 text-rose-600" strokeWidth={2} />
          ) : (
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" strokeWidth={2} />
          )}
          <span>{cardFrozen ? 'Frozen' : 'Active'}</span>
        </span>
      </div>

      {/* =========================================================================
          VECTOR ARTWORK DEBIT CARD (Aspect Ratio 1.586 : 1)
          Zero printed fake text. 100% clean CSS & SVG layout with Frosted Frozen Overlay
          ========================================================================= */}
      <div 
        className={`w-full card-aspect-ratio rounded-2xl text-white shadow-xl flex flex-col justify-between relative overflow-hidden transition-all duration-300 border border-slate-300/40 select-none group ${
          cardFrozen ? 'scale-[0.99] shadow-md' : ''
        }`}
        style={{
          aspectRatio: '1.586 / 1',
          background: 'radial-gradient(circle at 85% 15%, #7a1227 0%, #4c0716 45%, #2a030b 100%)'
        }}
      >
        {/* Subtle Luxury Guilloche & Lion Watermark Patterns */}
        <svg 
          className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.08]" 
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="cardPattern" width="60" height="60" patternUnits="userSpaceOnUse">
              <circle cx="30" cy="30" r="28" fill="none" stroke="#f4e3be" strokeWidth="0.75" />
              <path d="M0 30 Q 15 15, 30 30 T 60 30" fill="none" stroke="#f4e3be" strokeWidth="0.5" />
              <path d="M30 0 Q 15 15, 30 30 T 30 60" fill="none" stroke="#f4e3be" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#cardPattern)" />
          <path 
            d="M260 40 Q 310 30, 340 70 T 310 160 Q 260 190, 210 150 Z" 
            fill="none" 
            stroke="#f4e3be" 
            strokeWidth="1.5"
            opacity="0.12"
          />
        </svg>

        {/* Top-Edge Metallic Light Glare & Bottom Dark Vignette Scrim */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-black/50 pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />

        {/* ================= CARD CONTENT: EXACT ZONES WITH 6% SAFE PADDING ================= */}
        <div className="relative z-10 w-full h-full p-[6%] flex flex-col justify-between">
          
          {/* ZONE 1: TOP ROW (Bank Logo Left, Tier Badge & 40px Reveal Button Right) */}
          <div className="flex items-center justify-between">
            
            {/* Top-Left: Bank Logo */}
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#cfa052] to-[#996f26] p-0.5 shadow-sm flex items-center justify-center shrink-0">
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#3d0611]">
                  <path d="M12 2L15 7H9L12 2Z M4 8C4 8 7 7 12 7C17 7 20 8 20 8C21 12 19 17 12 21C5 17 3 12 4 8Z" />
                </svg>
              </div>
              <div className="leading-tight">
                <span className="font-extrabold text-[14px] sm:text-[15px] tracking-tight text-white block">
                  IndusInd
                </span>
                <span className="text-[8px] font-bold uppercase tracking-[0.2em] text-amber-200 block">
                  Bank
                </span>
              </div>
            </div>

            {/* Top-Right: Tier Badge & 40px Circular Reveal Button */}
            <div className="flex items-center space-x-2">
              <span className="text-[10px] sm:text-[11px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-md bg-black/40 text-amber-200 border border-amber-300/30 backdrop-blur-xs shadow-xs hidden xs:inline-block">
                Pioneer Platinum
              </span>

              {/* 40px Circular Reveal Button away from numbers */}
              <button
                type="button"
                onClick={() => setRevealCardNumber(!revealCardNumber)}
                className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center transition-all cursor-pointer border border-white/20 focus:outline-none focus:ring-2 focus:ring-amber-300 backdrop-blur-xs shadow-sm relative shrink-0"
                title={revealCardNumber ? "Hide card number" : "Reveal full card number (10s)"}
                aria-label={revealCardNumber ? "Hide card number" : "Reveal full card number"}
              >
                {revealCardNumber ? (
                  <EyeOff className="w-4 h-4 text-amber-300" strokeWidth={2} />
                ) : (
                  <Eye className="w-4 h-4 text-white" strokeWidth={2} />
                )}
                {revealCardNumber && countdown > 0 && (
                  <span className="absolute -bottom-1 -right-1 text-[9px] font-mono font-black bg-amber-400 text-rose-950 px-1 rounded-full shadow-xs">
                    {countdown}
                  </span>
                )}
              </button>
            </div>

          </div>

          {/* ZONE 2: MIDDLE-LEFT (EMV Chip & Contactless Icon) */}
          <div className="flex items-center space-x-3 my-auto pt-1 pb-1">
            <svg 
              viewBox="0 0 48 36" 
              className="w-11 h-8 sm:w-12 sm:h-9 rounded-[5px] shadow-md shrink-0 border border-amber-400/30"
            >
              <defs>
                <linearGradient id="chipGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f7e199" />
                  <stop offset="50%" stopColor="#d4af37" />
                  <stop offset="100%" stopColor="#aa820a" />
                </linearGradient>
              </defs>
              <rect width="48" height="36" rx="5" fill="url(#chipGold)" />
              <path d="M0 12 H16 V24 H0" fill="none" stroke="#785509" strokeWidth="1" />
              <path d="M48 12 H32 V24 H48" fill="none" stroke="#785509" strokeWidth="1" />
              <path d="M16 0 V36" fill="none" stroke="#785509" strokeWidth="1" />
              <path d="M32 0 V36" fill="none" stroke="#785509" strokeWidth="1" />
              <path d="M16 12 H32 V24 H16 Z" fill="#e8c764" stroke="#785509" strokeWidth="1" />
              <circle cx="24" cy="18" r="4.5" fill="#f7e199" stroke="#785509" strokeWidth="1" />
            </svg>

            <div className="flex items-center text-amber-200/90 rotate-90 scale-90">
              <Wifi className="w-5 h-5 drop-shadow-sm" strokeWidth={2.2} />
            </div>
          </div>

          {/* ZONE 3: CENTER (Card Number with Dark Scrim & WCAG Contrast) */}
          <div className="relative py-1 my-0.5">
            <div className="absolute inset-0 -inset-x-2 bg-black/35 rounded-lg -z-10 backdrop-blur-xs" />
            <p 
              className="tabular-nums font-mono font-bold tracking-[0.14em] text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] select-text"
              style={{ fontSize: 'clamp(14px, 4.4cqi, 19px)' }}
            >
              {revealCardNumber ? fullNumber : maskedNumber}
            </p>
          </div>

          {/* ZONE 4: BOTTOM ROW (Cardholder Left, Valid Thru Center, RuPay DEBIT Right) */}
          <div className="flex items-end justify-between pt-1 gap-2">
            
            <div className="min-w-0 max-w-[55%]">
              <span className="uppercase text-[9px] text-amber-200/90 font-semibold block tracking-wider drop-shadow-sm">
                Cardholder
              </span>
              <span 
                className="font-bold tracking-wide uppercase text-white truncate block drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]"
                style={{ fontSize: 'clamp(11px, 3.2cqi, 14px)' }}
                title={upperCaseCardholder}
              >
                {upperCaseCardholder}
              </span>
            </div>

            <div className="shrink-0 text-center">
              <span className="uppercase text-[9px] text-amber-200/90 font-semibold block tracking-wider drop-shadow-sm">
                Valid Thru
              </span>
              <span className="font-bold tracking-wider text-white tabular-nums font-mono text-[11px] sm:text-[13px] drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                {cardExpiry}
              </span>
              {revealCardNumber && (
                <span className="block text-[10px] font-mono text-amber-300 font-bold">
                  CVV: {cvv}
                </span>
              )}
            </div>

            <div className="shrink-0 text-right pl-2">
              <div className="flex items-center justify-end space-x-1">
                <span className="font-black italic text-[15px] sm:text-[17px] text-white tracking-tight drop-shadow-sm">
                  RuPay
                </span>
                <div className="flex space-x-0.5">
                  <div className="w-1.5 h-3.5 bg-[#f97316] -skew-x-12 rounded-[1px]" />
                  <div className="w-1.5 h-3.5 bg-[#16a34a] -skew-x-12 rounded-[1px]" />
                </div>
              </div>
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-amber-200 block text-right">
                DEBIT
              </span>
            </div>

          </div>

        </div>

        {/* =========================================================================
            FROSTED VISUAL OVERLAY ON CARD WHEN FROZEN
            ========================================================================= */}
        {cardFrozen && (
          <div className="absolute inset-0 z-30 bg-slate-950/70 backdrop-blur-[3px] flex flex-col items-center justify-center text-center p-4 transition-all animate-in fade-in duration-300">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-rose-600/90 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg mb-2 border border-rose-400/40">
              <Lock className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span>Card Frozen</span>
            </div>
            <p className="text-[12px] text-rose-100 max-w-[240px] leading-relaxed drop-shadow-sm font-medium">
              Outbound transactions are paused. Unfreeze anytime to resume.
            </p>
          </div>
        )}
      </div>

      {/* Credit Limit & Usage Bar */}
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2.5">
        <div className="flex items-center justify-between text-[14px]">
          <span className="text-slate-600 font-semibold">Credit Limit</span>
          <span className="tabular-nums font-bold text-[#500a18]">
            Used {formatINR(usedLimit)} of {formatINR(creditLimit)}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-emerald-500 to-[#cfa052] rounded-full transition-all duration-500"
            style={{ width: `${usedPercentage}%` }}
            role="progressbar"
            aria-label="Credit limit usage"
            aria-valuenow={usedPercentage}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>

        <div className="flex items-center justify-between text-[13px] text-slate-500 pt-0.5">
          <span>Available to spend:</span>
          <span className="tabular-nums font-bold text-emerald-700">
            {formatINR(availableLimit)}
          </span>
        </div>
      </div>

      {/* =========================================================================
          TOGGLE 1: FREEZE CARD
          Subtitle: "Temporarily stop all card payments. Unfreeze anytime."
          ========================================================================= */}
      <div className="py-1">
        <div className={`flex items-center justify-between p-3.5 rounded-xl border transition-colors ${
          cardFrozen 
            ? 'bg-rose-50/70 border-rose-200' 
            : 'bg-slate-50 border-slate-200/80'
        }`}>
          <div className="flex items-center space-x-3">
            <div className={`p-2.5 rounded-xl transition-colors ${
              cardFrozen ? 'bg-rose-600 text-white' : 'bg-slate-200/80 text-slate-700'
            }`}>
              <Lock className="w-4 h-4" strokeWidth={2} />
            </div>
            <div>
              <p className="text-[14px] font-semibold text-slate-800">Freeze Card</p>
              <p className="text-[12px] text-slate-500">Temporarily stop all card payments. Unfreeze anytime.</p>
            </div>
          </div>

          {/* Accessible 44px Touch Target Switch */}
          <button
            onClick={handleFreezeToggleClick}
            disabled={updatingSetting !== null}
            type="button"
            role="switch"
            aria-checked={cardFrozen}
            aria-label="Freeze card"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center p-1 rounded-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a] focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <span className={`w-12 h-6 rounded-full transition-colors relative flex items-center p-0.5 ${
              cardFrozen ? 'bg-rose-600' : 'bg-slate-300'
            }`}>
              <span className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform flex items-center justify-center ${
                cardFrozen ? 'translate-x-6' : 'translate-x-0'
              }`}>
                {updatingSetting === 'isFrozen' ? (
                  <Loader2 className="w-3 h-3 text-slate-700 animate-spin" />
                ) : null}
              </span>
            </span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          ADDITIONAL CARD SETTINGS (Online & International Usage)
          ========================================================================= */}
      <div className="border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => setShowSettings(!showSettings)}
          className="w-full flex items-center justify-between text-[13px] font-semibold text-slate-600 hover:text-[#85142a] py-1 cursor-pointer transition-colors"
          aria-expanded={showSettings}
        >
          <span className="flex items-center space-x-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.75} />
            <span>Additional Card Settings</span>
          </span>
          {showSettings ? <ChevronUp className="w-4 h-4" strokeWidth={1.75} /> : <ChevronDown className="w-4 h-4" strokeWidth={1.75} />}
        </button>

        {showSettings && (
          <div className="mt-3 space-y-3 animate-in fade-in">
            {/* Helper banner when frozen */}
            {cardFrozen && (
              <div className="flex items-center space-x-2 p-2.5 rounded-lg bg-amber-50/80 border border-amber-200/80 text-[12px] text-amber-800">
                <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" strokeWidth={2} />
                <span>Unfreeze your card to change these settings.</span>
              </div>
            )}

            {/* TOGGLE 2: Online Transactions */}
            <div className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
              cardFrozen 
                ? 'bg-slate-100/60 border-slate-200/40 opacity-60' 
                : 'bg-slate-50 border-slate-200/60'
            }`}>
              <div>
                <p className="text-[13px] font-semibold text-slate-800">Online Transactions</p>
                <p className="text-[12px] text-slate-500">Online shopping and app payments made with your card.</p>
                {cardFrozen && (
                  <p className="text-[11px] text-amber-700 font-medium mt-0.5">Unfreeze your card to change this setting</p>
                )}
              </div>

              <button
                onClick={handleOnlineToggleClick}
                disabled={cardFrozen || updatingSetting !== null}
                type="button"
                role="switch"
                aria-checked={onlineActive}
                aria-disabled={cardFrozen}
                aria-label="Online Transactions"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center p-1 rounded-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a] disabled:cursor-not-allowed"
              >
                <span className={`w-11 h-5 rounded-full transition-colors relative flex items-center p-0.5 ${
                  onlineActive && !cardFrozen ? 'bg-[#85142a]' : (onlineActive && cardFrozen ? 'bg-[#85142a]/50' : 'bg-slate-300')
                }`}>
                  <span className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform flex items-center justify-center ${
                    onlineActive ? 'translate-x-6' : 'translate-x-0'
                  }`}>
                    {updatingSetting === 'onlineEnabled' ? (
                      <Loader2 className="w-2.5 h-2.5 text-slate-700 animate-spin" />
                    ) : null}
                  </span>
                </span>
              </button>
            </div>

            {/* TOGGLE 3: International Usage */}
            <div className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
              cardFrozen 
                ? 'bg-slate-100/60 border-slate-200/40 opacity-60' 
                : 'bg-slate-50 border-slate-200/60'
            }`}>
              <div>
                <p className="text-[13px] font-semibold text-slate-800">International Usage</p>
                <p className="text-[12px] text-slate-500">Payments in foreign currency or at overseas merchants.</p>
                {cardFrozen && (
                  <p className="text-[11px] text-amber-700 font-medium mt-0.5">Unfreeze your card to change this setting</p>
                )}
              </div>

              <button
                onClick={handleIntlToggleClick}
                disabled={cardFrozen || updatingSetting !== null}
                type="button"
                role="switch"
                aria-checked={intlActive}
                aria-disabled={cardFrozen}
                aria-label="International Usage"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center p-1 rounded-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a] disabled:cursor-not-allowed"
              >
                <span className={`w-11 h-5 rounded-full transition-colors relative flex items-center p-0.5 ${
                  intlActive && !cardFrozen ? 'bg-[#85142a]' : (intlActive && cardFrozen ? 'bg-[#85142a]/50' : 'bg-slate-300')
                }`}>
                  <span className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform flex items-center justify-center ${
                    intlActive ? 'translate-x-6' : 'translate-x-0'
                  }`}>
                    {updatingSetting === 'internationalEnabled' ? (
                      <Loader2 className="w-2.5 h-2.5 text-slate-700 animate-spin" />
                    ) : null}
                  </span>
                </span>
              </button>
            </div>

            {/* Separate Link: Report lost or stolen card */}
            <div className="pt-2 text-center sm:text-left">
              <button
                type="button"
                onClick={() => setShowReportLostModal(true)}
                className="text-[12px] font-bold text-rose-700 hover:text-rose-900 hover:underline cursor-pointer inline-flex items-center space-x-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded-sm"
              >
                <AlertOctagon className="w-3.5 h-3.5 text-rose-600" />
                <span>Report lost or stolen card</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
          MODAL 1: FREEZE CONFIRMATION
          ========================================================================= */}
      {showFreezeConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-[24px] max-w-[420px] w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" strokeWidth={2} />
              </div>
              <button
                type="button"
                onClick={() => setShowFreezeConfirmModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h3 className="text-[18px] font-bold text-slate-900 tracking-tight">
                Freeze card?
              </h3>
              <p className="text-[14px] text-slate-600 mt-2 leading-relaxed">
                All card payments and outgoing debits will be declined until you unfreeze it. Incoming credits will still be accepted.
              </p>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowFreezeConfirmModal(false)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer text-[14px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmFreeze}
                disabled={updatingSetting !== null}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer text-[14px] shadow-sm flex items-center justify-center space-x-2"
              >
                {updatingSetting === 'isFrozen' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <span>Confirm Freeze</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: UNFREEZE OTP RE-AUTHENTICATION
          ========================================================================= */}
      {showUnfreezeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-[24px] max-w-[440px] w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" strokeWidth={2} />
              </div>
              <button
                type="button"
                onClick={() => setShowUnfreezeModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h3 className="text-[18px] font-bold text-slate-900 tracking-tight">
                Unfreeze Card Security Verification
              </h3>
              <p className="text-[13px] text-slate-500 mt-1">
                For customer safety, unfreezing requires 2-factor authentication.
              </p>
            </div>

            {/* OTP Notification / Status */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-[13px] text-slate-700 space-y-1">
              <p>
                Enter the 6-digit code sent to registered mobile{' '}
                <span className="font-semibold text-slate-900">{maskedMobile || '+91 ••••• •0001'}</span>
              </p>
              <p className="text-[11px] text-emerald-700 font-bold">
                Demo Test Code: 123456
              </p>
            </div>

            {/* Error banner */}
            {unfreezeError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[13px] font-medium">
                {unfreezeError}
              </div>
            )}

            <form onSubmit={handleConfirmUnfreeze} className="space-y-4 pt-1">
              <div>
                <label className="block text-[12px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  6-Digit Verification OTP
                </label>
                <input
                  type="text"
                  maxLength={6}
                  autoFocus
                  placeholder="123456"
                  value={unfreezeOtp}
                  onChange={(e) => setUnfreezeOtp(e.target.value.replace(/\D/g, ''))}
                  className="w-full text-center text-[22px] tracking-[0.3em] font-mono font-bold py-2.5 px-4 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#85142a] focus:border-transparent bg-white shadow-xs"
                />
              </div>

              {/* Resend Link */}
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-slate-500">Didn't receive code?</span>
                <button
                  type="button"
                  disabled={resendTimer > 0 || isRequestingOtp}
                  onClick={triggerOtpDispatch}
                  className="font-bold text-[#85142a] hover:underline disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  {isRequestingOtp ? 'Sending...' : resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                </button>
              </div>

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowUnfreezeModal(false)}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer text-[14px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingSetting !== null || !unfreezeOtp}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#85142a] to-[#600e1f] text-white font-bold cursor-pointer text-[14px] shadow-sm hover:opacity-95 flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {updatingSetting === 'isFrozen' ? (
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <span>Verify &amp; Unfreeze</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: INTERNATIONAL USAGE WARNING
          ========================================================================= */}
      {showIntlConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-[24px] max-w-[420px] w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
                <Globe className="w-6 h-6" strokeWidth={2} />
              </div>
              <button
                type="button"
                onClick={() => setShowIntlConfirmModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h3 className="text-[18px] font-bold text-slate-900 tracking-tight">
                Enable International Usage?
              </h3>
              <p className="text-[14px] text-slate-600 mt-2 leading-relaxed">
                Allow transactions in foreign currencies and payments at overseas e-commerce merchants. Standard foreign exchange markups and regulatory guidelines apply.
              </p>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowIntlConfirmModal(false)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer text-[14px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmIntlEnable}
                disabled={updatingSetting !== null}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#85142a] hover:bg-[#670f21] text-white font-bold cursor-pointer text-[14px] shadow-sm flex items-center justify-center space-x-2"
              >
                {updatingSetting === 'internationalEnabled' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <span>Enable International</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 4: REPORT LOST OR STOLEN CARD
          ========================================================================= */}
      {showReportLostModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-[24px] max-w-[440px] w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
                <AlertOctagon className="w-6 h-6" strokeWidth={2} />
              </div>
              <button
                type="button"
                onClick={() => setShowReportLostModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h3 className="text-[18px] font-bold text-slate-900 tracking-tight">
                Report Lost or Stolen Card
              </h3>
              <p className="text-[13px] text-slate-600 mt-2 leading-relaxed">
                If your card has been stolen, misplaced, or skimmed, immediately place a temporary freeze below or permanently hotlist your card by calling our 24x7 Emergency Banking Desk.
              </p>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-2">
              <div className="flex items-center space-x-2 text-[#85142a] font-bold text-[14px]">
                <PhoneCall className="w-4 h-4" />
                <span>24x7 Customer Care: 1860 267 7777</span>
              </div>
              <p className="text-[12px] text-slate-500">
                Overseas callers: +91 22 4406 6666. Dedicated executive assistance for instant permanent deactivation and replacement card dispatch.
              </p>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowReportLostModal(false)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer text-[14px]"
              >
                Close
              </button>
              {!cardFrozen && (
                <button
                  type="button"
                  onClick={() => {
                    setShowReportLostModal(false);
                    handleConfirmFreeze();
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer text-[14px] shadow-sm"
                >
                  Freeze Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
