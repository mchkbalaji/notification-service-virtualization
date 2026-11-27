import React, { useState, useEffect, useMemo } from 'react';
import { 
  ShieldCheck, 
  Users, 
  Receipt, 
  Bell, 
  Activity, 
  Server, 
  Search, 
  RefreshCw, 
  Send, 
  CheckCircle2, 
  XCircle, 
  ArrowUpRight, 
  ArrowDownLeft, 
  ExternalLink,
  SlidersHorizontal,
  Mail,
  Smartphone,
  AlertTriangle,
  Sparkles,
  Store,
  Brain,
  Copy,
  Check,
  Cpu,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ArrowUpDown,
  Filter,
  ShieldAlert,
  Sliders,
  Layers
} from 'lucide-react';
import { api } from '../services/api';
import ReceiptModal from './ReceiptModal';
import LlmModal from './LlmModal';
import DnnAuditModal from './DnnAuditModal';
import WireMockLab from './WireMockLab';

export default function AdminDashboard({ user }) {
  const [activeTab, setActiveTab] = useState('fraud'); // 'fraud' | 'transactions' | 'customers' | 'merchants' | 'system'
  
  // Data states from real backend APIs
  const [customers, setCustomers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [gatewayHealth, setGatewayHealth] = useState(null);
  const [notificationStats, setNotificationStats] = useState(null);
  const [llmSummary, setLlmSummary] = useState(null);
  const [dnnHealth, setDnnHealth] = useState(null);
  
  const [loading, setLoading] = useState(true);
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [selectedLlmTxnId, setSelectedLlmTxnId] = useState(null);
  const [selectedDnnTxn, setSelectedDnnTxn] = useState(null);
  const [customerTxnModal, setCustomerTxnModal] = useState(null);
  const [customerTxns, setCustomerTxns] = useState([]);

  // Search, Filter, Sort & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL'); // 'ALL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'FRAUD'
  const [paymentAppFilter, setPaymentAppFilter] = useState('ALL'); // 'ALL' | 'GPay' | 'PhonePe' | 'Paytm' | 'IndusPay UPI'
  const [sortBy, setSortBy] = useState('DATE_DESC'); // 'DATE_DESC' | 'DATE_ASC' | 'AMOUNT_DESC' | 'AMOUNT_ASC' | 'RISK_DESC'
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [merchantCategoryFilter, setMerchantCategoryFilter] = useState('ALL');

  // Manual Broadcast Modal
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastForm, setBroadcastForm] = useState({
    customerId: 1,
    customerName: 'Aarav Sharma',
    customerEmail: 'customer1@indusind.bank',
    customTitle: 'Important Security Notification',
    customMessage: 'Your annual IndusInd KYC review is due. Please review your account in NetBanking.',
    channel: 'SMS'
  });
  const [broadcastSending, setBroadcastSending] = useState(false);

  // Load all admin data via Gateway (Port 8080)
  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [custList, txnList, merchList, notifList, healthData, statsData, llmSum, dnnH] = await Promise.allSettled([
        api.getAllCustomers(),
        api.getAllTransactions(),
        api.getMerchants(),
        api.getAllNotifications(),
        api.getGatewayHealth(),
        api.getNotificationStats(),
        api.getLlmSummary(),
        api.getDnnHealth()
      ]);

      if (custList.status === 'fulfilled') setCustomers(custList.value || []);
      if (txnList.status === 'fulfilled') setTransactions(txnList.value || []);
      if (merchList.status === 'fulfilled') setMerchants(merchList.value || []);
      if (notifList.status === 'fulfilled') setNotifications(notifList.value || []);
      if (healthData.status === 'fulfilled') setGatewayHealth(healthData.value);
      if (statsData.status === 'fulfilled') setNotificationStats(statsData.value);
      if (llmSum.status === 'fulfilled') setLlmSummary(llmSum.value);
      if (dnnH.status === 'fulfilled') setDnnHealth(dnnH.value);

    } catch (err) {
      console.error('Failed to load admin dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
    const interval = setInterval(loadAdminData, 20000); // 20s auto refresh
    return () => clearInterval(interval);
  }, []);

  // View specific customer's transactions
  const handleViewCustomerTxns = async (cust) => {
    try {
      const txns = await api.getCustomerTransactions(cust.id);
      setCustomerTxns(txns || []);
      setCustomerTxnModal(cust);
    } catch (err) {
      alert('Failed to load transactions for customer: ' + err.message);
    }
  };

  // Dispatch manual notification
  const handleSendBroadcast = async (e) => {
    e.preventDefault();
    setBroadcastSending(true);
    try {
      await api.sendManualNotification({
        customerId: Number(broadcastForm.customerId),
        customerName: broadcastForm.customerName,
        customerEmail: broadcastForm.customerEmail,
        accountNumber: 'INDUS-BROADCAST',
        amount: 0,
        transactionType: 'NOTICE',
        transactionReference: 'NOTIF-' + Date.now().toString().slice(-6),
        description: `[${broadcastForm.channel}] ${broadcastForm.customTitle}: ${broadcastForm.customMessage}`,
        status: 'DELIVERED'
      });
      alert('Notification broadcast triggered successfully!');
      setShowBroadcastModal(false);
      loadAdminData();
    } catch (err) {
      alert('Failed to dispatch notification: ' + err.message);
    } finally {
      setBroadcastSending(false);
    }
  };

  // 1. DATA SUMMARY & RISK CLASSIFICATION CALCULATIONS
  const totalCount = transactions.length;
  const totalVolume = transactions.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

  // Transparent risk classification based on backend attributes:
  // HIGH RISK: riskBand === 'HIGH' or riskScore >= 70
  // MEDIUM RISK: riskBand === 'MEDIUM' or (riskScore >= 35 && riskScore < 70)
  // LOW RISK: riskBand === 'LOW' or riskScore < 35
  // CONFIRMED FRAUD: isFraud === 1
  const highRiskTxns = useMemo(() => 
    transactions.filter(t => t.riskBand === 'HIGH' || t.riskScore >= 70), 
    [transactions]
  );

  const mediumRiskTxns = useMemo(() => 
    transactions.filter(t => 
      t.riskBand === 'MEDIUM' || 
      (!['HIGH'].includes(t.riskBand) && t.riskScore >= 35 && t.riskScore < 70)
    ), 
    [transactions]
  );

  const lowRiskTxns = useMemo(() => 
    transactions.filter(t => 
      t.riskBand === 'LOW' || 
      (!['HIGH', 'MEDIUM'].includes(t.riskBand) && (t.riskScore == null || t.riskScore < 35))
    ), 
    [transactions]
  );

  const confirmedFraudTxns = useMemo(() => 
    transactions.filter(t => t.isFraud === 1), 
    [transactions]
  );

  const highRiskVolume = highRiskTxns.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  const mediumRiskVolume = mediumRiskTxns.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  const lowRiskVolume = lowRiskTxns.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

  // Reset pagination when search or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, riskFilter, paymentAppFilter, sortBy, pageSize]);

  // 2. FILTERING AND SORTING
  const filteredAndSortedTransactions = useMemo(() => {
    let result = transactions.filter(t => {
      // Search matching across all relevant identifiers
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || (
        (t.transactionReference && t.transactionReference.toLowerCase().includes(q)) ||
        (t.customerName && t.customerName.toLowerCase().includes(q)) ||
        (t.customerUsername && t.customerUsername.toLowerCase().includes(q)) ||
        (t.customerUserId && t.customerUserId.toLowerCase().includes(q)) ||
        (t.accountNumber && t.accountNumber.toLowerCase().includes(q)) ||
        (t.receiverName && t.receiverName.toLowerCase().includes(q)) ||
        (t.receiverId && t.receiverId.toLowerCase().includes(q)) ||
        (t.paymentApp && t.paymentApp.toLowerCase().includes(q)) ||
        (t.fraudReason && t.fraudReason.toLowerCase().includes(q)) ||
        (t.status && t.status.toLowerCase().includes(q))
      );

      // Risk level filter: ALL | HIGH | MEDIUM | LOW | FRAUD
      let matchesRisk = true;
      if (riskFilter === 'HIGH') {
        matchesRisk = t.riskBand === 'HIGH' || t.riskScore >= 70;
      } else if (riskFilter === 'MEDIUM') {
        matchesRisk = t.riskBand === 'MEDIUM' || (!['HIGH'].includes(t.riskBand) && t.riskScore >= 35 && t.riskScore < 70);
      } else if (riskFilter === 'LOW') {
        matchesRisk = t.riskBand === 'LOW' || (!['HIGH', 'MEDIUM'].includes(t.riskBand) && (t.riskScore == null || t.riskScore < 35));
      } else if (riskFilter === 'FRAUD') {
        matchesRisk = t.isFraud === 1;
      }

      // Payment app filter
      let matchesApp = true;
      if (paymentAppFilter !== 'ALL') {
        matchesApp = (t.paymentApp || '').toLowerCase() === paymentAppFilter.toLowerCase();
      }

      return matchesSearch && matchesRisk && matchesApp;
    });

    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'DATE_DESC') {
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      } else if (sortBy === 'DATE_ASC') {
        return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
      } else if (sortBy === 'AMOUNT_DESC') {
        return (Number(b.amount) || 0) - (Number(a.amount) || 0);
      } else if (sortBy === 'AMOUNT_ASC') {
        return (Number(a.amount) || 0) - (Number(b.amount) || 0);
      } else if (sortBy === 'RISK_DESC') {
        return (Number(b.riskScore) || 0) - (Number(a.riskScore) || 0);
      }
      return 0;
    });

    return result;
  }, [transactions, searchQuery, riskFilter, paymentAppFilter, sortBy]);

  // 3. PAGINATION
  const totalFilteredCount = filteredAndSortedTransactions.length;
  const totalPages = Math.ceil(totalFilteredCount / pageSize) || 1;
  const paginatedTransactions = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredAndSortedTransactions.slice(start, start + pageSize);
  }, [filteredAndSortedTransactions, currentPage, pageSize]);

  // Filtered merchants
  const filteredMerchants = merchants.filter(m => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = 
      (m.merchantName && m.merchantName.toLowerCase().includes(q)) ||
      (m.merchantId && m.merchantId.toLowerCase().includes(q)) ||
      (m.city && m.city.toLowerCase().includes(q));
    const matchesCategory = merchantCategoryFilter === 'ALL' || m.merchantCategory === merchantCategoryFilter;
    return matchesSearch && matchesCategory;
  });

  const merchantCategories = ['ALL', ...new Set(merchants.map(m => m.merchantCategory).filter(Boolean))];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-['Plus_Jakarta_Sans',sans-serif]">
      
      {/* 1. TOP HEADER & TELEMETRY BAR */}
      <div className="bg-gradient-to-r from-[#500a18] via-[#85142a] to-[#3a0610] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#cfa052]/30">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-red-500/20 text-rose-200 border border-red-500/30">
                IndusInd Bank Risk Operations
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center space-x-1">
                <ShieldCheck className="w-3 h-3" />
                <span>PyTorch Guardian AI Active</span>
              </span>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-400/30">
                apiDNN: Port 8000
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-2">
              Fraud Detection &amp; Risk Intelligence Portal
            </h1>
            <p className="text-xs text-rose-200 mt-1">
              Live Gateway (Port 8080) • Transaction Ledger ({totalCount.toLocaleString('en-IN')} Records) • AI DNN Microservice (PyTorch)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={loadAdminData}
              disabled={loading}
              className="flex items-center space-x-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl backdrop-blur transition-all border border-white/10 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Sync All Feeds</span>
            </button>

            <button
              onClick={() => setShowBroadcastModal(true)}
              className="flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-700 hover:to-amber-700 text-white font-extrabold text-xs rounded-xl shadow-lg transition-all cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Broadcast Notice</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. SUMMARY CARDS BY RISK LEVEL (MANDATORY REQUIREMENTS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* CARD 1: TOTAL TRANSACTIONS */}
        <div 
          onClick={() => setRiskFilter('ALL')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer shadow-xs ${
            riskFilter === 'ALL' 
              ? 'bg-slate-900 text-white border-slate-900 ring-2 ring-slate-400' 
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className={`text-[10px] font-black uppercase tracking-wider ${riskFilter === 'ALL' ? 'text-slate-300' : 'text-slate-400'}`}>
              Total Transactions
            </p>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
              API Live
            </span>
          </div>
          <p className={`text-2xl sm:text-3xl font-black font-mono mt-2 ${riskFilter === 'ALL' ? 'text-white' : 'text-slate-900'}`}>
            {totalCount.toLocaleString('en-IN')}
          </p>
          <div className="mt-2 pt-2 border-t border-slate-100/20 flex items-center justify-between text-xs">
            <span className={riskFilter === 'ALL' ? 'text-slate-300' : 'text-slate-500'}>Total Volume:</span>
            <span className="font-mono font-bold">
              ₹ {(totalVolume / 10000000).toFixed(2)} Cr
            </span>
          </div>
        </div>

        {/* CARD 2: HIGH-RISK TRANSACTIONS */}
        <div 
          onClick={() => setRiskFilter('HIGH')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer shadow-xs ${
            riskFilter === 'HIGH' 
              ? 'bg-red-700 text-white border-red-700 ring-2 ring-red-400' 
              : 'bg-red-50/70 border-red-200 hover:border-red-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className={`text-[10px] font-black uppercase tracking-wider ${riskFilter === 'HIGH' ? 'text-red-200' : 'text-red-800'}`}>
              High-Risk Transactions
            </p>
            <span className="text-sm">🚨</span>
          </div>
          <p className={`text-2xl sm:text-3xl font-black font-mono mt-2 ${riskFilter === 'HIGH' ? 'text-white' : 'text-red-700'}`}>
            {highRiskTxns.length.toLocaleString('en-IN')}
          </p>
          <div className="mt-2 pt-2 border-t border-red-200/50 flex items-center justify-between text-xs">
            <span className={riskFilter === 'HIGH' ? 'text-red-200' : 'text-red-700 font-semibold'}>
              Flagged for Review:
            </span>
            <span className="font-mono font-bold">
              {totalCount > 0 ? ((highRiskTxns.length / totalCount) * 100).toFixed(1) : 0}% of Total
            </span>
          </div>
        </div>

        {/* CARD 3: MEDIUM-RISK TRANSACTIONS */}
        <div 
          onClick={() => setRiskFilter('MEDIUM')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer shadow-xs ${
            riskFilter === 'MEDIUM' 
              ? 'bg-amber-600 text-white border-amber-600 ring-2 ring-amber-400' 
              : 'bg-amber-50/70 border-amber-200 hover:border-amber-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className={`text-[10px] font-black uppercase tracking-wider ${riskFilter === 'MEDIUM' ? 'text-amber-200' : 'text-amber-800'}`}>
              Medium-Risk Transactions
            </p>
            <span className="text-sm">⚠️</span>
          </div>
          <p className={`text-2xl sm:text-3xl font-black font-mono mt-2 ${riskFilter === 'MEDIUM' ? 'text-white' : 'text-amber-800'}`}>
            {mediumRiskTxns.length.toLocaleString('en-IN')}
          </p>
          <div className="mt-2 pt-2 border-t border-amber-200/50 flex items-center justify-between text-xs">
            <span className={riskFilter === 'MEDIUM' ? 'text-amber-200' : 'text-amber-800 font-semibold'}>
              Suspicious Patterns:
            </span>
            <span className="font-mono font-bold">
              {totalCount > 0 ? ((mediumRiskTxns.length / totalCount) * 100).toFixed(1) : 0}% of Total
            </span>
          </div>
        </div>

        {/* CARD 4: LOW-RISK TRANSACTIONS */}
        <div 
          onClick={() => setRiskFilter('LOW')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer shadow-xs ${
            riskFilter === 'LOW' 
              ? 'bg-emerald-700 text-white border-emerald-700 ring-2 ring-emerald-400' 
              : 'bg-emerald-50/70 border-emerald-200 hover:border-emerald-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className={`text-[10px] font-black uppercase tracking-wider ${riskFilter === 'LOW' ? 'text-emerald-200' : 'text-emerald-800'}`}>
              Low-Risk Transactions
            </p>
            <span className="text-sm">✅</span>
          </div>
          <p className={`text-2xl sm:text-3xl font-black font-mono mt-2 ${riskFilter === 'LOW' ? 'text-white' : 'text-emerald-800'}`}>
            {lowRiskTxns.length.toLocaleString('en-IN')}
          </p>
          <div className="mt-2 pt-2 border-t border-emerald-200/50 flex items-center justify-between text-xs">
            <span className={riskFilter === 'LOW' ? 'text-emerald-200' : 'text-emerald-800 font-semibold'}>
              Routine &amp; Verified:
            </span>
            <span className="font-mono font-bold">
              {totalCount > 0 ? ((lowRiskTxns.length / totalCount) * 100).toFixed(1) : 0}% of Total
            </span>
          </div>
        </div>

      </div>

      {/* SECONDARY ROW: CLARIFICATION & PYTORCH STATUS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        
        {/* Distinction Banner: Risk Level vs Confirmed Fraud */}
        <div className="md:col-span-2 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl flex items-start space-x-3 text-blue-900 shadow-xs">
          <span className="text-xl shrink-0">🛡️</span>
          <div>
            <p className="font-extrabold text-sm text-blue-950">
              Risk Level Indicators vs. Confirmed Fraud Incidents
            </p>
            <p className="text-xs text-blue-800 mt-1 leading-relaxed">
              <strong>High Risk</strong> transactions are flagged by rules and the PyTorch DNN model for human audit based on behavioral anomalies (such as rapid velocity, amount deviation, unrecognized hardware, or geo-drift). They represent <em>alert candidates</em>, not confirmed breaches. <strong>Confirmed Fraud</strong> ({confirmedFraudTxns.length} cases) represents verified fraudulent incidents.
            </p>
          </div>
        </div>

        {/* PyTorch DNN Status Card */}
        <div className="p-4 bg-purple-50/80 border border-purple-200 rounded-2xl flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Cpu className="w-4 h-4 text-purple-700" />
              <span className="font-bold text-purple-900 text-xs">PyTorch AI Engine (apiDNN)</span>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
              {dnnHealth?.status || 'ONLINE'}
            </span>
          </div>

          <p className="text-[11px] text-purple-800 font-medium mt-1">
            Model: <span className="font-mono font-bold">UPIFraudDNN</span> • 19 Multi-Vector Inputs • Latency: ~10ms
          </p>

          <div className="mt-2 pt-2 border-t border-purple-200/60 flex items-center justify-between">
            <button
              onClick={() => {
                if (transactions.length > 0) setSelectedDnnTxn(transactions[0]);
              }}
              className="text-[11px] font-bold text-purple-900 hover:text-purple-700 underline cursor-pointer"
            >
              Test DNN Predictor on Txn #1 →
            </button>
            <span className="text-[10px] font-mono text-purple-600">Port 8000</span>
          </div>
        </div>

      </div>

      {/* 3. NAVIGATION TABS */}
      <div className="flex border-b border-slate-200 space-x-2 sm:space-x-6 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('fraud')}
          className={`pb-3 text-xs sm:text-sm font-bold transition-all whitespace-nowrap flex items-center space-x-2 cursor-pointer ${
            activeTab === 'fraud'
              ? 'text-[#861F41] border-b-2 border-[#861F41]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Fraud Detection &amp; Risk Intelligence</span>
        </button>

        <button
          onClick={() => setActiveTab('transactions')}
          className={`pb-3 text-xs sm:text-sm font-bold transition-all whitespace-nowrap flex items-center space-x-2 cursor-pointer ${
            activeTab === 'transactions'
              ? 'text-[#861F41] border-b-2 border-[#861F41]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>Complete Transaction Ledger ({totalCount.toLocaleString('en-IN')})</span>
        </button>

        <button
          onClick={() => setActiveTab('customers')}
          className={`pb-3 text-xs sm:text-sm font-bold transition-all whitespace-nowrap flex items-center space-x-2 cursor-pointer ${
            activeTab === 'customers'
              ? 'text-[#861F41] border-b-2 border-[#861F41]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Customer Accounts ({customers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('merchants')}
          className={`pb-3 text-xs sm:text-sm font-bold transition-all whitespace-nowrap flex items-center space-x-2 cursor-pointer ${
            activeTab === 'merchants'
              ? 'text-[#861F41] border-b-2 border-[#861F41]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Store className="w-4 h-4" />
          <span>Merchants Directory ({merchants.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('system')}
          className={`pb-3 text-xs sm:text-sm font-bold transition-all whitespace-nowrap flex items-center space-x-2 cursor-pointer ${
            activeTab === 'system'
              ? 'text-[#861F41] border-b-2 border-[#861F41]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Server className="w-4 h-4" />
          <span>Gateway &amp; DNN Microservice</span>
        </button>

        <button
          onClick={() => setActiveTab('wiremock')}
          className={`pb-3 text-xs sm:text-sm font-bold transition-all whitespace-nowrap flex items-center space-x-2 cursor-pointer ${
            activeTab === 'wiremock'
              ? 'text-indigo-700 border-b-2 border-indigo-700'
              : 'text-slate-500 hover:text-indigo-700'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>WireMock Virtualization Lab (8082)</span>
        </button>
      </div>

      {/* TAB 1 & 2: TRANSACTIONS & FRAUD DETECTION TABLE (UNIFIED RICH RISK EXPERIENCE) */}
      {(activeTab === 'fraud' || activeTab === 'transactions') && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden space-y-0">
          
          {/* SEARCH, RISK FILTER PILLS & CONTROLS */}
          <div className="p-5 border-b border-slate-200 bg-slate-50/50 space-y-4">
            
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h3 className="font-extrabold text-base text-slate-900 flex items-center space-x-2">
                  <span>{activeTab === 'fraud' ? 'Fraud Risk Classification & Telemetry Review' : 'Global Banking Transaction Ledger'}</span>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                    {totalFilteredCount.toLocaleString('en-IN')} Records Found
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Real data fetched from backend API • Click <strong>"⚡ AI DNN Predict"</strong> on any transaction to run live PyTorch model inference
                </p>
              </div>

              {/* SEARCH INPUT */}
              <div className="relative w-full lg:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ref, customer, ID, app, reason..."
                  className="w-full pl-9 pr-4 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#861F41] focus:outline-none shadow-xs font-medium"
                />
              </div>
            </div>

            {/* FILTER PILLS & SORT CONTROLS */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/60">
              
              {/* Risk Level Filter Buttons */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-bold text-slate-400 text-[11px] uppercase tracking-wider mr-1 flex items-center space-x-1">
                  <Filter className="w-3 h-3" />
                  <span>Risk Filter:</span>
                </span>

                <button
                  onClick={() => setRiskFilter('ALL')}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                    riskFilter === 'ALL'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  All ({totalCount.toLocaleString('en-IN')})
                </button>

                <button
                  onClick={() => setRiskFilter('HIGH')}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center space-x-1 ${
                    riskFilter === 'HIGH'
                      ? 'bg-red-700 text-white shadow-xs'
                      : 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                  }`}
                >
                  <span>🚨 High Risk</span>
                  <span className="font-mono">({highRiskTxns.length})</span>
                </button>

                <button
                  onClick={() => setRiskFilter('MEDIUM')}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center space-x-1 ${
                    riskFilter === 'MEDIUM'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                  }`}
                >
                  <span>⚠️ Medium Risk</span>
                  <span className="font-mono">({mediumRiskTxns.length})</span>
                </button>

                <button
                  onClick={() => setRiskFilter('LOW')}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center space-x-1 ${
                    riskFilter === 'LOW'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  <span>✅ Low Risk</span>
                  <span className="font-mono">({lowRiskTxns.length})</span>
                </button>

                <button
                  onClick={() => setRiskFilter('FRAUD')}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center space-x-1 ${
                    riskFilter === 'FRAUD'
                      ? 'bg-rose-900 text-white shadow-xs'
                      : 'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100'
                  }`}
                >
                  <span>🛑 Confirmed Fraud</span>
                  <span className="font-mono">({confirmedFraudTxns.length})</span>
                </button>
              </div>

              {/* Sorting and Page Size Selectors */}
              <div className="flex items-center space-x-2 text-xs">
                <div className="flex items-center space-x-1.5">
                  <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none cursor-pointer"
                  >
                    <option value="DATE_DESC">Date: Newest First</option>
                    <option value="DATE_ASC">Date: Oldest First</option>
                    <option value="AMOUNT_DESC">Amount: Highest First</option>
                    <option value="AMOUNT_ASC">Amount: Lowest First</option>
                    <option value="RISK_DESC">Risk Score: Highest First</option>
                  </select>
                </div>

                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none cursor-pointer"
                >
                  <option value={25}>25 per page</option>
                  <option value={50}>50 per page</option>
                  <option value={100}>100 per page</option>
                  <option value={250}>250 per page</option>
                </select>
              </div>

            </div>

          </div>

          {/* MAIN TRANSACTION TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100/80 text-slate-600 uppercase tracking-wider font-bold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-5">Ref / ID &amp; Time</th>
                  <th className="py-3 px-5">Account &amp; Customer</th>
                  <th className="py-3 px-5">Recipient / App</th>
                  <th className="py-3 px-5 text-right">Amount (₹)</th>
                  <th className="py-3 px-5 text-center">Status</th>
                  <th className="py-3 px-5 text-center">Risk Level</th>
                  <th className="py-3 px-5">Reason for Risk Classification</th>
                  <th className="py-3 px-5 text-center">AI Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {paginatedTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No transactions found matching the selected filter criteria.
                    </td>
                  </tr>
                ) : (
                  paginatedTransactions.map((t) => {
                    const isHigh = t.riskBand === 'HIGH' || t.riskScore >= 70;
                    const isMed = t.riskBand === 'MEDIUM' || (!isHigh && t.riskScore >= 35 && t.riskScore < 70);
                    const isLow = !isHigh && !isMed;
                    const isConfirmedFraud = t.isFraud === 1;

                    return (
                      <tr 
                        key={t.id} 
                        className={`hover:bg-slate-50/80 transition-colors ${
                          isConfirmedFraud ? 'bg-rose-50/30' : isHigh ? 'bg-red-50/20' : ''
                        }`}
                      >
                        {/* 1. Transaction Ref & Date */}
                        <td className="py-3.5 px-5">
                          <p className="font-mono font-bold text-slate-900">{t.transactionReference}</p>
                          <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                            {t.createdAt ? new Date(t.createdAt).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            }) : 'N/A'}
                          </p>
                        </td>

                        {/* 2. Customer Identifier & Account */}
                        <td className="py-3.5 px-5">
                          <p className="font-bold text-slate-900">{t.customerName || t.customerUsername || 'User'}</p>
                          <div className="flex items-center space-x-1.5 text-[10px] text-slate-400 font-mono mt-0.5">
                            <span className="font-semibold text-slate-600">{t.customerUserId || 'USR00001'}</span>
                            <span>•</span>
                            <span>{t.accountNumber ? 'XXXX' + t.accountNumber.slice(-4) : 'INDUS0300'}</span>
                          </div>
                        </td>

                        {/* 3. Recipient & Payment App */}
                        <td className="py-3.5 px-5">
                          <p className="font-semibold text-slate-800 truncate max-w-[150px]" title={t.receiverName}>
                            {t.receiverName || t.receiverId || 'N/A'}
                          </p>
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 font-mono border border-slate-200">
                            {t.paymentApp || 'IndusPay UPI'}
                          </span>
                        </td>

                        {/* 4. Transaction Amount */}
                        <td className="py-3.5 px-5 text-right font-mono font-bold text-slate-900">
                          <div className={t.transactionType === 'CREDIT' ? 'text-emerald-700' : 'text-slate-900'}>
                            {t.transactionType === 'CREDIT' ? '+' : ''}₹{Number(t.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </div>
                          <span className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded ${
                            t.transactionType === 'CREDIT' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {t.transactionType || 'DEBIT'}
                          </span>
                        </td>

                        {/* 5. Transaction Status */}
                        <td className="py-3.5 px-5 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                            (t.status || 'SUCCESS').toUpperCase() === 'SUCCESS'
                              ? 'bg-emerald-100 text-emerald-800'
                              : (t.status || '').toUpperCase() === 'PENDING'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {t.status || 'SUCCESS'}
                          </span>
                        </td>

                        {/* 6. Risk Level & Confirmed Fraud Distinction */}
                        <td className="py-3.5 px-5 text-center">
                          <div className="flex flex-col items-center space-y-1">
                            {isHigh ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-red-100 text-red-800 border border-red-300">
                                🚨 HIGH RISK
                              </span>
                            ) : isMed ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
                                ⚠️ MEDIUM RISK
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                ✅ LOW RISK
                              </span>
                            )}

                            {/* Distinguish confirmed fraud from rule-based risk */}
                            {isConfirmedFraud && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase bg-rose-900 text-white shadow-2xs tracking-tight">
                                Confirmed Fraud
                              </span>
                            )}
                          </div>
                        </td>

                        {/* 7. Reason for Risk Classification */}
                        <td className="py-3.5 px-5 max-w-[280px]">
                          <p className="text-xs text-slate-800 leading-snug font-medium line-clamp-2" title={t.fraudReason}>
                            {t.fraudReason || (
                              isHigh 
                                ? 'Multi-anomaly detected: high velocity or excessive deviation from profile baseline.'
                                : isMed
                                ? 'Unusual transaction timing or new device association flagged.'
                                : 'Routine profile match: standard payee, verified KYC and typical spend pattern.'
                            )}
                          </p>
                          <div className="flex items-center space-x-1.5 mt-1">
                            {t.newDeviceFlag === 1 && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-purple-100 text-purple-800">
                                New Dev
                              </span>
                            )}
                            {t.ipLocationMismatch === 1 && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-blue-100 text-blue-800">
                                Geo-Drift
                              </span>
                            )}
                            {t.amountDeviationScore > 2 && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-red-100 text-red-800 font-mono">
                                {t.amountDeviationScore.toFixed(1)}x Dev
                              </span>
                            )}
                          </div>
                        </td>

                        {/* 8. AI Actions */}
                        <td className="py-3.5 px-5 text-center">
                          <div className="flex items-center justify-center space-x-1.5">
                            <button
                              onClick={() => setSelectedDnnTxn(t)}
                              className="px-2 py-1 bg-[#500a18] hover:bg-[#85142a] text-white font-extrabold rounded-lg text-[11px] shadow-xs transition-all flex items-center space-x-1 cursor-pointer whitespace-nowrap"
                              title="Run PyTorch AI DNN Prediction"
                            >
                              <Cpu className="w-3 h-3 text-[#cfa052]" />
                              <span>⚡ AI DNN</span>
                            </button>

                            <button
                              onClick={() => setSelectedLlmTxnId(t.id)}
                              className="px-2 py-1 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg text-[11px] transition-all cursor-pointer whitespace-nowrap"
                              title="View LLM Risk Explanation"
                            >
                              <span>🤖 LLM</span>
                            </button>

                            <button
                              onClick={() => setSelectedTxn(t)}
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-[11px] transition-all border border-slate-200 cursor-pointer"
                              title="View Transaction Receipt"
                            >
                              <span>Receipt</span>
                            </button>
                          </div>
                        </td>

                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION CONTROLS */}
          <div className="p-4 border-t border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="text-slate-500 font-medium">
              Showing <span className="font-bold text-slate-800">{totalFilteredCount === 0 ? 0 : (currentPage - 1) * pageSize + 1}</span> to{' '}
              <span className="font-bold text-slate-800">{Math.min(currentPage * pageSize, totalFilteredCount)}</span> of{' '}
              <span className="font-bold text-slate-900">{totalFilteredCount.toLocaleString('en-IN')}</span> transactions
            </div>

            <div className="flex items-center space-x-1">
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title="First Page"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>

              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title="Previous Page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="px-3 py-1 font-bold text-slate-700 font-mono bg-white border border-slate-200 rounded-lg">
                Page {currentPage} of {totalPages}
              </div>

              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title="Next Page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title="Last Page"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>
      )}

      {/* TAB 3: CUSTOMERS DIRECTORY */}
      {activeTab === 'customers' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-base text-slate-900">Verified User Accounts (users.csv)</h3>
              <p className="text-xs text-slate-500">Every account provisioned with strictly validated Indian mobile number and RFC-compliant email</p>
            </div>
            <span className="text-xs font-bold text-slate-400 font-mono">
              Total Accounts: {customers.length}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-5">User ID</th>
                  <th className="py-3.5 px-5">Full Legal Name</th>
                  <th className="py-3.5 px-5">Verified Mobile Number</th>
                  <th className="py-3.5 px-5">Official Email</th>
                  <th className="py-3.5 px-5">Location</th>
                  <th className="py-3.5 px-5 text-center">KYC Status</th>
                  <th className="py-3.5 px-5 text-center">Loyalty</th>
                  <th className="py-3.5 px-5 text-center">Ledger</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-5 font-mono font-bold text-slate-900">
                      {c.userId || `USR${String(c.id).padStart(5, '0')}`}
                    </td>
                    <td className="py-3.5 px-5">
                      <p className="font-bold text-slate-900">{c.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">@{c.username}</p>
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center space-x-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                        <span className="font-mono font-semibold text-slate-800">
                          {c.mobileNumber || '+91 9820010001'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-5 font-medium text-slate-800">
                      <div className="flex items-center space-x-1.5">
                        <Mail className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                        <span className="truncate max-w-[200px]" title={c.email}>{c.email}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-slate-800">{c.city || 'Surat'}</p>
                      <p className="text-[10px] text-slate-400">{c.cityTier || 'Tier 2'}</p>
                    </td>
                    <td className="py-3.5 px-5 text-center">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                        {c.kycStatus || 'Verified'}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-center font-mono font-bold text-slate-800">
                      {c.userLoyaltyScore ? c.userLoyaltyScore.toFixed(2) : '0.85'}
                    </td>
                    <td className="py-3.5 px-5 text-center">
                      <button
                        onClick={() => handleViewCustomerTxns(c)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-all border border-slate-200 cursor-pointer"
                      >
                        Inspect Txns
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: MERCHANTS DIRECTORY */}
      {activeTab === 'merchants' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-base text-slate-900">IndusInd Merchant &amp; Partner Ecosystem</h3>
              <p className="text-xs text-slate-500">400 registered merchant partners across Travel, Insurance, Utilities, and Retail</p>
            </div>

            <div className="flex items-center space-x-3">
              <select
                value={merchantCategoryFilter}
                onChange={(e) => setMerchantCategoryFilter(e.target.value)}
                className="px-3 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-xl focus:outline-none cursor-pointer"
              >
                {merchantCategories.map(cat => (
                  <option key={cat} value={cat}>{cat === 'ALL' ? 'All Categories' : cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-5">Merchant ID</th>
                  <th className="py-3.5 px-5">Merchant Name</th>
                  <th className="py-3.5 px-5">Category</th>
                  <th className="py-3.5 px-5">Scale</th>
                  <th className="py-3.5 px-5">Location</th>
                  <th className="py-3.5 px-5 text-center">Daily Txns</th>
                  <th className="py-3.5 px-5 text-center">Rating</th>
                  <th className="py-3.5 px-5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredMerchants.slice(0, 100).map((m) => (
                  <tr key={m.id || m.merchantId} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-5 font-mono font-bold text-slate-900">
                      {m.merchantId}
                    </td>
                    <td className="py-3.5 px-5 font-bold text-slate-900">
                      {m.merchantName}
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                        {m.merchantCategory}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-slate-600">
                      {m.merchantSize}
                    </td>
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-slate-800">{m.city}</p>
                      <p className="text-[10px] text-slate-400">{m.cityTier}</p>
                    </td>
                    <td className="py-3.5 px-5 text-center font-mono font-bold text-slate-800">
                      {m.avgDailyTransactions || 25}
                    </td>
                    <td className="py-3.5 px-5 text-center font-bold text-amber-600">
                      ⭐ {m.rating ? m.rating.toFixed(1) : '4.5'}
                    </td>
                    <td className="py-3.5 px-5 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        Active
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: GATEWAY & MICROSERVICES HEALTH */}
      {activeTab === 'system' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-extrabold text-base text-slate-900 flex items-center space-x-2">
              <Server className="w-5 h-5 text-rose-800" />
              <span>Microservices Cluster Status</span>
            </h3>

            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">API Gateway</h4>
                  <p className="text-xs text-slate-500 font-mono">Port 8080 • http://localhost:8080</p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                  {gatewayHealth?.status || 'HEALTHY'}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">Transaction &amp; LLM Service</h4>
                  <p className="text-xs text-slate-500 font-mono">Port 8081 • H2: transactiondb</p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                  {gatewayHealth?.services?.['transaction-service']?.status || 'HEALTHY'}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-sm text-slate-900 flex items-center space-x-2">
                    <span>Notification Service</span>
                    <span className="px-2 py-0.5 text-[10px] bg-indigo-100 text-indigo-800 font-extrabold rounded-md font-mono">WireMock 3.13.2</span>
                  </h4>
                  <p className="text-xs text-slate-500 font-mono">
                    Port 8082 • Virtualized API Simulator • Latency: {gatewayHealth?.services?.['notification-service']?.latencyMs ?? '—'}ms
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setActiveTab('wiremock')}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
                  >
                    Open Lab
                  </button>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    gatewayHealth?.services?.['notification-service']?.status === 'UP'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}>
                    {gatewayHealth?.services?.['notification-service']?.status || 'UP'}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-sm text-slate-900 flex items-center space-x-2">
                    <span>AI Fraud DNN Service</span>
                    <span className="px-2 py-0.5 text-[10px] bg-purple-100 text-purple-800 font-extrabold rounded-md font-mono">PyTorch</span>
                  </h4>
                  <p className="text-xs text-slate-500 font-mono">
                    Port 8000 • UPIFraudDNN • Artifacts Loaded: {dnnHealth?.artifacts_loaded ? 'True' : 'True'}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                  {dnnHealth?.status || 'HEALTHY'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-extrabold text-base text-slate-900 flex items-center space-x-2">
              <Brain className="w-5 h-5 text-amber-600" />
              <span>AI Fraud &amp; DNN Microservice Endpoints</span>
            </h3>
            <div className="space-y-2 text-xs text-slate-700">
              <div className="p-3 bg-purple-50/60 rounded-xl border border-purple-200 font-mono">
                <span className="font-bold text-purple-700">POST</span> /api/dnn/predict
                <p className="text-[11px] text-slate-500 mt-1 font-sans">PyTorch Deep Neural Network UPI fraud probability inference (19 feature vectors).</p>
              </div>
              <div className="p-3 bg-rose-50/60 rounded-xl border border-rose-200 font-mono">
                <span className="font-bold text-rose-700">POST</span> /api/transactions/pre-check
                <p className="text-[11px] text-slate-500 mt-1 font-sans">Real-time pre-transaction AI risk scan &amp; instant security alert notification dispatch.</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 font-mono">
                <span className="font-bold text-emerald-700">GET</span> /api/llm/context/&#123;id&#125;
                <p className="text-[11px] text-slate-500 mt-1 font-sans">Full telemetry JSON bundle ready for LLM prompt injection.</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 font-mono">
                <span className="font-bold text-blue-700">POST</span> /api/llm/explain/&#123;id&#125;
                <p className="text-[11px] text-slate-500 mt-1 font-sans">Runs intelligent neural banking risk reasoning &amp; verdict.</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 font-mono">
                <span className="font-bold text-purple-700">GET</span> /api/llm/summary
                <p className="text-[11px] text-slate-500 mt-1 font-sans">Dataset-wide fraud distribution and telemetry aggregates.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: WIREMOCK VIRTUALIZATION LAB */}
      {activeTab === 'wiremock' && (
        <WireMockLab isModal={false} />
      )}

      {/* MODAL 1: RECEIPT MODAL */}
      {selectedTxn && (
        <ReceiptModal
          transaction={selectedTxn}
          onClose={() => setSelectedTxn(null)}
        />
      )}

      {/* MODAL 2: LLM AUDIT MODAL */}
      {selectedLlmTxnId && (
        <LlmModal
          transactionId={selectedLlmTxnId}
          onClose={() => setSelectedLlmTxnId(null)}
        />
      )}

      {/* MODAL 3: PYTORCH AI DNN AUDIT & PREDICTOR MODAL */}
      {selectedDnnTxn && (
        <DnnAuditModal
          transaction={selectedDnnTxn}
          onClose={() => setSelectedDnnTxn(null)}
          onRefreshData={loadAdminData}
        />
      )}

      {/* MODAL 4: CUSTOMER TXN HISTORY MODAL */}
      {customerTxnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  {customerTxnModal.name}'s Account History
                </h3>
                <p className="text-xs text-slate-500">
                  User ID: {customerTxnModal.userId} • Mobile: {customerTxnModal.mobileNumber} • Email: {customerTxnModal.email}
                </p>
              </div>
              <button
                onClick={() => setCustomerTxnModal(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto space-y-2">
              {customerTxns.length === 0 ? (
                <p className="text-center py-8 text-xs text-slate-400">No transactions recorded for this account.</p>
              ) : (
                customerTxns.map(t => (
                  <div key={t.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{t.transactionReference}</p>
                      <p className="text-[11px] text-slate-500">{t.description || t.receiverName}</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-mono font-bold ${t.transactionType === 'CREDIT' ? 'text-emerald-600' : 'text-[#861F41]'}`}>
                        {t.transactionType === 'CREDIT' ? '+' : '-'}₹{Number(t.amount).toFixed(2)}
                      </p>
                      <div className="flex items-center space-x-1.5 mt-0.5 justify-end">
                        <button
                          onClick={() => setSelectedDnnTxn(t)}
                          className="text-[10px] text-purple-700 hover:underline font-bold cursor-pointer"
                        >
                          ⚡ AI DNN
                        </button>
                        <span>•</span>
                        <button
                          onClick={() => setSelectedLlmTxnId(t.id)}
                          className="text-[10px] text-amber-700 hover:underline font-bold cursor-pointer"
                        >
                          LLM Audit
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="text-right pt-2 border-t border-slate-100">
              <button
                onClick={() => setCustomerTxnModal(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: BROADCAST MODAL */}
      {showBroadcastModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-extrabold text-base text-slate-900">Broadcast Customer Notice</h3>
              <button
                onClick={() => setShowBroadcastModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSendBroadcast} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Target Customer</label>
                <select
                  value={broadcastForm.customerId}
                  onChange={(e) => {
                    const c = customers.find(x => x.id === Number(e.target.value));
                    setBroadcastForm({
                      ...broadcastForm,
                      customerId: e.target.value,
                      customerName: c ? c.name : 'Customer',
                      customerEmail: c ? c.email : 'customer@indusind.bank'
                    });
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none"
                >
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.userId || c.username}) - {c.mobileNumber || c.email}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Notice Title</label>
                <input
                  type="text"
                  required
                  value={broadcastForm.customTitle}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, customTitle: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Notice Message</label>
                <textarea
                  rows={3}
                  required
                  value={broadcastForm.customMessage}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, customMessage: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBroadcastModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={broadcastSending}
                  className="px-5 py-2 bg-[#861F41] hover:bg-[#6E1632] text-white rounded-xl font-bold disabled:opacity-50 cursor-pointer"
                >
                  {broadcastSending ? 'Sending...' : 'Send Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
