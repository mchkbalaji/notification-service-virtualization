import React, { useState, useEffect, useRef, useCallback } from 'react';
import AppHeader from './components/dashboard/AppHeader';
import Login from './components/Login';
import Register from './components/Register';
import AdminLogin from './components/AdminLogin';
import CustomerDashboard from './components/CustomerDashboard';
import AdminDashboard from './components/AdminDashboard';
import WireMockLab from './components/WireMockLab';
import SimulatedPhone from './components/SimulatedPhone';
import SessionTimeoutModal from './components/common/SessionTimeoutModal';
import { TokenStorage, api } from './services/api';
import { PhoneCall, Crown, Shield, Globe, X } from 'lucide-react';

const CHAOS_MAPPING_ID = '99999999-0000-0000-0000-000000000503';

export default function App() {
  const [user, setUser] = useState(() => TokenStorage.getUser());
  const [activeTab, setActiveTab] = useState('overview');
  const [phoneMessages, setPhoneMessages] = useState([]);
  const [notifStatus, setNotifStatus] = useState('UP'); // 'UP' | 'DEGRADED_SLOW' | 'DOWN'
  const [deliveryStatus, setDeliveryStatus] = useState(null);
  const [recoveredBanner, setRecoveredBanner] = useState(null);
  const [profileDrawerOpen, setProfileDrawerOpen] = useState(false);
  const [prefillLoginId, setPrefillLoginId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [showSecurityTipsModal, setShowSecurityTipsModal] = useState(false);
  const [showWireMockLab, setShowWireMockLab] = useState(false);

  // Global WireMock chaos & Temporary Glitch (15s auto-recover) state
  const [tempGlitchEnabled, setTempGlitchEnabled] = useState(false);
  const [glitchCountdown, setGlitchCountdown] = useState(null); // { modeLabel, secondsLeft } | null
  const [wireMockRequests, setWireMockRequests] = useState([]);
  const [wireMockDelay, setWireMockDelay] = useState(0);
  const [wireMockChaosType, setWireMockChaosType] = useState(null); // null | '503' | 'TCP_RESET'

  const phoneClearedAfterMsRef = useRef(Date.now());
  const isFetchingFeedRef = useRef(false);
  const prevPendingIdsRef = useRef(new Set());
  const isRestoringNormalRef = useRef(false);

  // Path routing: /login, /register, /, /admin/login
  const [currentPath, setCurrentPath] = useState(() => window.location.pathname);

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  const navigate = (path) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
  };

  // Route redirection rules:
  // 1. Unauthenticated visiting "/" -> redirect to "/login"
  // 2. Authenticated visiting "/login" or "/register" -> redirect to "/" (dashboard)
  useEffect(() => {
    if (!user) {
      if (currentPath === '/') {
        window.history.replaceState({}, '', '/login');
        setCurrentPath('/login');
      }
    } else {
      if (currentPath === '/login' || currentPath === '/register') {
        window.history.replaceState({}, '', '/');
        setCurrentPath('/');
      }
    }
  }, [user, currentPath]);

  // Auth expiration handler
  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
      navigate('/login');
    };
    window.addEventListener('auth-expired', handleExpired);

    const token = TokenStorage.getToken();
    if (token) {
      api.getProfile().then(profile => {
        if (profile && profile.id) {
          const fresh = {
            id: profile.id,
            userId: profile.userId,
            username: profile.username,
            name: profile.name,
            email: profile.email,
            mobileNumber: profile.mobileNumber,
            role: profile.role
          };
          TokenStorage.setUser(fresh);
          setUser(fresh);
        }
      }).catch(() => {
        TokenStorage.clear();
        setUser(null);
      });
    }

    return () => window.removeEventListener('auth-expired', handleExpired);
  }, []);

  const fetchDeliveryStatus = useCallback(async () => {
    if (!user) return null;
    try {
      const ds = await api.getNotificationDeliveryStatus();
      if (ds) {
        const currentPendingIds = new Set((ds.pendingRetries || []).map(p => p.id));
        if (prevPendingIdsRef.current.size > 0 && Array.isArray(ds.recentDeliveries)) {
          const recovered = ds.recentDeliveries.find(
            d => prevPendingIdsRef.current.has(d.id) && d.status === 'RECOVERED_ON_RETRY'
          );
          if (recovered) {
            setRecoveredBanner({
              reference: recovered.transactionReference,
              attempt: recovered.attempt
            });
            setTimeout(() => setRecoveredBanner(null), 10000);
          }
        }
        prevPendingIdsRef.current = currentPendingIds;
        setDeliveryStatus(ds);
        return ds;
      }
      return null;
    } catch {
      return null;
    }
  }, [user]);

  // Sync Virtual Phone strictly from confirmed backend NotificationClient deliveries (or completed pre-login WireMock responses)
  const syncVirtualPhoneAndHealth = useCallback(async (alsoSyncDelivery = false) => {
    if (isFetchingFeedRef.current) return;
    isFetchingFeedRef.current = true;
    try {
      const [reqRes, mapRes, setRes, ds] = await Promise.all([
        api.getWireMockRequests(40).then(v => ({ status: 'fulfilled', value: v })).catch(e => ({ status: 'rejected', reason: e })),
        api.getWireMockMappings().then(v => ({ status: 'fulfilled', value: v })).catch(e => ({ status: 'rejected', reason: e })),
        api.getWireMockSettings().then(v => ({ status: 'fulfilled', value: v })).catch(e => ({ status: 'rejected', reason: e })),
        alsoSyncDelivery && user ? fetchDeliveryStatus() : Promise.resolve(null)
      ]);

      if (reqRes.status === 'fulfilled' && Array.isArray(reqRes.value?.requests)) {
        setWireMockRequests(reqRes.value.requests);
      }

      if (user && ds && Array.isArray(ds.recentDeliveries)) {
        const cutoff = phoneClearedAfterMsRef.current;
        const confirmed = [];
        for (const item of ds.recentDeliveries) {
          const isConfirmed =
            item.status === 'DELIVERED' ||
            item.status === 'DELIVERED_SLOW' ||
            item.status === 'RECOVERED_ON_RETRY';
          if (!isConfirmed) continue;

          const completedAtMs = Number(item.completedAtMs || item.createdAtMs || 0);
          if (completedAtMs < cutoff) continue;

          const bodyObj = item.deliveredPayload && typeof item.deliveredPayload === 'object'
            ? item.deliveredPayload
            : {};
          confirmed.push({
            id: item.id,
            title: bodyObj.title || item.label || 'IndusInd Bank Alert',
            message:
              bodyObj.message ||
              `IndusInd Bank Alert: ${item.transactionReference || ''} (${item.status}).`,
            channel: bodyObj.channel || 'SMS & EMAIL',
            customerEmail: bodyObj.customerEmail,
            accountNumber: bodyObj.accountNumber,
            transactionReference: bodyObj.transactionReference || item.transactionReference,
            amount: bodyObj.amount ?? item.amount,
            type: bodyObj.type || (item.transactionType === 'SECURITY_ALERT' ? 'SECURITY_ALERT' : 'DEBIT_ALERT'),
            createdAt: bodyObj.createdAt || new Date(completedAtMs).toISOString()
          });
        }
        setPhoneMessages(confirmed);
      } else if (!user && reqRes.status === 'fulfilled' && Array.isArray(reqRes.value?.requests)) {
        const cutoff = phoneClearedAfterMsRef.current;
        const parsed = [];
        for (const entry of reqRes.value.requests) {
          const req = entry.request || {};
          const res = entry.response || {};
          const url = req.url || '';
          const loggedMs = req.loggedDate || (req.loggedDateString ? Date.parse(req.loggedDateString) : Date.now());
          const totalTime = entry.timing?.totalTime;
          const hasFault = Boolean(res.fault || entry.responseDefinition?.fault);
          if (
            req.method === 'POST' &&
            /^\/api(\/v1)?\/notifications\/send/.test(url) &&
            res.status === 201 &&
            !hasFault &&
            typeof totalTime === 'number' &&
            totalTime < 3000 &&
            loggedMs >= cutoff
          ) {
            let bodyObj = {};
            try {
              bodyObj = typeof res.body === 'string' ? JSON.parse(res.body) : (res.body || {});
            } catch {
              bodyObj = {};
            }
            parsed.push({
              id: entry.id,
              title: bodyObj.title || 'IndusInd Bank Alert',
              message: bodyObj.message || 'Simulated notification received via WireMock.',
              channel: bodyObj.channel || 'SMS & EMAIL',
              customerEmail: bodyObj.customerEmail,
              accountNumber: bodyObj.accountNumber,
              transactionReference: bodyObj.transactionReference,
              amount: bodyObj.amount,
              type: bodyObj.type || 'DEBIT_ALERT',
              createdAt: bodyObj.createdAt || req.loggedDateString
            });
          }
        }
        setPhoneMessages(parsed);
      }

      const chaosMapping = mapRes.status === 'fulfilled' && Array.isArray(mapRes.value?.mappings)
        ? mapRes.value.mappings.find(m => m.id === CHAOS_MAPPING_ID)
        : null;
      const hasChaosStub = Boolean(chaosMapping);
      const detectedChaosType = chaosMapping
        ? (chaosMapping.response?.fault ? 'TCP_RESET' : '503')
        : null;
      const fixedDelay = setRes.status === 'fulfilled' ? (setRes.value?.settings?.fixedDelay || 0) : 0;

      setWireMockChaosType(detectedChaosType);
      setWireMockDelay(fixedDelay);

      if (hasChaosStub || fixedDelay >= 3500 || ds?.serviceHealth === 'DOWN' || reqRes.status === 'rejected') {
        setNotifStatus('DOWN');
      } else if (fixedDelay >= 1500 || ds?.serviceHealth === 'DEGRADED_SLOW') {
        setNotifStatus('DEGRADED_SLOW');
      } else {
        setNotifStatus('UP');
      }
    } catch {
      setNotifStatus('DOWN');
    } finally {
      isFetchingFeedRef.current = false;
    }
  }, [user, fetchDeliveryStatus]);

  const restoreWireMockNormal = useCallback(async () => {
    if (isRestoringNormalRef.current) return;
    isRestoringNormalRef.current = true;
    try {
      await api.updateWireMockSettings({ fixedDelay: 0 });
      try {
        await api.deleteWireMockMapping(CHAOS_MAPPING_ID);
      } catch {
        // No chaos stub active
      }
      setGlitchCountdown(null);
      await syncVirtualPhoneAndHealth(true);
    } finally {
      isRestoringNormalRef.current = false;
    }
  }, [syncVirtualPhoneAndHealth]);

  const injectWireMockLatency = useCallback(async (ms, modeLabel) => {
    try {
      await api.deleteWireMockMapping(CHAOS_MAPPING_ID);
    } catch {
      // No chaos stub active
    }
    await api.updateWireMockSettings({ fixedDelay: ms });
    if (tempGlitchEnabled) {
      setGlitchCountdown({ modeLabel, secondsLeft: 15 });
    } else {
      setGlitchCountdown(null);
    }
    await syncVirtualPhoneAndHealth(true);
  }, [tempGlitchEnabled, syncVirtualPhoneAndHealth]);

  const injectWireMock503 = useCallback(async () => {
    try {
      await api.deleteWireMockMapping(CHAOS_MAPPING_ID);
    } catch {
      // Ignore if absent
    }
    await api.updateWireMockSettings({ fixedDelay: 0 });
    await api.createWireMockMapping({
      id: CHAOS_MAPPING_ID,
      name: 'CHAOS: Simulated 503 Outage (Priority 0)',
      priority: 0,
      request: {
        method: 'ANY',
        urlPathPattern: '/api(/v1)?/notifications.*'
      },
      response: {
        status: 503,
        headers: {
          'Content-Type': 'application/json',
          'X-WireMock-Chaos': '503-Outage'
        },
        jsonBody: {
          status: 'DOWN',
          error: 'Simulated Outage via WireMock Chaos Stub',
          virtualized: true
        }
      }
    });
    if (tempGlitchEnabled) {
      setGlitchCountdown({ modeLabel: '503 Outage', secondsLeft: 15 });
    } else {
      setGlitchCountdown(null);
    }
    await syncVirtualPhoneAndHealth(true);
  }, [tempGlitchEnabled, syncVirtualPhoneAndHealth]);

  const injectWireMockTcpReset = useCallback(async () => {
    try {
      await api.deleteWireMockMapping(CHAOS_MAPPING_ID);
    } catch {
      // Ignore if absent
    }
    await api.updateWireMockSettings({ fixedDelay: 0 });
    await api.createWireMockMapping({
      id: CHAOS_MAPPING_ID,
      name: 'CHAOS: Connection Reset Fault (Priority 0)',
      priority: 0,
      request: {
        method: 'ANY',
        urlPathPattern: '/api(/v1)?/notifications.*'
      },
      response: {
        fault: 'CONNECTION_RESET_BY_PEER'
      }
    });
    if (tempGlitchEnabled) {
      setGlitchCountdown({ modeLabel: 'TCP Reset', secondsLeft: 15 });
    } else {
      setGlitchCountdown(null);
    }
    await syncVirtualPhoneAndHealth(true);
  }, [tempGlitchEnabled, syncVirtualPhoneAndHealth]);

  const handleToggleTempGlitch = useCallback((nextVal) => {
    setTempGlitchEnabled(nextVal);
    if (!nextVal) {
      setGlitchCountdown(null);
      return;
    }
    if (wireMockChaosType === '503') {
      setGlitchCountdown({ modeLabel: '503 Outage', secondsLeft: 15 });
    } else if (wireMockChaosType === 'TCP_RESET') {
      setGlitchCountdown({ modeLabel: 'TCP Reset', secondsLeft: 15 });
    } else if (wireMockDelay >= 3500) {
      setGlitchCountdown({ modeLabel: '+4.5s Timeout', secondsLeft: 15 });
    } else if (wireMockDelay >= 1500) {
      setGlitchCountdown({ modeLabel: '+2.2s Slow', secondsLeft: 15 });
    }
  }, [wireMockChaosType, wireMockDelay]);

  const pendingCount = deliveryStatus?.pendingRetries?.length || 0;
  const inFlightCount = (deliveryStatus?.recentDeliveries || []).filter(
    d => d.status === 'DISPATCHING' || d.status === 'RETRYING'
  ).length;
  const hasActiveGlitch = Boolean(glitchCountdown);

  // Global 15-second Temporary Glitch auto-recovery countdown
  useEffect(() => {
    if (!hasActiveGlitch) return;
    const timer = setInterval(() => {
      setGlitchCountdown(prev => {
        if (!prev) return null;
        if (prev.secondsLeft <= 1) {
          setTimeout(() => {
            restoreWireMockNormal().catch(() => {});
          }, 0);
          return null;
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [hasActiveGlitch, restoreWireMockNormal]);

  // Background polling: faster (1.2s) while Lab is open, dispatches are in flight, retries pending, or glitch active
  useEffect(() => {
    const isActiveMonitoring = showWireMockLab || pendingCount > 0 || inFlightCount > 0 || hasActiveGlitch || notifStatus !== 'UP';
    syncVirtualPhoneAndHealth(Boolean(user));
    const interval = setInterval(
      () => syncVirtualPhoneAndHealth(Boolean(user)),
      isActiveMonitoring ? 1200 : 3000
    );
    return () => clearInterval(interval);
  }, [user, showWireMockLab, pendingCount, inFlightCount, hasActiveGlitch, notifStatus, syncVirtualPhoneAndHealth]);

  // Smooth 1-second local countdown tick for backend 10s notification retries
  useEffect(() => {
    if (!user || pendingCount === 0) return;

    const countdownTick = setInterval(() => {
      setDeliveryStatus(prev => {
        if (!prev || !prev.pendingRetries?.length) return prev;
        return {
          ...prev,
          pendingRetries: prev.pendingRetries.map(item => ({
            ...item,
            secondsUntilNextRetry: Math.max(0, (item.secondsUntilNextRetry || 0) - 1)
          }))
        };
      });
    }, 1000);

    return () => clearInterval(countdownTick);
  }, [user, pendingCount]);

  const handleRetryNotificationsNow = async () => {
    try {
      await api.retryPendingNotifications();
      await syncVirtualPhoneAndHealth(true);
    } catch (err) {
      console.warn('Manual retry failed:', err.message);
    }
  };

  const handleClearVirtualPhone = () => {
    phoneClearedAfterMsRef.current = Date.now();
    setPhoneMessages([]);
  };

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    setActiveTab('overview');
    navigate('/');
  };

  const handleLogout = () => {
    TokenStorage.clear();
    setUser(null);
    setDeliveryStatus(null);
    navigate('/login');
  };

  // ==================== ROUTE RENDERING + PERSISTENT VIRTUAL PHONE ====================
  const isAdminRoute = currentPath.startsWith('/admin') || window.location.hash.includes('admin');
  const isAdmin = user?.role === 'ROLE_ADMIN';

  let activeView;
  if (isAdminRoute && (!user || !isAdmin)) {
    activeView = (
      <AdminLogin
        onLoginSuccess={handleLoginSuccess}
        onNavigateCustomer={() => navigate('/login')}
      />
    );
  } else if (!user) {
    if (currentPath === '/register') {
      activeView = (
        <Register
          onNavigateLogin={(customerId) => {
            if (typeof customerId === 'string') {
              setPrefillLoginId(customerId);
            }
            navigate('/login');
          }}
          onNavigateAdmin={() => navigate('/admin/login')}
        />
      );
    } else {
      activeView = (
        <Login
          onLoginSuccess={handleLoginSuccess}
          onNavigateRegister={() => navigate('/register')}
          onNavigateAdmin={() => navigate('/admin/login')}
          initialIdentifier={prefillLoginId}
        />
      );
    }
  } else {
    activeView = (
      <div className="min-h-screen bg-[#faf7f7] flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
        {/* 1. Sticky Premium Header */}
        <AppHeader
          user={user}
          onLogout={handleLogout}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onOpenProfileDrawer={() => setProfileDrawerOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenWireMockLab={() => setShowWireMockLab(true)}
          notifStatus={notifStatus}
        />

        {/* 2. Main Workspace Body */}
        <main className="flex-1">
          {isAdmin ? (
            <AdminDashboard user={user} />
          ) : (
            <CustomerDashboard
              user={user}
              refreshNotifications={() => syncVirtualPhoneAndHealth(true)}
              notifStatus={notifStatus}
              deliveryStatus={deliveryStatus}
              recoveredBanner={recoveredBanner}
              glitchCountdown={glitchCountdown}
              onRetryNotifications={handleRetryNotificationsNow}
              onOpenWireMockLab={() => setShowWireMockLab(true)}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              profileDrawerOpen={profileDrawerOpen}
              setProfileDrawerOpen={setProfileDrawerOpen}
              globalSearchQuery={searchQuery}
            />
          )}
        </main>

        {/* 3. Inactivity Session Timeout Warning Modal */}
        <SessionTimeoutModal
          onLogout={handleLogout}
          timeoutMinutes={15}
          warningMinutes={2}
        />

        {/* 4. Comprehensive Premium Banking Footer */}
        <footer className="bg-white border-t border-slate-200/90 py-6 text-xs text-slate-500">
          <div className="max-w-[1240px] mx-auto px-4 sm:px-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 text-xs">
              <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-slate-600">
                <span className="font-bold text-[#85142a]">Digital Services:</span>
                <a href="#personal" className="hover:text-[#85142a] font-medium transition-colors">Personal Banking</a>
                <a href="#nri" className="hover:text-[#85142a] font-medium transition-colors">NRI Banking</a>
                <a href="#pioneer" className="text-[#cfa052] font-bold hover:text-[#b5863c] flex items-center space-x-1">
                  <Crown className="w-3 h-3 text-[#cfa052]" />
                  <span>Pioneer Wealth</span>
                </a>
                <a href="#corporate" className="hover:text-[#85142a] font-medium transition-colors">Corporate Banking</a>
              </div>

              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-1.5 text-[#85142a] font-bold">
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>24x7 Concierge: 1860 267 7777</span>
                </div>

                <div className="flex items-center space-x-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
                  <Globe className="w-3 h-3 text-slate-400" />
                  <select
                    value={selectedLanguage}
                    onChange={(e) => setSelectedLanguage(e.target.value)}
                    className="bg-transparent text-[11px] text-slate-700 font-semibold focus:outline-none cursor-pointer"
                    aria-label="Select banking portal language"
                  >
                    <option value="en">English</option>
                    <option value="hi">हिंदी (Hindi)</option>
                    <option value="mr">मराठी (Marathi)</option>
                    <option value="gu">ગુજરાતી (Gujarati)</option>
                    <option value="ta">தமிழ் (Tamil)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-400">
              <div className="flex items-center space-x-2 text-left">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block flex-shrink-0"></span>
                <p>
                  © 2026 IndusInd Bank Limited. All rights reserved. Bank deposits insured up to ₹5,00,000 by
                  <strong className="text-slate-600 font-bold ml-1">DICGC</strong>. Regulated by Reserve Bank of India.
                </p>
              </div>

              <div className="flex items-center space-x-3 font-medium">
                <button
                  onClick={() => setShowSecurityTipsModal(true)}
                  className="hover:text-[#85142a] transition-colors cursor-pointer flex items-center space-x-1"
                >
                  <Shield className="w-3 h-3 text-emerald-600" />
                  <span>Security Tips</span>
                </button>
                <span>•</span>
                <a href="#help" className="hover:text-slate-600 transition-colors">Help &amp; Support</a>
                <span>•</span>
                <a href="#privacy" className="hover:text-slate-600 transition-colors">Privacy Notice</a>
                <span>•</span>
                <a href="#terms" className="hover:text-slate-600 transition-colors">Terms of Service</a>
              </div>
            </div>
          </div>
        </footer>

        {/* 5. Security Tips Modal */}
        {showSecurityTipsModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in"
            role="dialog"
            aria-modal="true"
          >
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center space-x-2 text-[#85142a]">
                  <Shield className="w-5 h-5 text-[#85142a]" />
                  <h3 className="font-extrabold text-sm text-slate-900">IndusInd Customer Security Cues</h3>
                </div>
                <button
                  onClick={() => setShowSecurityTipsModal(false)}
                  className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                  aria-label="Close security tips"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
                <div className="p-3 bg-rose-50/60 rounded-xl border border-rose-100 flex items-start space-x-2">
                  <span className="font-bold text-[#85142a]">1.</span>
                  <p>Never share your 6-digit OTP, PIN, password, or CVV with anyone. Bank representatives will <strong>never</strong> ask for these.</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start space-x-2">
                  <span className="font-bold text-slate-800">2.</span>
                  <p>Always verify the sender and recipient VPA handle before confirming instant UPI or IMPS transfers.</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start space-x-2">
                  <span className="font-bold text-slate-800">3.</span>
                  <p>If you observe suspicious transactions, use the <strong>Freeze Card</strong> toggle or click <strong>Report Issue</strong> immediately.</p>
                </div>
              </div>

              <button
                onClick={() => setShowSecurityTipsModal(false)}
                className="w-full py-2.5 bg-[#85142a] text-white font-bold rounded-xl text-xs cursor-pointer shadow-xs"
              >
                I Understand &amp; Stay Safe
              </button>
            </div>
          </div>
        )}

        {/* 6. WireMock Service Virtualization Lab Modal */}
        {showWireMockLab && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label="WireMock Virtualization Lab"
          >
            <WireMockLab
              isModal={true}
              onClose={() => setShowWireMockLab(false)}
              notifStatus={notifStatus}
              deliveryStatus={deliveryStatus}
              wireMockRequests={wireMockRequests}
              currentDelay={wireMockDelay}
              chaosType={wireMockChaosType}
              tempGlitchEnabled={tempGlitchEnabled}
              onToggleTempGlitch={handleToggleTempGlitch}
              glitchCountdown={glitchCountdown}
              onRestoreNormal={restoreWireMockNormal}
              onInjectLatency={injectWireMockLatency}
              onInject503={injectWireMock503}
              onInjectTcpReset={injectWireMockTcpReset}
              onRefreshSync={() => syncVirtualPhoneAndHealth(true)}
              onRetryNow={handleRetryNotificationsNow}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      {activeView}
      <SimulatedPhone
        messages={phoneMessages}
        notifStatus={notifStatus}
        deliveryStatus={deliveryStatus}
        onClearAll={handleClearVirtualPhone}
      />
    </>
  );
}
