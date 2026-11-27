import React, { useState, useEffect, useRef } from 'react';
import {
  Smartphone,
  Mail,
  MessageSquare,
  X,
  Minimize2,
  Maximize2,
  ArrowLeft,
  Wifi,
  WifiOff,
  Clock,
  ShieldAlert
} from 'lucide-react';
import { formatINR } from '../utils/formatters';

/**
 * SimulatedPhone - Floating Virtual Mobile Device (Bottom-Right Corner)
 * Replaces abstract in-app bells/toasts with a realistic phone screen that displays
 * SMS & Email messages actually delivered through WireMock (Port 8082).
 */
export default function SimulatedPhone({
  messages = [],
  notifStatus = 'UP',
  deliveryStatus = null,
  onClearAll
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedMsg, setSelectedMsg] = useState(null);
  const [readIds, setReadIds] = useState(() => new Set());
  const prevCountRef = useRef(0);

  // Auto-wake (expand) phone whenever a new SMS/Email arrives from WireMock
  useEffect(() => {
    if (messages.length > prevCountRef.current) {
      setIsExpanded(true);
    }
    prevCountRef.current = messages.length;
  }, [messages.length]);

  // Keep selectedMsg synced or cleared if messages were wiped
  useEffect(() => {
    if (messages.length === 0) {
      setSelectedMsg(null);
    }
  }, [messages.length]);

  const unreadCount = messages.filter(m => !readIds.has(m.id)).length;
  const pendingRetry = deliveryStatus?.pendingRetries?.[0];

  const handleOpenMessage = (msg) => {
    setSelectedMsg(msg);
    setReadIds(prev => {
      const next = new Set(prev);
      next.add(msg.id);
      return next;
    });
  };

  const handleClear = (e) => {
    if (e) e.stopPropagation();
    setSelectedMsg(null);
    setReadIds(new Set());
    if (onClearAll) onClearAll();
  };

  const formatTime = (isoOrDate) => {
    if (!isoOrDate) return 'Just now';
    try {
      return new Date(isoOrDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return 'Just now';
    }
  };

  // Minimized Floating Phone Pill
  if (!isExpanded) {
    return (
      <div className="fixed bottom-5 right-5 z-40">
        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          className={`flex items-center space-x-2.5 px-4 py-2.5 rounded-full shadow-2xl border text-xs font-bold transition-all cursor-pointer ${
            notifStatus === 'DOWN'
              ? 'bg-slate-900 text-white border-rose-500/70 hover:bg-slate-800'
              : 'bg-slate-900 text-white border-indigo-400/50 hover:bg-slate-800'
          }`}
          title="Open Virtual Mobile Phone (WireMock SMS & Email Inbox)"
        >
          <span className={`w-2.5 h-2.5 rounded-full ${
            notifStatus === 'DOWN' ? 'bg-rose-500 animate-pulse' :
            notifStatus === 'DEGRADED_SLOW' ? 'bg-amber-400' :
            'bg-emerald-400'
          }`} />
          <Smartphone className="w-4 h-4 text-indigo-300" />
          <span>Virtual Phone</span>
          {unreadCount > 0 ? (
            <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold">
              {unreadCount} new
            </span>
          ) : (
            <span className="text-[10px] font-mono text-slate-400">
              {messages.length} msg{messages.length === 1 ? '' : 's'}
            </span>
          )}
          <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 w-[335px] sm:w-[355px] bg-slate-950 rounded-[30px] p-2.5 shadow-2xl border-2 border-slate-700/80 text-slate-900 animate-in fade-in slide-in-from-bottom-4">
      {/* Inner Mobile Screen */}
      <div className="bg-slate-50 rounded-[22px] overflow-hidden flex flex-col h-[460px] border border-slate-800">
        {/* Top Phone Status Bar & Notch */}
        <div className="bg-slate-900 text-white px-3.5 pt-2 pb-2.5 space-y-2">
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
            <span className="flex items-center space-x-1">
              {notifStatus === 'DOWN' ? (
                <>
                  <WifiOff className="w-3 h-3 text-rose-400" />
                  <span className="text-rose-300 font-bold">No Signal (8082 Down)</span>
                </>
              ) : notifStatus === 'DEGRADED_SLOW' ? (
                <>
                  <Wifi className="w-3 h-3 text-amber-400" />
                  <span className="text-amber-300 font-bold">INDUS-SIM 3G (Slow)</span>
                </>
              ) : (
                <>
                  <Wifi className="w-3 h-3 text-emerald-400" />
                  <span className="text-emerald-300 font-bold">INDUS-SIM 5G</span>
                </>
              )}
            </span>
            <div className="w-12 h-1.5 rounded-full bg-slate-700" />
            <span>WireMock</span>
          </div>

          {/* Phone App Header Bar */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {selectedMsg ? (
                <button
                  type="button"
                  onClick={() => setSelectedMsg(null)}
                  className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer flex items-center space-x-1 text-[11px] font-bold"
                  title="Back to inbox"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              ) : (
                <div className="flex items-center space-x-1.5">
                  <Smartphone className="w-4 h-4 text-indigo-300" />
                  <span className="text-xs font-extrabold tracking-tight">SMS &amp; Mail Inbox</span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                      {unreadCount}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
                title="Minimize phone"
                aria-label="Minimize virtual phone"
              >
                <Minimize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/40 text-rose-200 cursor-pointer"
                title="Clear all messages on phone"
                aria-label="Clear all messages on phone"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Carrier / Retry Banner inside Phone when Port 8082 is Down */}
        {(notifStatus === 'DOWN' || pendingRetry) && (
          <div className="px-3 py-2 bg-rose-50 border-b border-rose-200 text-[11px] text-rose-900 flex items-center space-x-2">
            <Clock className="w-3.5 h-3.5 text-rose-600 shrink-0 animate-pulse" />
            <span>
              {pendingRetry
                ? `Retry #${(pendingRetry.retryCount || 0) + 1}/${pendingRetry.maxRetries || 3} for ${pendingRetry.transactionReference} ${pendingRetry.secondsUntilNextRetry > 0 ? `in ${pendingRetry.secondsUntilNextRetry}s` : 'now...'}`
                : 'SMS/Mail Gateway (8082) offline — new messages paused'}
            </span>
          </div>
        )}

        {/* Phone Body: Either Detail View OR Message List OR Blank Screen */}
        {selectedMsg ? (
          <div className="flex-1 overflow-y-auto p-3.5 bg-white space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                selectedMsg.channel?.includes('EMAIL') && !selectedMsg.channel?.includes('SMS')
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-indigo-100 text-indigo-800'
              }`}>
                {selectedMsg.channel?.includes('EMAIL') && !selectedMsg.channel?.includes('SMS') ? (
                  <Mail className="w-3 h-3" />
                ) : (
                  <MessageSquare className="w-3 h-3" />
                )}
                <span>{selectedMsg.channel || 'SMS & EMAIL'}</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">{formatTime(selectedMsg.createdAt)}</span>
            </div>

            <div className="border-b border-slate-100 pb-2.5">
              <h4 className="text-sm font-extrabold text-slate-900 leading-snug">{selectedMsg.title}</h4>
              <p className="text-[11px] text-slate-500 mt-1">
                From: <strong className="text-slate-700">INDUS-BANK</strong> • To: <span className="font-mono">{selectedMsg.customerEmail || selectedMsg.accountNumber || 'Customer'}</span>
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
              {selectedMsg.message}
            </div>

            <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-100 space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">Reference:</span>
                <span className="font-mono font-bold text-slate-800">{selectedMsg.transactionReference || '—'}</span>
              </div>
              {Number(selectedMsg.amount) > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Amount:</span>
                  <span className="font-mono font-bold text-[#85142a]">{formatINR(selectedMsg.amount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Account / Target:</span>
                <span className="font-mono text-slate-700">{selectedMsg.accountNumber || 'INDUS100200300'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Simulated By:</span>
                <span className="font-mono font-semibold text-indigo-700">WireMock :8082 (HTTP 201)</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedMsg(null)}
              className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              Close Message
            </button>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-slate-400 space-y-3 bg-slate-50">
            <div className="w-12 h-12 rounded-2xl bg-slate-200/70 flex items-center justify-center">
              <MessageSquare className="w-6 h-6 text-slate-400" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold text-slate-600">No SMS or Emails Yet</p>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                This virtual phone receives real SMS &amp; Email reports from WireMock (<code className="font-mono">8082</code>) whenever you request an OTP, make a transfer, or trigger a fraud alert.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto divide-y divide-slate-200/70 bg-white">
            {messages.map((msg) => {
              const isUnread = !readIds.has(msg.id);
              const isSecurity = msg.type === 'SECURITY_ALERT';
              const isEmailOnly = msg.channel === 'EMAIL';
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => handleOpenMessage(msg)}
                  className={`w-full text-left p-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                    isUnread ? 'bg-indigo-50/40' : ''
                  }`}
                >
                  <div className="flex items-start space-x-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      isSecurity ? 'bg-amber-100 text-amber-700' :
                      msg.type === 'CREDIT_ALERT' ? 'bg-emerald-100 text-emerald-700' :
                      'bg-indigo-100 text-indigo-700'
                    }`}>
                      {isSecurity ? <ShieldAlert className="w-4 h-4" /> :
                       isEmailOnly ? <Mail className="w-4 h-4" /> :
                       <MessageSquare className="w-4 h-4" />}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-extrabold text-slate-900 truncate flex items-center space-x-1">
                          {isUnread && <span className="w-1.5 h-1.5 rounded-full bg-rose-600 inline-block shrink-0" />}
                          <span className="truncate">{msg.title}</span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          {formatTime(msg.createdAt)}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5 leading-snug">
                        {msg.message}
                      </p>

                      <div className="mt-1 flex items-center justify-between text-[10px] font-mono text-slate-400">
                        <span>{msg.channel || 'SMS & EMAIL'}</span>
                        <span>
                          {Number(msg.amount) > 0 ? `${formatINR(msg.amount)} • ` : ''}
                          {msg.transactionReference || ''}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Phone Bottom Home Indicator */}
        <div className="bg-white border-t border-slate-100 py-1.5 flex items-center justify-center">
          <div className="w-20 h-1 rounded-full bg-slate-300" />
        </div>
      </div>
    </div>
  );
}
