import React, { useState } from 'react';
import {
  Activity,
  Zap,
  RefreshCw,
  Trash2,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Send,
  ShieldAlert,
  Timer,
  X
} from 'lucide-react';
import { api } from '../services/api';
import { formatINR } from '../utils/formatters';

export default function WireMockLab({
  isModal = false,
  onClose,
  notifStatus = 'UP',
  deliveryStatus = null,
  wireMockRequests = [],
  currentDelay = 0,
  chaosType = null,
  tempGlitchEnabled = false,
  onToggleTempGlitch,
  glitchCountdown = null,
  onRestoreNormal,
  onInjectLatency,
  onInject503,
  onInjectTcpReset,
  onRefreshSync,
  onRetryNow
}) {
  const [actionMsg, setActionMsg] = useState(null);
  const [selectedReq, setSelectedReq] = useState(null);
  const [activeSubView, setActiveSubView] = useState('retries'); // 'retries' | 'journal'
  const [sendingTest, setSendingTest] = useState(false);

  const showToast = (text, tone = 'info') => {
    setActionMsg({ text, tone });
    setTimeout(() => setActionMsg(null), 4500);
  };

  // Show POST/PUT notification dispatches cleanly in Request Log
  const displayedRequests = wireMockRequests.filter(entry => {
    const m = entry.request?.method;
    return m === 'POST' || m === 'PUT' || m === 'DELETE' || m === 'PATCH';
  });

  const pendingRetries = deliveryStatus?.pendingRetries || [];
  const recentDeliveries = deliveryStatus?.recentDeliveries || [];

  const handleNormalClick = async () => {
    try {
      await onRestoreNormal?.();
      showToast('Normal mode active (0ms delay, HTTP 200/201 OK).', 'success');
    } catch (err) {
      showToast('Failed to restore normal mode: ' + err.message, 'error');
    }
  };

  const handleSlowClick = async () => {
    try {
      await onInjectLatency?.(2200, '+2.2s Slow');
      showToast(
        tempGlitchEnabled
          ? '+2.2s Slow active for 15s (auto-recovers to Normal).'
          : '+2.2s Slow downlink active (succeeds under 3s timeout, no retry needed).',
        'warn'
      );
    } catch (err) {
      showToast('Failed to set slow delay: ' + err.message, 'error');
    }
  };

  const handleTimeoutClick = async () => {
    try {
      await onInjectLatency?.(4500, '+4.5s Timeout');
      showToast(
        tempGlitchEnabled
          ? '+4.5s Timeout active for 15s — backend retries every 10s until recovery.'
          : '+4.5s Timeout active (>3s backend timeout) — triggers 10s auto-retries.',
        'warn'
      );
    } catch (err) {
      showToast('Failed to inject timeout: ' + err.message, 'error');
    }
  };

  const handle503Click = async () => {
    try {
      await onInject503?.();
      showToast(
        tempGlitchEnabled
          ? '503 Outage active for 15s — backend retries every 10s until auto-recovery.'
          : '503 Outage active — instant rejection triggers 10s auto-retries.',
        'warn'
      );
    } catch (err) {
      showToast('Failed to inject 503 outage: ' + err.message, 'error');
    }
  };

  const handleTcpClick = async () => {
    try {
      await onInjectTcpReset?.();
      showToast(
        tempGlitchEnabled
          ? 'TCP Reset active for 15s — backend retries every 10s until auto-recovery.'
          : 'TCP Reset active — dropped socket triggers 10s auto-retries.',
        'warn'
      );
    } catch (err) {
      showToast('Failed to inject TCP Reset: ' + err.message, 'error');
    }
  };

  const handleSendTestAlert = async () => {
    setSendingTest(true);
    try {
      const res = await api.dispatchTestNotification();
      showToast(
        `Dispatched test alert (${res?.transactionReference || 'TEST'}) through backend NotificationClient!`,
        'info'
      );
      await onRefreshSync?.();
    } catch (err) {
      showToast('Failed to dispatch test notification: ' + err.message, 'error');
    } finally {
      setSendingTest(false);
    }
  };

  const handleClearJournal = async () => {
    try {
      await api.clearWireMockRequests();
      setSelectedReq(null);
      showToast('WireMock request log cleared.', 'info');
      await onRefreshSync?.();
    } catch (err) {
      showToast('Failed to clear log: ' + err.message, 'error');
    }
  };

  const handleRetryQueueNow = async () => {
    try {
      await onRetryNow?.();
      showToast('Triggered immediate retry of queued notifications.', 'info');
    } catch (err) {
      showToast('Retry failed: ' + err.message, 'error');
    }
  };

  const formatJson = (raw) => {
    if (!raw) return '—';
    try {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return JSON.stringify(parsed, null, 2);
    } catch {
      return String(raw);
    }
  };

  const isHealthyMode = !chaosType && currentDelay === 0;
  const isSlowMode = !chaosType && currentDelay >= 1500 && currentDelay < 3500;
  const isTimeoutMode = !chaosType && currentDelay >= 3500;
  const is503Mode = chaosType === '503';
  const isTcpMode = chaosType === 'TCP_RESET';

  return (
    <div className={isModal ? 'bg-slate-50 rounded-3xl max-w-5xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 space-y-5' : 'space-y-5'}>
      {/* 1. Clean Header & Live Topology Strip */}
      <div className="bg-gradient-to-r from-slate-900 via-[#3b0b19] to-indigo-950 text-white rounded-3xl p-5 border border-indigo-400/30 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                WireMock 3.13.2 • Port 8082
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 text-emerald-200 flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Live Auto-Sync</span>
              </span>
              {glitchCountdown && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/30 text-amber-200 border border-amber-400/50 animate-pulse font-mono">
                  Glitch ({glitchCountdown.modeLabel}) → Normal in {glitchCountdown.secondsLeft}s
                </span>
              )}
            </div>
            <h2 className="text-xl font-extrabold tracking-tight">
              WireMock Notification Virtualization Lab
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Simulate network latency or outages on port <code className="text-amber-300">8082</code> and watch the backend protect payments while retrying SMS/Email delivery every 10 seconds.
            </p>
          </div>

          {isModal && onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
              aria-label="Close WireMock Lab"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Simplified Live Topology Strip */}
        <div className="mt-4 pt-3.5 border-t border-white/10 flex flex-wrap items-center gap-2 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 font-mono">
            React UI <span className="text-slate-300">:5173</span>
          </div>
          <ArrowRight className="w-4 h-4 text-indigo-300" />
          <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 font-mono">
            API Gateway <span className="text-emerald-300">:8080</span>
          </div>
          <ArrowRight className="w-4 h-4 text-indigo-300" />
          <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 font-mono">
            Transaction Service <span className="text-emerald-300">:8081</span>
          </div>
          <ArrowRight className="w-4 h-4 text-amber-300" />
          <div className="px-3 py-1.5 rounded-xl bg-indigo-500/30 border border-indigo-400/50 font-mono font-bold text-indigo-100 flex items-center space-x-2">
            <span>WireMock :8082</span>
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
              isHealthyMode && notifStatus === 'UP'
                ? 'bg-emerald-500/30 text-emerald-200'
                : isSlowMode
                ? 'bg-amber-500/30 text-amber-200'
                : 'bg-rose-500/40 text-rose-200'
            }`}>
              {is503Mode ? '503 OUTAGE' : isTcpMode ? 'TCP DROP' : isTimeoutMode ? 'TIMEOUT +4.5s' : isSlowMode ? 'SLOW +2.2s' : 'HEALTHY'}
            </span>
          </div>
        </div>
      </div>

      {actionMsg && (
        <div className={`p-3 rounded-2xl border text-xs font-semibold flex items-center justify-between ${
          actionMsg.tone === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' :
          actionMsg.tone === 'warn' ? 'bg-amber-50 border-amber-200 text-amber-900' :
          actionMsg.tone === 'error' ? 'bg-rose-50 border-rose-200 text-rose-900' :
          'bg-indigo-50 border-indigo-200 text-indigo-900'
        }`}>
          <span>{actionMsg.text}</span>
          <button onClick={() => setActionMsg(null)} className="text-xs font-bold opacity-60 hover:opacity-100 cursor-pointer">✕</button>
        </div>
      )}

      {/* 2. Fault Mode & Temporary Glitch Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 flex items-center space-x-2">
              <Zap className="w-4 h-4 text-amber-600" />
              <span>Fault &amp; Latency Controls</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose how WireMock responds on port <code className="font-mono">8082</code>, then pay a transaction or send a test alert.
            </p>
          </div>

          {/* Temporary Glitch 15s Switch */}
          <label className={`flex items-center space-x-2.5 px-3.5 py-2 rounded-xl border cursor-pointer select-none transition-colors ${
            tempGlitchEnabled
              ? 'bg-indigo-50 border-indigo-300 text-indigo-950'
              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
          }`}>
            <Timer className={`w-4 h-4 ${tempGlitchEnabled ? 'text-indigo-600' : 'text-slate-400'}`} />
            <div className="text-xs">
              <div className="font-bold leading-tight">Temporary Glitch (15s)</div>
              <div className="text-[10px] text-slate-500">Auto-recover faults to Normal</div>
            </div>
            <input
              type="checkbox"
              checked={tempGlitchEnabled}
              onChange={(e) => onToggleTempGlitch?.(e.target.checked)}
              className="sr-only"
            />
            <span className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
              tempGlitchEnabled ? 'bg-indigo-600 justify-end' : 'bg-slate-300 justify-start'
            }`}>
              <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
            </span>
          </label>
        </div>

        {/* Active 15s Auto-Recovery Countdown Banner */}
        {glitchCountdown && (
          <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center space-x-2.5 text-xs text-indigo-950">
              <Clock className="w-4 h-4 text-indigo-600 animate-pulse shrink-0" />
              <span>
                <strong>{glitchCountdown.modeLabel}</strong> active — automatically restoring to <strong>Normal Mode</strong> in{' '}
                <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white font-mono font-bold">
                  {glitchCountdown.secondsLeft}s
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={handleNormalClick}
              className="px-3 py-1.5 rounded-lg bg-white hover:bg-indigo-100 text-indigo-800 border border-indigo-300 text-xs font-bold cursor-pointer"
            >
              Recover Now
            </button>
          </div>
        )}

        {/* 5 Clean Mode Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <button
            type="button"
            onClick={handleNormalClick}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
              isHealthyMode
                ? 'bg-emerald-50 border-emerald-300 ring-2 ring-emerald-200'
                : 'bg-slate-50 border-slate-200 hover:bg-emerald-50/50'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 mb-1.5" />
            <div className="text-xs font-bold text-slate-900">Normal Mode</div>
            <div className="text-[11px] text-slate-500 mt-0.5">0ms • 200/201 OK</div>
          </button>

          <button
            type="button"
            onClick={handleSlowClick}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
              isSlowMode
                ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-200'
                : 'bg-slate-50 border-slate-200 hover:bg-amber-50/50'
            }`}
          >
            <Clock className="w-4 h-4 text-amber-600 mb-1.5" />
            <div className="text-xs font-bold text-slate-900">+2.2s Slow</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Succeeds (under 3s limit)</div>
          </button>

          <button
            type="button"
            onClick={handleTimeoutClick}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
              isTimeoutMode
                ? 'bg-orange-50 border-orange-300 ring-2 ring-orange-200'
                : 'bg-slate-50 border-slate-200 hover:bg-orange-50/50'
            }`}
          >
            <Clock className="w-4 h-4 text-orange-600 mb-1.5" />
            <div className="text-xs font-bold text-slate-900">+4.5s Timeout</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Exceeds 3s → 10s retries</div>
          </button>

          <button
            type="button"
            onClick={handle503Click}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
              is503Mode
                ? 'bg-rose-50 border-rose-300 ring-2 ring-rose-200'
                : 'bg-slate-50 border-slate-200 hover:bg-rose-50/50'
            }`}
          >
            <AlertTriangle className="w-4 h-4 text-rose-600 mb-1.5" />
            <div className="text-xs font-bold text-slate-900">503 Outage</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Instant error → 10s retries</div>
          </button>

          <button
            type="button"
            onClick={handleTcpClick}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
              isTcpMode
                ? 'bg-purple-50 border-purple-300 ring-2 ring-purple-200'
                : 'bg-slate-50 border-slate-200 hover:bg-purple-50/50'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-purple-600 mb-1.5" />
            <div className="text-xs font-bold text-slate-900">TCP Reset</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Drop socket → 10s retries</div>
          </button>
        </div>

        {/* Quick Test Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <button
            type="button"
            onClick={handleSendTestAlert}
            disabled={sendingTest}
            className="py-2 px-4 rounded-xl bg-[#85142a] hover:bg-[#670f21] disabled:opacity-60 text-white text-xs font-bold flex items-center space-x-2 cursor-pointer transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{sendingTest ? 'Dispatching...' : 'Send Test SMS Alert'}</span>
          </button>

          {pendingRetries.length > 0 && (
            <button
              type="button"
              onClick={handleRetryQueueNow}
              className="py-2 px-4 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-xs font-bold flex items-center space-x-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Pending Now ({pendingRetries.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* 3. Simplified Bottom View: Delivery & Retries (Default) + WireMock Request Log */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSubView('retries')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center space-x-1.5 ${
                activeSubView === 'retries'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${pendingRetries.length > 0 ? 'animate-spin' : ''}`} />
              <span>
                Delivery &amp; Retries ({pendingRetries.length} retrying)
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubView('journal')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center space-x-1.5 ${
                activeSubView === 'journal'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>WireMock Request Log ({displayedRequests.length})</span>
            </button>
          </div>

          {activeSubView === 'journal' && displayedRequests.length > 0 && (
            <button
              type="button"
              onClick={handleClearJournal}
              className="flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Log</span>
            </button>
          )}
        </div>

        {activeSubView === 'retries' && (
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {recentDeliveries.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No notifications dispatched yet. Trigger a payment or click <strong>Send Test SMS Alert</strong> above.
              </div>
            ) : (
              recentDeliveries.map((d) => {
                const isPending = d.status === 'RETRY_SCHEDULED' || d.status === 'RETRYING' || d.status === 'DISPATCHING';
                const isSuccess = d.status === 'DELIVERED' || d.status === 'RECOVERED_ON_RETRY';
                const isSlow = d.status === 'DELIVERED_SLOW';
                return (
                  <div key={d.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">{d.label}</span>
                        <span className="font-mono text-[11px] text-slate-500">{d.transactionReference}</span>
                        {Number(d.amount) > 0 && (
                          <span className="font-mono text-[11px] font-bold text-[#85142a]">{formatINR(d.amount)}</span>
                        )}
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-mono ${
                          isSuccess ? 'bg-emerald-100 text-emerald-800' :
                          isSlow ? 'bg-amber-100 text-amber-800' :
                          isPending ? 'bg-indigo-100 text-indigo-800' :
                          'bg-rose-100 text-rose-800'
                        }`}>
                          {d.status === 'RECOVERED_ON_RETRY' ? 'RECOVERED ON RETRY' :
                           d.status === 'RETRY_SCHEDULED' ? 'WAITING TO RETRY' :
                           d.status === 'FAILED_OUTBOX_SAVED' ? 'FAILED (MAX RETRIES)' :
                           d.status}
                        </span>
                      </div>

                      {d.lastError && (
                        <div className="text-[11px] text-rose-700 font-mono">
                          Fault: {d.lastError}
                        </div>
                      )}
                    </div>

                    {/* Clear Retry Count + Live Countdown Timer */}
                    <div className="flex items-center space-x-2 shrink-0">
                      {d.status === 'RETRY_SCHEDULED' && (
                        <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-950 border border-amber-300 font-mono font-bold text-[11px] flex items-center space-x-1.5">
                          <Clock className="w-3.5 h-3.5 text-amber-700 animate-pulse" />
                          <span>
                            Retry #{(d.retryCount || 0) + 1}/{d.maxRetries || 3} •{' '}
                            {d.secondsUntilNextRetry > 0 ? `${d.secondsUntilNextRetry}s` : 'Retrying...'}
                          </span>
                        </span>
                      )}

                      {d.status === 'RETRYING' && (
                        <span className="px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-900 font-mono font-bold text-[11px]">
                          Sending Retry #{d.retryCount}/{d.maxRetries || 3}...
                        </span>
                      )}

                      {d.status === 'RECOVERED_ON_RETRY' && (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono font-bold text-[11px]">
                          Succeeded on Retry #{d.retryCount} ({d.latencyMs}ms)
                        </span>
                      )}

                      {(d.status === 'DELIVERED' || d.status === 'DELIVERED_SLOW') && (
                        <span className="font-mono text-[11px] text-slate-500">
                          Attempt 1 • {d.latencyMs}ms
                        </span>
                      )}

                      {d.status === 'FAILED_OUTBOX_SAVED' && (
                        <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 font-mono font-bold text-[11px]">
                          Stopped after {d.maxRetries || 3} retries
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeSubView === 'journal' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {displayedRequests.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No POST/PUT notification requests logged in WireMock yet.
                </div>
              ) : (
                displayedRequests.map((entry) => {
                  const req = entry.request || {};
                  const res = entry.response || {};
                  const isSelected = selectedReq?.id === entry.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setSelectedReq(entry)}
                      className={`w-full text-left p-3.5 hover:bg-slate-50 transition-colors cursor-pointer ${
                        isSelected ? 'bg-indigo-50/70 border-l-4 border-indigo-600' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center space-x-2 min-w-0">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-100 text-indigo-800">
                            {req.method}
                          </span>
                          <span className="font-mono text-xs font-bold text-slate-900 truncate">{req.url}</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                          res.status >= 500 || !res.status ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {res.status || 'FAULT'}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                        <span className="truncate">{entry.stubMapping?.name || 'Matched Stub'}</span>
                        <span className="font-mono flex-shrink-0 ml-2">
                          {req.loggedDateString ? new Date(req.loggedDateString).toLocaleTimeString() : ''}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="p-4 bg-slate-900 text-slate-100 max-h-80 overflow-y-auto font-mono text-[11px] space-y-3">
              {selectedReq ? (
                <>
                  <div>
                    <div className="text-emerald-300 font-bold mb-1">Request Sent to WireMock (:8082)</div>
                    <pre className="bg-black/40 p-3 rounded-xl overflow-x-auto whitespace-pre-wrap break-all">
                      {formatJson(selectedReq.request?.body)}
                    </pre>
                  </div>
                  <div>
                    <div className="text-amber-300 font-bold mb-1">WireMock Response (HTTP {selectedReq.response?.status || 'FAULT'})</div>
                    <pre className="bg-black/40 p-3 rounded-xl overflow-x-auto whitespace-pre-wrap break-all">
                      {formatJson(selectedReq.response?.body)}
                    </pre>
                  </div>
                </>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-xs font-sans py-12">
                  Select a request on the left to inspect its JSON payload and WireMock response.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
