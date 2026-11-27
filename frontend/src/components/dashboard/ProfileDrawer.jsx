import React, { useState, useEffect } from 'react';
import { 
  X, 
  User, 
  Smartphone, 
  Mail, 
  Building2, 
  MapPin, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  Copy, 
  Check, 
  Crown,
  CreditCard,
  Lock
} from 'lucide-react';
import { formatAccountNumber, formatMobile, formatEmail, toTitleCase } from '../../utils/formatters';

/**
 * Profile & Account Details Side Drawer
 * - Slides in from right with backdrop
 * - Displays User ID, Mobile, Email, IFSC, Branch, City & Tier, KYC status
 * - Masks mobile and email by default with an interactive "Reveal" toggle
 * - Keyboard accessible (Esc to close)
 */
export default function ProfileDrawer({
  isOpen,
  onClose,
  user,
  customerProfile
}) {
  const [revealed, setRevealed] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const profile = customerProfile || user || {};
  const rawMobile = profile.mobileNumber || '+91 9820010001';
  const rawEmail = profile.email || 'customer1@indusind.bank';
  const rawAcc = profile.accountNumber || 'INDUS100200300';
  const ifsc = 'INDB0000001';
  const branch = profile.branch || 'Nariman Point, Mumbai';
  const cityTier = `${profile.city || 'Mumbai'} (${profile.cityTier || 'Metro Tier 1'})`;
  const userId = profile.userId || user?.userId || 'USR00001';
  const registeredName = toTitleCase(profile.name || user?.name || 'Aarav Sharma');

  const displayMobile = formatMobile(rawMobile, !revealed);
  const displayEmail = formatEmail(rawEmail, !revealed);
  const displayAcc = formatAccountNumber(rawAcc, !revealed);

  const handleCopy = (key, text) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 2000);
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-drawer-title"
    >
      <div 
        className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between overflow-hidden animate-in slide-in-from-right duration-300"
      >
        
        {/* Header */}
        <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-rose-50/70 to-white">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-[#85142a] text-[#cfa052] flex items-center justify-center font-black text-sm shadow-sm border border-[#cfa052]/40">
              {registeredName.substring(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 id="profile-drawer-title" className="font-extrabold text-base text-[#500a18]">
                Profile &amp; Account Details
              </h2>
              <span className="text-[11px] font-bold text-[#cfa052] flex items-center space-x-1">
                <Crown className="w-3 h-3 text-[#cfa052]" />
                <span>IndusInd Pioneer Wealth</span>
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a]"
            aria-label="Close profile drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          
          {/* Security & Masking Notice */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center space-x-2">
              <Lock className="w-4 h-4 text-emerald-600" />
              <span className="text-[11px] font-medium text-slate-600">Sensitive details masked</span>
            </div>
            <button
              onClick={() => setRevealed(!revealed)}
              className="flex items-center space-x-1 text-xs font-bold text-[#85142a] hover:text-[#500a18] cursor-pointer"
            >
              {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{revealed ? 'Hide details' : 'Reveal details'}</span>
            </button>
          </div>

          {/* User Identification Group */}
          <div className="space-y-3">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              Customer Identity
            </h3>

            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-xs">
              
              {/* Full Name */}
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Registered Name:</span>
                <span className="font-bold text-slate-900">{registeredName}</span>
              </div>

              {/* Customer / User ID */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-500">Customer ID (User ID):</span>
                <div className="flex items-center space-x-1.5 font-mono font-bold text-slate-900">
                  <span>{userId}</span>
                  <button 
                    onClick={() => handleCopy('userId', userId)}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Copy User ID"
                  >
                    {copiedKey === 'userId' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>

              {/* KYC Status */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-500">KYC Status:</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center space-x-1">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Fully Verified</span>
                </span>
              </div>

            </div>
          </div>

          {/* Contact Details Group */}
          <div className="space-y-3">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              Verified Contact
            </h3>

            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-xs">
              
              {/* Mobile */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-slate-500">
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile Number:</span>
                </div>
                <div className="flex items-center space-x-1.5 font-mono font-bold text-slate-900">
                  <span>{displayMobile}</span>
                  <button 
                    onClick={() => handleCopy('mobile', rawMobile)}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Copy mobile number"
                  >
                    {copiedKey === 'mobile' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>

              {/* Email */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <div className="flex items-center space-x-2 text-slate-500">
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email Address:</span>
                </div>
                <div className="flex items-center space-x-1.5 font-medium text-slate-900">
                  <span className="font-mono text-xs">{displayEmail}</span>
                  <button 
                    onClick={() => handleCopy('email', rawEmail)}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Copy email address"
                  >
                    {copiedKey === 'email' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>

            </div>
          </div>

          {/* Account & Banking Branch Group */}
          <div className="space-y-3">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              Bank Account &amp; Branch
            </h3>

            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-xs">
              
              {/* Account Number */}
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Savings Account:</span>
                <div className="flex items-center space-x-1.5 font-mono font-bold text-slate-900">
                  <span>{displayAcc}</span>
                  <button 
                    onClick={() => handleCopy('acc', rawAcc)}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Copy account number"
                  >
                    {copiedKey === 'acc' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>

              {/* IFSC Code */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-500">IFSC Code:</span>
                <div className="flex items-center space-x-1.5 font-mono font-bold text-[#85142a]">
                  <span>{ifsc}</span>
                  <button 
                    onClick={() => handleCopy('ifsc', ifsc)}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Copy IFSC code"
                  >
                    {copiedKey === 'ifsc' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>

              {/* Branch */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-500">Home Branch:</span>
                <span className="font-semibold text-slate-900 text-right">{branch}</span>
              </div>

              {/* City & Tier */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-500">City / Tier:</span>
                <span className="font-medium text-slate-800">{cityTier}</span>
              </div>

            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 text-center text-[11px] text-slate-400">
          <span>Protected under Banking Codes and Standards Board of India</span>
        </div>

      </div>
    </div>
  );
}
