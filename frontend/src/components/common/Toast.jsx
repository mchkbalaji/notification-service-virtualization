import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X, Bell } from 'lucide-react';

/**
 * Accessible Floating Toast Notification
 */
export default function Toast({
  toast,
  onDismiss
}) {
  if (!toast) return null;

  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss();
    }, toast.duration || 5000);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  const typeConfig = {
    success: {
      bg: 'bg-emerald-950 text-white border-emerald-500/40',
      icon: CheckCircle2,
      iconColor: 'text-emerald-400',
      badge: 'Success'
    },
    error: {
      bg: 'bg-rose-950 text-white border-red-500/40',
      icon: AlertCircle,
      iconColor: 'text-red-400',
      badge: 'Security Notice'
    },
    info: {
      bg: 'bg-[#1e090f] text-white border-[#cfa052]/40',
      icon: Bell,
      iconColor: 'text-[#cfa052]',
      badge: 'IndusInd Alert'
    }
  };

  const current = typeConfig[toast.type || 'info'];
  const Icon = current.icon;

  return (
    <div 
      className="fixed bottom-6 right-6 z-50 max-w-sm w-full animate-in slide-in-from-bottom-5 duration-300"
      role="alert"
      aria-live="assertive"
    >
      <div className={`p-4 rounded-2xl shadow-2xl border ${current.bg} flex items-start gap-3`}>
        <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0">
          <Icon className={`w-5 h-5 ${current.iconColor}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-[#cfa052]">
              {toast.title || current.badge}
            </span>
            <button
              onClick={onDismiss}
              className="text-white/60 hover:text-white p-0.5 rounded-md cursor-pointer focus:outline-none"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-rose-100/90 mt-1 leading-relaxed">
            {toast.message}
          </p>
        </div>
      </div>
    </div>
  );
}
