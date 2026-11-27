import React, { useState } from 'react';
import { 
  Lock, 
  ShieldCheck, 
  Send, 
  HelpCircle, 
  Globe, 
  ChevronDown, 
  PhoneCall, 
  Crown,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import IndusIndLogo from '../IndusIndLogo';
import ActionButton from '../common/ActionButton';

/**
 * Shared Authentication Layout Component for Login and Registration
 * Ensures visual parity, equal-height panels, consistent brand identity (Maroon/Gold),
 * accessible focus states, language selector, and 24x7 help drawer.
 */
export default function AuthLayout({
  children,
  heroTitle = 'Welcome to IndusNet Digital Banking',
  heroSubtitle = 'Experience seamless real-time transfers, multi-app UPI routing, and 24x7 AI-protected transactions.',
  formTitle,
  formSubtitle,
  stepBadge,
  onNavigateAdmin,
  activePage = 'login' // 'login' | 'register'
}) {
  const [language, setLanguage] = useState('English');
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  return (
    <div className="min-h-screen bg-[#fcfbfc] flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
      
      {/* 1. Header Navigation Bar */}
      <header className="bg-white border-b border-[#eddfe2] sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          
          {/* Logo with Increased Prominence */}
          <div className="flex items-center space-x-4">
            <IndusIndLogo size="lg" showTagline={true} />
            <div className="hidden sm:flex flex-col border-l border-slate-200 pl-3.5">
              <span className="text-[11px] font-black tracking-wider text-[#85142a] uppercase">
                IndusNet 2.0 • Digital Banking
              </span>
              <span className="text-[10px] text-slate-400 font-medium">
                Pioneer Digital Banking Experience
              </span>
            </div>
          </div>

          {/* Right Header Controls: Need Help?, Language Selector, Admin Portal */}
          <div className="flex items-center space-x-3 sm:space-x-4 text-xs">
            
            {/* Need Help? Trigger */}
            <button
              type="button"
              onClick={() => setShowHelpModal(true)}
              className="hidden sm:flex items-center space-x-1.5 text-slate-600 hover:text-[#85142a] font-bold p-1.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a]"
            >
              <HelpCircle className="w-4 h-4 text-[#85142a]" />
              <span>Need help?</span>
            </button>

            {/* Language Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowLangMenu(!showLangMenu)}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a]"
                aria-label="Select portal language"
                aria-expanded={showLangMenu}
              >
                <Globe className="w-3.5 h-3.5 text-[#85142a]" />
                <span>{language}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {showLangMenu && (
                <div className="absolute right-0 mt-1.5 w-32 bg-white rounded-xl shadow-xl border border-slate-200 py-1 z-50 animate-in fade-in">
                  {['English', 'हिन्दी', 'मराठी'].map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => {
                        setLanguage(lang);
                        setShowLangMenu(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs font-semibold hover:bg-rose-50 hover:text-[#85142a] cursor-pointer ${
                        language === lang ? 'text-[#85142a] font-black bg-rose-50/50' : 'text-slate-700'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Administrator Login Link */}
            {onNavigateAdmin && (
              <button
                type="button"
                onClick={onNavigateAdmin}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:text-[#85142a] border border-slate-200 hover:border-[#85142a]/40 bg-white hover:bg-rose-50/30 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a]"
              >
                Admin Portal
              </button>
            )}

          </div>

        </div>
      </header>

      {/* 2. Main Auth Workspace: Equal Height Panels */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="max-w-5xl w-full bg-white rounded-3xl shadow-xl border border-[#eddfe2] overflow-hidden flex flex-col md:flex-row items-stretch min-h-[580px]">
          
          {/* Left Hero Panel (Equal Height) */}
          <div className="md:w-5/12 bg-gradient-to-br from-[#500a18] via-[#670f21] to-[#85142a] text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
            
            {/* Ambient luxury glows */}
            <div className="absolute -right-12 -top-12 w-64 h-64 bg-[#cfa052]/20 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute -left-12 -bottom-12 w-64 h-64 bg-rose-500/15 rounded-full blur-2xl pointer-events-none"></div>

            {/* Hero Top Content */}
            <div className="relative z-10 space-y-6">
              
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 text-amber-200 border border-white/20 text-xs font-black tracking-wider uppercase backdrop-blur-xs">
                <Crown className="w-3.5 h-3.5 text-[#e5c158]" />
                <span>{activePage === 'register' ? 'Digital Account Opening' : 'Pioneer Digital Portal'}</span>
              </div>

              <div className="space-y-2.5">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
                  {heroTitle}
                </h1>
                <p className="text-xs sm:text-sm text-rose-100/90 leading-relaxed font-normal">
                  {heroSubtitle}
                </p>
              </div>

              {/* Banking Highlights */}
              <div className="space-y-3.5 pt-2">
                <div className="flex items-start space-x-3 text-xs text-rose-100/90">
                  <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-300" />
                  </div>
                  <div>
                    <span className="font-bold text-white block">RBI Regulated &amp; DICGC Insured</span>
                    <span className="text-[11px] text-rose-200/80">Each depositor insured up to ₹5,00,000</span>
                  </div>
                </div>

                <div className="flex items-start space-x-3 text-xs text-rose-100/90">
                  <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Send className="w-4 h-4 text-[#cfa052]" />
                  </div>
                  <div>
                    <span className="font-bold text-white block">Unified Super-Routing</span>
                    <span className="text-[11px] text-rose-200/80">Zero fees on instant UPI, IMPS &amp; NEFT</span>
                  </div>
                </div>

                <div className="flex items-start space-x-3 text-xs text-rose-100/90">
                  <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Sparkles className="w-4 h-4 text-amber-300" />
                  </div>
                  <div>
                    <span className="font-bold text-white block">SafeGuard Guardian AI</span>
                    <span className="text-[11px] text-rose-200/80">Continuous real-time neural fraud protection</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Hero Bottom Credentials */}
            <div className="relative z-10 pt-8 border-t border-white/15 text-[11px] text-rose-200/80 flex items-center justify-between">
              <span className="flex items-center space-x-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-300" />
                <span>256-Bit TLS Secured</span>
              </span>
              <span className="font-mono text-amber-200/90">IndusInd 2026</span>
            </div>

          </div>

          {/* Right Form Panel (Equal Height) */}
          <div className="md:w-7/12 p-8 sm:p-10 flex flex-col justify-between space-y-6">
            
            <div className="space-y-6">
              
              {/* Form Heading & Step Indicator */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-[#500a18] tracking-tight">
                    {formTitle}
                  </h2>
                  {formSubtitle && (
                    <p className="text-xs text-slate-500 mt-1">
                      {formSubtitle}
                    </p>
                  )}
                </div>

                {/* Step Badge */}
                {stepBadge && (
                  <span className="px-3 py-1 rounded-full text-xs font-black bg-rose-50 text-[#85142a] border border-rose-200 flex items-center space-x-1 flex-shrink-0">
                    <span>{stepBadge}</span>
                  </span>
                )}
              </div>

              {/* Form Inner Content */}
              {children}

            </div>

            {/* Compact Security Advisory Directly Under Form */}
            <div className="pt-4 border-t border-slate-100">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center space-x-3 text-[11px] text-slate-500">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="flex-1 leading-tight">
                  <span className="font-bold text-slate-700">IndusInd Security Advisory: </span>
                  <span>Never share your OTP, NetBanking password, PIN or CVV with anyone. Bank officials never ask for OTPs.</span>
                </div>
              </div>
            </div>

          </div>

        </div>
      </main>

      {/* Need Help Modal */}
      {showHelpModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-sm text-[#500a18] flex items-center space-x-1.5">
                <PhoneCall className="w-4 h-4 text-[#85142a]" />
                <span>24x7 Customer Support</span>
              </h3>
              <button 
                type="button"
                onClick={() => setShowHelpModal(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                aria-label="Close help modal"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-3 text-xs text-slate-600">
              <p>For immediate login or account opening assistance, reach our 24x7 Pioneer Concierge desk:</p>
              <div className="p-3 rounded-xl bg-rose-50 text-[#85142a] font-mono font-bold text-sm text-center border border-rose-200">
                📞 1860 267 7777 (Toll Free)
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                International: +91 22 4406 6666 | Email: reachus@indusind.com
              </p>
            </div>

            <ActionButton 
              variant="secondary" 
              fullWidth 
              onClick={() => setShowHelpModal(false)}
            >
              Close
            </ActionButton>
          </div>
        </div>
      )}

      {/* Structured Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-2 text-left">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
            <p>© 2026 IndusInd Bank Limited. Member DICGC | Regulated by Reserve Bank of India.</p>
          </div>
          <div className="flex items-center space-x-4 text-[11px] text-slate-400 font-medium">
            <a href="#privacy" className="hover:text-slate-700">Privacy Notice</a>
            <span>•</span>
            <a href="#terms" className="hover:text-slate-700">Terms &amp; Conditions</a>
            <span>•</span>
            <a href="#security" className="hover:text-slate-700">Security Cues</a>
          </div>
        </div>
      </footer>

    </div>
  );
}
