import React, { useState } from 'react';
import { 
  Building2, 
  Bell, 
  LogOut, 
  ShieldCheck, 
  User, 
  CheckCheck, 
  ExternalLink,
  ChevronDown,
  CreditCard,
  Send,
  Sparkles,
  Lock,
  Crown,
  Menu,
  X,
  ReceiptText
} from 'lucide-react';
import IndusIndLogo from '../IndusIndLogo';

/**
 * Unified IndusNet Digital Banking Header
 * - Single streamlined top navigation: Overview, Pay & Transfer, Passbook, Cards
 * - Profile menu triggering the ProfileDrawer
 * - Notifications with unread badge and dropdown preview
 * - Gateway health shown ONLY when DEBUG / DEV is active
 * - Accessible ARIA labels and full keyboard navigation
 */
export default function Header({
  user,
  onLogout,
  notifications = [],
  unreadCount = 0,
  onMarkAllRead,
  onOpenNotifications,
  activeTab = 'overview',
  setActiveTab,
  onOpenProfileDrawer
}) {
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // DEBUG flag: Gateway 8080 indicator only shown in dev / when VITE_DEBUG is true
  const isDebug = Boolean(
    import.meta.env.DEV || 
    import.meta.env.VITE_DEBUG === 'true' || 
    import.meta.env.VITE_DEBUG === '1'
  );

  const isAdmin = user?.role === 'ROLE_ADMIN';

  const navItems = [
    { id: 'overview', label: 'Overview', icon: null },
    { id: 'transfer', label: 'Pay & Transfer', icon: Send },
    { id: 'passbook', label: 'Passbook', icon: ReceiptText },
    { id: 'cards', label: 'Cards', icon: CreditCard }
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs">
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* 1. Left: Brand Logo & Segment Badge */}
          <div className="flex items-center space-x-3 sm:space-x-4">
            <button
              onClick={() => {
                setActiveTab && setActiveTab('overview');
                setMobileMenuOpen(false);
              }}
              className="flex items-center space-x-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a] rounded-xl p-1 -ml-1 cursor-pointer"
              aria-label="IndusInd Bank Home - Switch to Overview"
            >
              <IndusIndLogo size="md" showTagline={true} />
              
              <div className="hidden lg:flex flex-col border-l border-slate-200 pl-3">
                <div className="flex items-center space-x-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#85142a]/10 text-[#85142a] border border-[#85142a]/20">
                    {isAdmin ? 'Admin Console' : 'IndusNet 2.0'}
                  </span>
                  <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded-md bg-amber-50 text-[#85142a] border border-amber-300/60 flex items-center space-x-0.5">
                    <Crown className="w-2.5 h-2.5 text-amber-600" />
                    <span>Pioneer</span>
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 font-medium mt-0.5">Enterprise Digital Banking</p>
              </div>
            </button>
          </div>

          {/* 2. Center: ONE Unified Desktop Navigation Bar */}
          {!isAdmin && (
            <nav 
              className="hidden md:flex items-center space-x-1 bg-slate-100/70 p-1 rounded-2xl border border-slate-200/80"
              aria-label="Main Digital Banking Navigation"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab && setActiveTab(item.id)}
                    className={`
                      flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer
                      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a]
                      ${isActive
                        ? 'bg-white text-[#85142a] shadow-xs font-black'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                      }
                    `}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {Icon && <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#85142a]' : 'text-slate-400'}`} />}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {/* 3. Right: Utility, Alerts, Profile & Logout */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            
            {/* Gateway Debug Badge: ONLY visible when DEBUG / DEV is active */}
            {isDebug && (
              <div 
                className="hidden xl:flex items-center space-x-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-full text-[10px] font-mono font-bold border border-emerald-200"
                title="Development Gateway Live Status"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Gateway 8080</span>
              </div>
            )}

            {/* Notification Bell */}
            {!isAdmin && (
              <div className="relative">
                <button
                  onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                  className="relative p-2.5 text-slate-600 hover:text-[#85142a] hover:bg-rose-50/70 rounded-xl transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-[#85142a]"
                  aria-label={`Security & payment notifications. ${unreadCount} unread.`}
                  aria-expanded={showNotifDropdown}
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-black text-white bg-[#85142a] rounded-full border-2 border-white shadow-xs">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {/* Notifications Dropdown */}
                {showNotifDropdown && (
                  <div 
                    className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 py-2 z-50 animate-in fade-in slide-in-from-top-2"
                    role="region"
                    aria-label="Notification center preview"
                  >
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-rose-50/60 to-white">
                      <div className="flex items-center space-x-2">
                        <span className="font-black text-sm text-[#500a18]">Security &amp; Alerts</span>
                        {unreadCount > 0 && (
                          <span className="text-[10px] font-bold bg-[#85142a] text-white px-2 py-0.5 rounded-full">
                            {unreadCount} unread
                          </span>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          onClick={() => {
                            onMarkAllRead && onMarkAllRead();
                            setShowNotifDropdown(false);
                          }}
                          className="text-xs text-[#85142a] hover:text-[#500a18] font-bold flex items-center space-x-1 cursor-pointer focus:outline-none"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>Mark read</span>
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-500">
                          <Bell className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                          No new notifications.
                        </div>
                      ) : (
                        notifications.slice(0, 6).map((n) => (
                          <div 
                            key={n.id} 
                            className={`p-3.5 text-xs hover:bg-slate-50 transition-colors ${n.status !== 'READ' ? 'bg-rose-50/40 border-l-2 border-[#85142a]' : ''}`}
                          >
                            <div className="flex items-center justify-between font-bold text-slate-800 mb-1">
                              <span className="text-[#500a18]">{n.title}</span>
                              <span className="text-[10px] text-slate-400 font-semibold px-1.5 py-0.5 rounded bg-slate-100">
                                {n.channel || 'ALERT'}
                              </span>
                            </div>
                            <p className="text-slate-600 line-clamp-2 leading-relaxed">{n.message}</p>
                            <span className="text-[10px] text-slate-400 mt-1 block">
                              {n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recent'}
                            </span>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="px-4 py-2.5 border-t border-slate-100 bg-[#fcfbfc] text-center">
                      <button
                        onClick={() => {
                          setShowNotifDropdown(false);
                          onOpenNotifications && onOpenNotifications();
                        }}
                        className="text-xs font-bold text-[#85142a] hover:text-[#500a18] flex items-center justify-center space-x-1 w-full py-1 cursor-pointer"
                      >
                        <span>View All Alerts</span>
                        <ExternalLink className="w-3.5 h-3.5 ml-1" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Profile Drawer Trigger Button */}
            <button
              onClick={onOpenProfileDrawer}
              className="flex items-center space-x-2.5 pl-2 sm:pl-3 border-l border-slate-200 hover:opacity-90 transition-opacity p-1 rounded-xl cursor-pointer focus-visible:ring-2 focus-visible:ring-[#85142a]"
              aria-label="Open Profile and Account Details"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#85142a] to-[#500a18] text-[#cfa052] flex items-center justify-center font-bold text-xs shadow-xs border border-[#cfa052]/40">
                {(user?.name || user?.username || 'IB').substring(0, 2).toUpperCase()}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-black text-slate-900 leading-tight">
                  {user?.name || user?.username || 'Customer'}
                </p>
                <p className="text-[10px] text-[#cfa052] font-black flex items-center space-x-0.5">
                  <Crown className="w-2.5 h-2.5 text-[#cfa052]" />
                  <span>{isAdmin ? 'Administrator' : 'Pioneer Profile'}</span>
                </p>
              </div>
            </button>

            {/* Secure Sign Out */}
            <button
              onClick={onLogout}
              className="p-2 sm:px-3 sm:py-1.5 text-xs font-bold text-[#85142a] hover:text-white bg-rose-50 hover:bg-[#85142a] rounded-xl transition-all border border-rose-200 shadow-xs cursor-pointer focus-visible:ring-2 focus-visible:ring-[#85142a]"
              aria-label="Secure Sign Out"
              title="Secure Sign Out"
            >
              <LogOut className="w-4 h-4 sm:mr-1 inline-block" />
              <span className="hidden sm:inline">Logout</span>
            </button>

            {/* Mobile Navigation Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-600 hover:text-slate-900 rounded-xl"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

          </div>

        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden py-3 border-t border-slate-200 animate-in slide-in-from-top-2">
            <div className="flex flex-col space-y-1">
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
                    className={`flex items-center space-x-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-left ${
                      isActive ? 'bg-[#85142a] text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {Icon && <Icon className="w-4 h-4" />}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

      </div>
    </header>
  );
}
