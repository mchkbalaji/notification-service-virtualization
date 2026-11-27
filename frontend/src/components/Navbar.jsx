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
  Activity,
  CreditCard,
  Send,
  HelpCircle,
  PhoneCall,
  Sparkles,
  Lock,
  Crown
} from 'lucide-react';
import IndusIndLogo from './IndusIndLogo';

export default function Navbar({ 
  user, 
  onLogout, 
  notifications = [], 
  unreadCount = 0, 
  onMarkAllRead,
  onOpenNotifications,
  activeTab,
  setActiveTab
}) {
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const isAdmin = user?.role === 'ROLE_ADMIN';

  return (
    <header className="sticky top-0 z-40 bg-white shadow-xs border-b border-[#eddfe2]">
      
      {/* 1. IndusInd Top Luxury Utility Ribbon */}
      <div className="bg-gradient-to-r from-[#500a18] via-[#670f21] to-[#3a0610] text-white text-[11px] font-medium border-b border-white/10 hidden sm:block">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-8 flex items-center justify-between">
          
          {/* Banking Segment Switcher */}
          <div className="flex items-center space-x-6">
            <span className="text-[#cfa052] font-bold border-b-2 border-[#cfa052] pb-1 cursor-default flex items-center space-x-1">
              <span>Personal</span>
            </span>
            <span className="text-rose-100/70 hover:text-white cursor-pointer transition-colors">
              NRI Banking
            </span>
            <span className="text-[#e5c158] font-bold hover:text-white cursor-pointer transition-colors flex items-center space-x-1">
              <Crown className="w-3 h-3 text-[#e5c158]" />
              <span>Pioneer Wealth</span>
            </span>
            <span className="text-rose-100/70 hover:text-white cursor-pointer transition-colors">
              Corporate &amp; Inclusive
            </span>
          </div>

          {/* Security & Helpline */}
          <div className="flex items-center space-x-5 text-rose-100/90">
            <span className="flex items-center space-x-1.5 text-emerald-300 font-medium">
              <Lock className="w-3 h-3 text-emerald-400" />
              <span>256-bit TLS Encrypted | RBI Regulated</span>
            </span>
            <span>•</span>
            <span className="flex items-center space-x-1 hover:text-white cursor-pointer">
              <PhoneCall className="w-3 h-3 text-[#cfa052]" />
              <span>24x7 Concierge: 1860 267 7777</span>
            </span>
            <span>•</span>
            <button 
              onClick={() => setActiveTab && setActiveTab('ai')}
              className="flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-[#cfa052]/20 text-[#f4e3be] hover:bg-[#cfa052]/30 transition-colors cursor-pointer border border-[#cfa052]/40"
            >
              <Sparkles className="w-3 h-3 text-[#e5c158]" />
              <span className="font-bold">Guardian AI</span>
            </button>
          </div>

        </div>
      </div>

      {/* 2. Main IndusNet Navigation Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Brand Logo & Portal Title */}
          <div 
            className="flex items-center space-x-3.5 cursor-pointer py-2" 
            onClick={() => setActiveTab && setActiveTab('overview')}
          >
            <IndusIndLogo size="md" showTagline={true} />
            <div className="hidden md:flex flex-col border-l border-slate-200 pl-3">
              <div className="flex items-center space-x-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#85142a]/10 text-[#85142a] border border-[#85142a]/20">
                  {isAdmin ? 'Admin Risk Console' : 'IndusNet 2.0'}
                </span>
                <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded-md bg-amber-50 text-[#85142a] border border-amber-300/60 flex items-center space-x-0.5">
                  <Crown className="w-2.5 h-2.5 text-amber-600" />
                  <span>Pioneer Platinum</span>
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium mt-0.5">Enterprise Digital Banking</p>
            </div>
          </div>

          {/* Center Navigation Shortcuts (Customer mode) */}
          {!isAdmin && (
            <div className="hidden lg:flex items-center space-x-1 text-xs font-bold text-slate-700">
              <button
                onClick={() => setActiveTab && setActiveTab('overview')}
                className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer ${
                  activeTab === 'overview'
                    ? 'text-[#85142a] bg-rose-50/80 font-black border-b-2 border-[#85142a]'
                    : 'hover:text-[#85142a] hover:bg-slate-50'
                }`}
              >
                Accounts Overview
              </button>
              <button
                onClick={() => setActiveTab && setActiveTab('transfer')}
                className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center space-x-1.5 ${
                  activeTab === 'transfer'
                    ? 'text-[#85142a] bg-rose-50/80 font-black border-b-2 border-[#85142a]'
                    : 'hover:text-[#85142a] hover:bg-slate-50'
                }`}
              >
                <Send className="w-3.5 h-3.5 text-[#85142a]" />
                <span>IndusPay &amp; Transfer</span>
              </button>
              <button
                onClick={() => setActiveTab && setActiveTab('passbook')}
                className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer ${
                  activeTab === 'passbook'
                    ? 'text-[#85142a] bg-rose-50/80 font-black border-b-2 border-[#85142a]'
                    : 'hover:text-[#85142a] hover:bg-slate-50'
                }`}
              >
                Passbook Statement
              </button>
              <button
                onClick={() => setActiveTab && setActiveTab('cards')}
                className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center space-x-1.5 ${
                  activeTab === 'cards'
                    ? 'text-[#85142a] bg-rose-50/80 font-black border-b-2 border-[#85142a]'
                    : 'hover:text-[#85142a] hover:bg-slate-50'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5 text-[#cfa052]" />
                <span>Pioneer Cards</span>
              </button>
            </div>
          )}

          {/* Right Action Bar */}
          <div className="flex items-center space-x-3.5">
            
            {/* Gateway Health Indicator */}
            <div className="hidden xl:flex items-center space-x-2 px-3 py-1 bg-emerald-50 text-emerald-800 rounded-full text-xs font-bold border border-emerald-200">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span>IndusInd Gateway: 8080 Live</span>
            </div>

            {/* Notification Bell (Live Alerts) */}
            {!isAdmin && (
              <div className="relative">
                <button
                  onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                  className="relative p-2.5 text-slate-600 hover:text-[#85142a] hover:bg-rose-50 rounded-xl transition-all cursor-pointer"
                  title="IndusInd Payment Alerts"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-black text-white bg-[#85142a] rounded-full border-2 border-white shadow-sm animate-pulse">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {/* Dropdown Menu */}
                {showNotifDropdown && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 py-2 z-50 animate-in fade-in slide-in-from-top-2">
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-rose-50/50 to-white">
                      <div className="flex items-center space-x-2">
                        <span className="font-black text-sm text-[#590b1c]">Payment &amp; Security Alerts</span>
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
                          className="text-xs text-[#85142a] hover:text-[#590b1c] font-bold flex items-center space-x-1 cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>Mark all read</span>
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-500">
                          <Bell className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                          No alerts yet. Execute a transfer to receive real-time SMS &amp; in-app alerts!
                        </div>
                      ) : (
                        notifications.slice(0, 6).map((n) => (
                          <div 
                            key={n.id} 
                            className={`p-3.5 text-xs hover:bg-slate-50 transition-colors ${n.status !== 'READ' ? 'bg-rose-50/40 border-l-3 border-[#85142a]' : ''}`}
                          >
                            <div className="flex items-center justify-between font-bold text-slate-800 mb-1">
                              <span className="text-[#590b1c]">{n.title}</span>
                              <span className="text-[10px] text-slate-400 font-semibold px-1.5 py-0.2 rounded bg-slate-100">
                                {n.channel || 'IN_APP'}
                              </span>
                            </div>
                            <p className="text-slate-600 line-clamp-2 leading-relaxed">{n.message}</p>
                            <span className="text-[10px] text-slate-400 mt-1 block">
                              {n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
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
                        className="text-xs font-bold text-[#85142a] hover:text-[#590b1c] flex items-center justify-center space-x-1 w-full py-1 cursor-pointer"
                      >
                        <span>View All Notification Center</span>
                        <ExternalLink className="w-3.5 h-3.5 ml-1" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Customer Profile Capsule */}
            <div className="flex items-center space-x-2.5 pl-3 border-l border-slate-200">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#85142a] to-[#590b1c] text-white flex items-center justify-center font-bold text-xs shadow-sm border border-[#cfa052]/40">
                {isAdmin ? <ShieldCheck className="w-5 h-5 text-amber-300" /> : (
                  <span className="font-black text-[#cfa052]">
                    {(user?.name || user?.username || 'IB').substring(0, 2).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-black text-slate-900 leading-tight">
                  {user?.name || user?.username}
                </p>
                <p className="text-[10px] text-[#cfa052] font-extrabold flex items-center space-x-0.5">
                  <Crown className="w-2.5 h-2.5 text-[#cfa052]" />
                  <span>{isAdmin ? 'System Administrator' : 'IndusInd Pioneer'}</span>
                </p>
              </div>
            </div>

            {/* Logout Button */}
            <button
              onClick={onLogout}
              className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-bold text-[#85142a] hover:text-white bg-rose-50 hover:bg-[#85142a] rounded-xl transition-all border border-rose-200 shadow-xs cursor-pointer"
              title="Secure Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>

          </div>

        </div>
      </div>
    </header>
  );
}
