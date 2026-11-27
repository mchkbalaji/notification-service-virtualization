import React from 'react';
import { Home, Send, ReceiptText, CreditCard, User } from 'lucide-react';

/**
 * Mobile-First Bottom Navigation Bar
 * Fixed at the bottom of the screen on mobile devices for easy single-thumb banking navigation.
 */
export default function BottomNav({
  activeTab = 'overview',
  setActiveTab,
  onOpenProfileDrawer
}) {
  const tabs = [
    { id: 'overview', label: 'Overview', icon: Home },
    { id: 'transfer', label: 'Transfer', icon: Send },
    { id: 'passbook', label: 'Passbook', icon: ReceiptText },
    { id: 'cards', label: 'Cards', icon: CreditCard }
  ];

  return (
    <nav 
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1 shadow-lg"
      aria-label="Mobile Navigation Bar"
    >
      <div className="flex items-center justify-around">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-all duration-150 flex-1 cursor-pointer
                ${isActive 
                  ? 'text-[#85142a] font-extrabold' 
                  : 'text-slate-400 hover:text-slate-700'
                }
              `}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'text-[#85142a]' : 'text-slate-400'}`} />
              <span className="text-[10px] tracking-tight">{tab.label}</span>
            </button>
          );
        })}

        {/* Profile Trigger */}
        <button
          onClick={onOpenProfileDrawer}
          className="flex flex-col items-center justify-center py-1.5 px-3 rounded-xl text-slate-400 hover:text-slate-700 transition-all flex-1 cursor-pointer"
          aria-label="Open profile and account details"
        >
          <User className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] tracking-tight">Profile</span>
        </button>
      </div>
    </nav>
  );
}
