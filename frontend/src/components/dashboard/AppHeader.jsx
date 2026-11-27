import React, { useState, useEffect, useRef } from 'react';
import { 
  Building2, 
  Bell, 
  LogOut, 
  ShieldCheck, 
  User, 
  CheckCheck, 
  ChevronDown,
  CreditCard,
  Send,
  Sparkles,
  Crown,
  Menu,
  X,
  ReceiptText,
  Search,
  Layers
} from 'lucide-react';
import IndusIndLogo from '../IndusIndLogo';
import { toTitleCase } from '../../utils/formatters';

/**
 * AppHeader - Spacious Executive Top Navigation Bar
 * - Centered max-width 1240px container, 24px horizontal padding (16px on mobile)
 * - 4 core navigation items with 14px font, bold active state
 * - Clean search bar, notifications panel, and profile menu
 * - Minimum font size 12px everywhere
 */
export default function AppHeader({
  user,
  onLogout,
  activeTab = 'overview',
  setActiveTab,
  onOpenProfileDrawer,
  onSearchChange,
  searchQuery = '',
  onOpenWireMockLab,
  notifStatus = 'UP'
}) {
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const profileRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isAdmin = user?.role === 'ROLE_ADMIN';
  const customerName = toTitleCase(user?.name || user?.username || 'Valued Customer');

  const navItems = [
    { id: 'overview', label: 'Overview', icon: null },
    { id: 'transfer', label: 'Pay & Transfer', icon: Send },
    { id: 'passbook', label: 'Passbook', icon: ReceiptText },
    { id: 'cards', label: 'Cards', icon: CreditCard }
  ];

  return (
    <header 
      className={`sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 transition-shadow duration-200 ${
        isScrolled ? 'shadow-md border-slate-200' : 'shadow-subtle'
      }`}
    >
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-20 gap-4">
          
          {/* 1. Left: Brand Logo & Segment Badge */}
          <div className="flex items-center space-x-3.5 flex-shrink-0">
            <button
              onClick={() => {
                setActiveTab && setActiveTab('overview');
                setMobileMenuOpen(false);
              }}
              className="flex items-center space-x-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a] rounded-xl p-1 -ml-1 cursor-pointer"
              aria-label="IndusInd Bank Home - Switch to Overview"
            >
              <IndusIndLogo size="md" showTagline={true} />
              
              <div className="hidden 2xl:flex flex-col border-l border-slate-200 pl-3.5">
                <div className="flex items-center space-x-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#85142a]/10 text-[#85142a]">
                    {isAdmin ? 'Admin Portal' : 'Digital Banking'}
                  </span>
                  <span className="text-[11px] uppercase font-bold px-2 py-0.5 rounded-md bg-amber-50 text-[#85142a] border border-amber-300/60 flex items-center space-x-1">
                    <Crown className="w-3 h-3 text-amber-600" strokeWidth={1.75} />
                    <span>Pioneer</span>
                  </span>
                </div>
                <p className="text-[12px] text-slate-400 font-medium mt-0.5">Secure Retail Portal</p>
              </div>
            </button>
          </div>

          {/* 2. Center: 4 Core Navigation Items (Desktop) */}
          {!isAdmin && (
            <nav 
              className="hidden lg:flex items-center space-x-1 bg-slate-100/70 p-1.5 rounded-2xl border border-slate-200/80"
              aria-label="Main Navigation"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab && setActiveTab(item.id)}
                    className={`
                      flex items-center space-x-2 px-4 py-2 rounded-xl text-[14px] font-semibold transition-all duration-150 cursor-pointer
                      focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a]
                      ${isActive 
                        ? 'bg-white text-[#85142a] shadow-xs font-bold' 
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                      }
                    `}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {Icon && <Icon className={`w-4 h-4 ${isActive ? 'text-[#85142a]' : 'text-slate-500'}`} strokeWidth={1.75} />}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {/* 3. Center-Right: Global Search Bar (Visible on xl screens and above to prevent cramped nav) */}
          {!isAdmin && (
            <div className="hidden xl:flex flex-1 max-w-xs relative items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" strokeWidth={1.75} />
              <input
                type="text"
                placeholder="Search transactions, payees..."
                value={searchQuery}
                onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[13px] text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#85142a]/30 focus:border-[#85142a] transition-all"
                aria-label="Search transactions, payees and services"
              />
            </div>
          )}

          {/* 4. Right: WireMock Virtualization Lab, Notifications & Profile Menu */}
          <div className="flex items-center space-x-3">

            {onOpenWireMockLab && (
              <button
                onClick={onOpenWireMockLab}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  notifStatus === 'DOWN'
                    ? 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-300'
                    : notifStatus === 'DEGRADED_SLOW'
                    ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200'
                }`}
                title="Open WireMock Service Virtualization Lab (Port 8082)"
              >
                <Layers className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">WireMock Lab</span>
                <span className={`px-1.5 py-0.5 rounded text-white text-[10px] font-mono ${
                  notifStatus === 'DOWN' ? 'bg-rose-600' : notifStatus === 'DEGRADED_SLOW' ? 'bg-amber-600' : 'bg-indigo-600'
                }`}>
                  {notifStatus === 'DOWN' ? '8082 DOWN' : notifStatus === 'DEGRADED_SLOW' ? '8082 SLOW' : '8082'}
                </span>
              </button>
            )}

            {/* Profile Menu Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                className="flex items-center space-x-2.5 p-1.5 pr-3 rounded-2xl hover:bg-slate-100/80 border border-slate-200 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a]"
                aria-haspopup="true"
                aria-expanded={showProfileDropdown}
                aria-label="User Profile and Account Menu"
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#85142a] to-[#500a18] text-[#cfa052] font-bold text-[14px] flex items-center justify-center shadow-xs">
                  {customerName.charAt(0) || 'U'}
                </div>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-[13px] font-bold text-slate-800 line-clamp-1 max-w-[160px]">
                    {customerName}
                  </span>
                  <span className="text-[12px] text-slate-500 font-medium">
                    {isAdmin ? 'System Admin' : 'Pioneer Client'}
                  </span>
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400" strokeWidth={1.75} />
              </button>

              {/* Profile Dropdown Content */}
              {showProfileDropdown && (
                <div 
                  className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 text-slate-800 animate-in fade-in"
                  role="menu"
                >
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <p className="text-[14px] font-bold text-slate-900">{customerName}</p>
                    <p className="text-[12px] text-slate-500 truncate">{user?.email || 'customer@indusind.bank'}</p>
                    <span className="mt-1.5 inline-flex items-center space-x-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                      <Crown className="w-3 h-3 text-amber-600" strokeWidth={1.75} />
                      <span>IndusInd Pioneer Platinum</span>
                    </span>
                  </div>

                  <div className="py-1">
                    <button
                      onClick={() => {
                        setShowProfileDropdown(false);
                        onOpenProfileDrawer && onOpenProfileDrawer();
                      }}
                      className="w-full px-4 py-2.5 text-left text-[13px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-[#85142a] flex items-center space-x-2.5 cursor-pointer"
                      role="menuitem"
                    >
                      <User className="w-4 h-4 text-slate-500" strokeWidth={1.75} />
                      <span>Profile &amp; Account Details</span>
                    </button>

                    <button
                      onClick={() => {
                        setShowProfileDropdown(false);
                        setActiveTab && setActiveTab('cards');
                      }}
                      className="w-full px-4 py-2.5 text-left text-[13px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-[#85142a] flex items-center space-x-2.5 cursor-pointer"
                      role="menuitem"
                    >
                      <CreditCard className="w-4 h-4 text-slate-500" strokeWidth={1.75} />
                      <span>Cards &amp; Limits</span>
                    </button>

                    <button
                      onClick={() => {
                        setShowProfileDropdown(false);
                        onOpenProfileDrawer && onOpenProfileDrawer();
                      }}
                      className="w-full px-4 py-2.5 text-left text-[13px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-[#85142a] flex items-center space-x-2.5 cursor-pointer"
                      role="menuitem"
                    >
                      <ShieldCheck className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
                      <span>Security &amp; Privacy Cues</span>
                    </button>
                  </div>

                  <div className="pt-1 border-t border-slate-100">
                    <button
                      onClick={() => {
                        setShowProfileDropdown(false);
                        onLogout && onLogout();
                      }}
                      className="w-full px-4 py-2.5 text-left text-[13px] font-bold text-rose-700 hover:bg-rose-50 flex items-center space-x-2.5 cursor-pointer"
                      role="menuitem"
                    >
                      <LogOut className="w-4 h-4 text-rose-600" strokeWidth={1.75} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Hamburger Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a]"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" strokeWidth={1.75} /> : <Menu className="w-6 h-6" strokeWidth={1.75} />}
            </button>

          </div>

        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && !isAdmin && (
          <div className="lg:hidden py-4 border-t border-slate-100 space-y-2 animate-in slide-in-from-top-3">
            <div className="px-1 mb-2">
              <input
                type="text"
                placeholder="Search transactions..."
                value={searchQuery}
                onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[14px] text-slate-800"
              />
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab && setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`
                    w-full flex items-center space-x-2.5 px-4 py-3 rounded-xl text-[14px] font-semibold transition-all text-left
                    ${isActive 
                      ? 'bg-[#85142a] text-white font-bold' 
                      : 'text-slate-700 hover:bg-slate-100'
                    }
                  `}
                >
                  {Icon && <Icon className="w-4 h-4" strokeWidth={1.75} />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

      </div>
    </header>
  );
}
