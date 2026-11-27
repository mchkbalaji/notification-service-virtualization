import React, { useState, useEffect, useCallback } from 'react';
import { ShieldAlert, Clock, LogOut, CheckCircle2 } from 'lucide-react';
import ActionButton from './ActionButton';

/**
 * Banking Session Timeout Warning Dialog
 * Automatically detects inactivity and warns the user before auto-logging out.
 */
export default function SessionTimeoutModal({
  onLogout,
  timeoutMinutes = 15,
  warningMinutes = 2
}) {
  const [showWarning, setShowWarning] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(warningMinutes * 60);

  const resetTimer = useCallback(() => {
    setShowWarning(false);
    setRemainingSeconds(warningMinutes * 60);
  }, [warningMinutes]);

  useEffect(() => {
    let idleTimer;
    let countdownInterval;

    const totalMs = timeoutMinutes * 60 * 1000;
    const warningMs = (timeoutMinutes - warningMinutes) * 60 * 1000;

    const startIdleTimer = () => {
      clearTimeout(idleTimer);
      clearInterval(countdownInterval);

      // Warning trigger
      idleTimer = setTimeout(() => {
        setShowWarning(true);
        setRemainingSeconds(warningMinutes * 60);

        countdownInterval = setInterval(() => {
          setRemainingSeconds((prev) => {
            if (prev <= 1) {
              clearInterval(countdownInterval);
              onLogout();
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }, warningMs);
    };

    const activityEvents = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    const handleActivity = () => {
      if (!showWarning) {
        startIdleTimer();
      }
    };

    activityEvents.forEach((event) => {
      window.addEventListener(event, handleActivity, { passive: true });
    });

    startIdleTimer();

    return () => {
      clearTimeout(idleTimer);
      clearInterval(countdownInterval);
      activityEvents.forEach((event) => {
        window.removeEventListener(event, handleActivity);
      });
    };
  }, [timeoutMinutes, warningMinutes, showWarning, onLogout]);

  if (!showWarning) return null;

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const formattedTime = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="session-timeout-title"
      aria-describedby="session-timeout-desc"
    >
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-200 text-center space-y-4">
        
        <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-700 mx-auto flex items-center justify-center border border-amber-200 shadow-inner">
          <Clock className="w-7 h-7 text-amber-600 animate-pulse" />
        </div>

        <div className="space-y-1">
          <h2 id="session-timeout-title" className="text-lg font-black text-slate-900">
            Session Expiring Soon
          </h2>
          <p id="session-timeout-desc" className="text-xs text-slate-500 leading-relaxed">
            For your digital banking security, your IndusNet session will automatically log out due to inactivity in:
          </p>
        </div>

        <div className="py-2.5 px-4 bg-rose-50/60 rounded-xl border border-rose-200 inline-block font-mono font-black text-2xl text-[#85142a]">
          {formattedTime}
        </div>

        <p className="text-[11px] text-slate-400">
          Any unsaved payment entries will be securely cleared.
        </p>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <ActionButton
            variant="primary"
            onClick={resetTimer}
            fullWidth
            icon={CheckCircle2}
          >
            Stay Logged In
          </ActionButton>

          <ActionButton
            variant="secondary"
            onClick={onLogout}
            fullWidth
            icon={LogOut}
          >
            Sign Out Now
          </ActionButton>
        </div>

      </div>
    </div>
  );
}
