import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  Send, 
  ArrowDownLeft, 
  ArrowUpRight, 
  CheckCircle2, 
  Bell, 
  Search, 
  Download, 
  Sparkles, 
  RefreshCw,
  PlusCircle,
  AlertCircle,
  CheckCheck,
  Smartphone,
  QrCode,
  ShieldCheck,
  Copy, 
  Check, 
  Building2, 
  ReceiptText, 
  AlertTriangle, 
  Lock, 
  Unlock,
  FileSpreadsheet,
  Crown,
  ShieldAlert,
  Wallet,
  Repeat,
  Globe,
  Sliders,
  HelpCircle,
  Filter,
  Clock,
  Zap,
  ChevronRight
} from 'lucide-react';
import { api } from '../services/api';
import ReceiptModal from './ReceiptModal';
import LlmModal from './LlmModal';
import IndusIndLogo from './IndusIndLogo';
import HeroSummary from './dashboard/HeroSummary';
import DailyLimitBar from './dashboard/DailyLimitBar';
import SummaryRow from './dashboard/SummaryRow';
import TransactionList from './dashboard/TransactionList';
import CardWidget from './dashboard/CardWidget';
import QuickServices from './dashboard/QuickServices';
import BeneficiaryRow from './dashboard/BeneficiaryRow';
import SecurityTipsCard from './dashboard/SecurityTipsCard';
import TransferConfirmModal from './dashboard/TransferConfirmModal';
import MediumRiskModal from './dashboard/MediumRiskModal';
import HighRiskModal from './dashboard/HighRiskModal';
import ProfileDrawer from './dashboard/ProfileDrawer';
import BottomNav from './dashboard/BottomNav';
import { SkeletonSummaryRow, SkeletonTransactionList } from './common/SkeletonLoader';
import { formatINR, formatDate, toTitleCase } from '../utils/formatters';

// Supported UPI & Payment Partners in India
const UPI_PROVIDERS = [
  {
    id: 'induspay',
    name: 'IndusPay UPI',
    shortName: 'IndusPay',
    bgColor: 'bg-rose-50',
    borderColor: 'border-rose-200',
    textColor: 'text-[#85142a]',
    badgeColor: 'bg-[#85142a] text-white',
    defaultHandle: '@indus',
    handles: ['@indus', '@okaxis', '@okhdfcbank'],
    iconText: 'Indus'
  },
  {
    id: 'gpay',
    name: 'Google Pay',
    shortName: 'GPay',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    textColor: 'text-blue-700',
    badgeColor: 'bg-blue-600 text-white',
    defaultHandle: '@okaxis',
    handles: ['@okaxis', '@okhdfcbank', '@oksbi', '@okicici'],
    iconText: 'GPay'
  },
  {
    id: 'phonepe',
    name: 'PhonePe',
    shortName: 'PhonePe',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
    textColor: 'text-purple-700',
    badgeColor: 'bg-purple-700 text-white',
    defaultHandle: '@ybl',
    handles: ['@ybl', '@ibl', '@axl'],
    iconText: 'Pe'
  },
  {
    id: 'paytm',
    name: 'Paytm UPI',
    shortName: 'Paytm',
    bgColor: 'bg-sky-50',
    borderColor: 'border-sky-200',
    textColor: 'text-sky-700',
    badgeColor: 'bg-sky-600 text-white',
    defaultHandle: '@paytm',
    handles: ['@paytm'],
    iconText: 'Paytm'
  },
  {
    id: 'bhim',
    name: 'BHIM UPI',
    shortName: 'BHIM',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    textColor: 'text-emerald-800',
    badgeColor: 'bg-emerald-700 text-white',
    defaultHandle: '@upi',
    handles: ['@upi'],
    iconText: 'BHIM'
  },
  {
    id: 'cred',
    name: 'CRED UPI',
    shortName: 'CRED',
    bgColor: 'bg-slate-50',
    borderColor: 'border-slate-300',
    textColor: 'text-slate-900',
    badgeColor: 'bg-black text-white',
    defaultHandle: '@cred',
    handles: ['@cred'],
    iconText: 'CRED'
  }
];

export default function CustomerDashboard({ 
  user, 
  refreshNotifications,
  notifStatus = 'UP',
  deliveryStatus = null,
  recoveredBanner = null,
  glitchCountdown = null,
  onRetryNotifications,
  onOpenWireMockLab,
  activeTab = 'overview',
  setActiveTab,
  profileDrawerOpen = false,
  setProfileDrawerOpen,
  globalSearchQuery = ''
}) {
  const [transactions, setTransactions] = useState([]);
  const [loadingTxns, setLoadingTxns] = useState(true);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [paymentMode, setPaymentMode] = useState('UPI'); // 'UPI' | 'BANK' | 'WITHIN_INDUS' | 'DEPOSIT'
  const [selectedUpiProvider, setSelectedUpiProvider] = useState(UPI_PROVIDERS[0]);

  // Summary Period Filter: '7d' | '30d' | '90d'
  const [summaryPeriod, setSummaryPeriod] = useState('30d');

  // Side Drawer for Profile & Account Details
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const effectiveDrawerOpen = typeof profileDrawerOpen === 'boolean' ? profileDrawerOpen : isDrawerOpen;
  const setEffectiveDrawerOpen = setProfileDrawerOpen || setIsDrawerOpen;

  // Account QR code modal
  const [showAccountQr, setShowAccountQr] = useState(false);

  // In-app quick toast notification
  const [feedbackToast, setFeedbackToast] = useState(null);

  // Dynamically derive UPI VPA handle from name
  const getInitialUpiName = (u) => {
    if (!u) return 'customer';
    if (u.name) {
      return u.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');
    }
    return (u.username || 'customer').toLowerCase().replace(/[^a-z0-9]+/g, '.');
  };
  const [upiIdUsername, setUpiIdUsername] = useState(() => getInitialUpiName(user));

  useEffect(() => {
    if (user) {
      setUpiIdUsername(getInitialUpiName(user));
    }
  }, [user]);

  const [selectedHandle, setSelectedHandle] = useState('@indus');
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [selectedLlmTxnId, setSelectedLlmTxnId] = useState(null);
  const [customerProfile, setCustomerProfile] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [notifFilter, setNotifFilter] = useState('ALL');
  const [copiedRef, setCopiedRef] = useState('');

  // Payment Form State
  const [payForm, setPayForm] = useState({
    accountNumber: 'INDUS100200300',
    ifscCode: 'INDB0000001',
    beneficiaryName: 'Aarav Sharma',
    amount: '1500',
    transactionType: 'DEBIT',
    description: 'Family & Personal'
  });
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [payError, setPayError] = useState('');
  const [paySuccessMsg, setPaySuccessMsg] = useState('');

  // Risk-Based Transaction Flow State
  const [mediumRiskModal, setMediumRiskModal] = useState({ open: false, preCheck: null, payload: null });
  const [highRiskModal, setHighRiskModal] = useState({ open: false, preCheck: null, payload: null });
  const [isAiChecking, setIsAiChecking] = useState(false);

  // Card Settings (Loaded from GET /api/card/settings, never keeping separate copy)
  const [cardSettings, setCardSettings] = useState({
    isFrozen: false,
    onlineEnabled: true,
    internationalEnabled: false,
    cardNumber: '4092841099200300',
    cardLast4: '0300',
    cardExpiry: '09/30',
    cardVariant: 'Pioneer RuPay Platinum',
    creditLimit: 200000,
    usedLimit: 42500
  });

  // Blocked Transaction Modal State
  const [blockedTxnModal, setBlockedTxnModal] = useState(null);

  // Auto-dismiss feedback toast
  useEffect(() => {
    if (feedbackToast) {
      const timer = setTimeout(() => setFeedbackToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [feedbackToast]);

  // Sync global search from AppHeader if present
  useEffect(() => {
    if (globalSearchQuery) {
      setSearchQuery(globalSearchQuery);
      if (activeTab === 'overview') {
        setActiveTab('passbook');
      }
    }
  }, [globalSearchQuery]);

  // Fetch transactions
  const fetchTransactions = async () => {
    setLoadingTxns(true);
    try {
      const data = await api.getMyTransactions();
      setTransactions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load transactions:', err);
    } finally {
      setLoadingTxns(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
    api.getProfile().then(p => {
      if (p) setCustomerProfile(p);
    }).catch(() => {});
  }, []);

  // Sync Card Settings from GET /api/card/settings & 15s Polling across tabs/devices
  const fetchCardSettings = async () => {
    try {
      const data = await api.getCardSettings();
      if (data) {
        setCardSettings(data);
      }
    } catch (err) {
      // Ignore background polling glitches
    }
  };

  useEffect(() => {
    fetchCardSettings();
    const interval = setInterval(fetchCardSettings, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleUpdateCardSetting = async (setting, value, otp = null) => {
    try {
      const updated = await api.updateCardSetting(setting, value, otp);
      setCardSettings(updated);
      setFeedbackToast({
        type: setting === 'isFrozen' && value ? 'warning' : 'success',
        message: setting === 'isFrozen'
          ? (value ? 'Card frozen. Outbound payments are paused.' : 'Card unlocked. Payments resumed.')
          : setting === 'onlineEnabled'
          ? (value ? 'Online Transactions enabled.' : 'Online Transactions disabled.')
          : (value ? 'International Usage enabled.' : 'International Usage disabled.')
      });
      return updated;
    } catch (err) {
      setFeedbackToast({
        type: 'error',
        message: err.message || 'Failed to update card setting.'
      });
      throw err;
    }
  };

  const handleRequestUnfreezeOtp = async () => {
    try {
      return await api.requestUnfreezeOtp();
    } catch (err) {
      setFeedbackToast({
        type: 'error',
        message: err.message || 'Failed to dispatch verification code.'
      });
      throw err;
    }
  };

  // Dynamic user card details from backend record
  const userAccNumber = customerProfile?.accountNumber || user?.accountNumber || 'INDUS100200300';
  const userCardLast4 = userAccNumber.replace(/\D/g, '').slice(-4) || '0300';
  const userCardExpiry = customerProfile?.cardExpiry || '09/30';
  const userCardVariant = customerProfile?.cardVariant || 'Pioneer RuPay Platinum';

  // Balances calculation
  const initialBalance = 25000.00;
  const netChange = transactions.reduce((acc, t) => {
    const val = Number(t.amount) || 0;
    return t.transactionType === 'CREDIT' ? acc + val : acc - val;
  }, 0);
  const currentBalance = initialBalance + netChange;

  // Daily spend calculation (last 24 hours / recent debits)
  const todayDebit = transactions
    .filter(t => t.transactionType === 'DEBIT')
    .slice(0, 5)
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const dailyLimit = 100000.00;

  // Summary Row Period Calculation (7d / 30d / 90d) - strictly matches transactions
  const now = new Date();
  const periodDays = summaryPeriod === '7d' ? 7 : summaryPeriod === '90d' ? 90 : 30;
  const periodCutoff = new Date(now.getTime() - periodDays * 24 * 60 * 60 * 1000);

  const periodTransactions = transactions.filter(t => {
    if (!t.createdAt) return true;
    return new Date(t.createdAt) >= periodCutoff;
  });

  const periodCredits = periodTransactions.filter(t => t.transactionType === 'CREDIT');
  const periodDebits = periodTransactions.filter(t => t.transactionType === 'DEBIT');

  const periodCreditSum = periodCredits.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const periodDebitSum = periodDebits.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

  const enteredAmount = parseFloat(payForm.amount) || 0;

  const handleSelectUpiProvider = (provider) => {
    setSelectedUpiProvider(provider);
    setSelectedHandle(provider.defaultHandle);
  };

  const openPaymentModal = (mode = 'UPI', upiProvider = UPI_PROVIDERS[0]) => {
    setPayError('');
    setPaySuccessMsg('');
    setPaymentMode(mode);
    if (mode === 'UPI') {
      setSelectedUpiProvider(upiProvider);
      setSelectedHandle(upiProvider.defaultHandle);
      setPayForm({
        accountNumber: `${upiIdUsername}${upiProvider.defaultHandle}`,
        ifscCode: 'INDB0000001',
        beneficiaryName: `${upiProvider.shortName} Beneficiary`,
        amount: '1000',
        transactionType: 'DEBIT',
        description: `Payment via ${upiProvider.name}`
      });
    } else if (mode === 'WITHIN_INDUS') {
      setPayForm({
        accountNumber: 'INDUS987654321',
        ifscCode: 'INDB0000001',
        beneficiaryName: 'IndusInd Beneficiary Account',
        amount: '2000',
        transactionType: 'DEBIT',
        description: 'Within IndusInd Bank Transfer'
      });
    } else if (mode === 'DEPOSIT') {
      setPayForm({
        accountNumber: 'INDUS100200300',
        ifscCode: 'INDB0000001',
        beneficiaryName: user?.name || 'Self Account',
        amount: '5000',
        transactionType: 'CREDIT',
        description: 'IndusInd Pioneer Passbook Self-Deposit'
      });
    } else {
      setPayForm({
        accountNumber: 'INDUS987654321',
        ifscCode: 'INDB0000001',
        beneficiaryName: 'Beneficiary Account',
        amount: '2500',
        transactionType: 'DEBIT',
        description: 'IMPS 24x7 Domestic Fund Transfer'
      });
    }
    setShowPayModal(true);
  };

  // Step 1: Validate and open review modal
  const handleProceedToReview = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setPayError('');
    setPaySuccessMsg('');

    if (enteredAmount <= 0) {
      setPayError('Please enter a valid amount greater than zero.');
      return;
    }

    if (payForm.transactionType === 'DEBIT' && enteredAmount > currentBalance) {
      setPayError(`Insufficient Funds: Transfer amount (₹${enteredAmount.toLocaleString('en-IN')}) exceeds available account balance (${formatINR(currentBalance)}).`);
      return;
    }

    setShowPayModal(false);
    setShowConfirmModal(true);
  };

  // Step 2: Confirmed execution with AI check
  const handleConfirmTransfer = async () => {
    if (cardSettings?.isFrozen && payForm.transactionType !== 'CREDIT') {
      setShowPayModal(false);
      setShowConfirmModal(false);
      setBlockedTxnModal({
        open: true,
        code: 'TXN_BLOCKED',
        reason: 'CARD_FROZEN',
        message: 'Your card is currently frozen. Unfreeze your card in Card Settings to continue with outbound payments.'
      });
      return;
    }

    setSubmittingPayment(true);
    setPayError('');

    try {
      let finalBeneficiary = payForm.accountNumber;
      if (paymentMode === 'UPI') {
        finalBeneficiary = `${upiIdUsername}${selectedHandle}`;
      }

      let finalDescription = payForm.description || 'IndusInd Bank Transfer';
      if (paymentMode === 'UPI') {
        finalDescription = `[IndusPay: ${selectedUpiProvider.shortName}] ${payForm.description || 'UPI Transfer'}`;
      } else if (paymentMode === 'WITHIN_INDUS') {
        finalDescription = `[Within IndusInd] ${payForm.description || 'Internal Transfer'}`;
      }

      const payload = {
        accountNumber: finalBeneficiary,
        amount: enteredAmount,
        transactionType: payForm.transactionType,
        description: finalDescription,
        receiverName: paymentMode === 'UPI' ? `${selectedUpiProvider.shortName} Payee` : payForm.beneficiaryName || 'Beneficiary Account',
        paymentApp: paymentMode === 'UPI' ? selectedUpiProvider.name : 'IndusNet Digital Banking',
        deviceType: 'Web'
      };

      setIsAiChecking(true);
      let preCheck = null;
      try {
        preCheck = await api.preCheckTransaction(payload);
      } catch (checkErr) {
        console.warn('IndusInd AI pre-check fallback:', checkErr);
      } finally {
        setIsAiChecking(false);
      }

      const riskCat = (preCheck?.riskClassification || preCheck?.riskLevel || 'LOW RISK').toUpperCase();

      // RULE 3: HIGH RISK — Block Pending Security Review
      // Do not transfer money automatically.
      // Display prominent suspicious-transaction warning and ask customer whether they initiated the transaction.
      if (riskCat.includes('HIGH') || Boolean(preCheck?.isFraudPredicted)) {
        setShowConfirmModal(false);
        setSubmittingPayment(false);
        setHighRiskModal({ open: true, preCheck, payload });
        if (refreshNotifications) setTimeout(refreshNotifications, 400);
        return;
      }

      // RULE 2: MEDIUM RISK — Customer Confirmation Required
      // Pause transaction before transferring money.
      // Display amount, beneficiary, and warning that additional verification is required.
      if (riskCat.includes('MEDIUM')) {
        setShowConfirmModal(false);
        setSubmittingPayment(false);
        setMediumRiskModal({ open: true, preCheck, payload });
        if (refreshNotifications) setTimeout(refreshNotifications, 400);
        return;
      }

      // RULE 1: LOW RISK — Automatic Transaction Processing
      // When the API predicts LOW risk, do not display a fraud warning, risk classification, or customer consent screen.
      // Automatically proceed with transaction after fraud prediction is received.
      // Complete transfer through existing payment-processing flow.
      // Display successful transaction receipt only after payment system confirms transfer.
      // If payment processing fails, show appropriate failure status instead of success.
      await executeFinalTransaction({
        ...payload,
        verificationToken: preCheck?.verificationToken
      });
      setShowConfirmModal(false);

    } catch (err) {
      setPayError(err.message || 'Payment processing failed. Please check details.');
      setShowConfirmModal(false);
      setShowPayModal(true);
    } finally {
      setSubmittingPayment(false);
    }
  };

  const executeFinalTransaction = async (payload) => {
    if (cardSettings?.isFrozen && payload?.transactionType !== 'CREDIT') {
      setShowPayModal(false);
      setShowConfirmModal(false);
      setMediumRiskModal({ open: false, preCheck: null, payload: null });
      setHighRiskModal({ open: false, preCheck: null, payload: null });
      setBlockedTxnModal({
        open: true,
        code: 'TXN_BLOCKED',
        reason: 'CARD_FROZEN',
        message: 'Your card is currently frozen. Unfreeze your card in Card Settings to continue with outbound payments.'
      });
      return;
    }

    setSubmittingPayment(true);
    setPayError('');
    try {
      const result = await api.createTransaction(payload);
      setShowPayModal(false);
      setShowConfirmModal(false);

      // Only show receipt on confirmed SUCCESS (Rule 1)
      if (result && result.status === 'SUCCESS') {
        setSelectedTxn(result);
      }
      await fetchTransactions();
      if (refreshNotifications) {
        setTimeout(refreshNotifications, 600);
      }
      return result;
    } catch (err) {
      if (err.data?.code === 'TXN_BLOCKED' || err.code === 'TXN_BLOCKED') {
        setShowPayModal(false);
        setShowConfirmModal(false);
        setMediumRiskModal({ open: false, preCheck: null, payload: null });
        setHighRiskModal({ open: false, preCheck: null, payload: null });
        setBlockedTxnModal({
          open: true,
          code: 'TXN_BLOCKED',
          reason: err.data?.reason || err.reason || 'CARD_FROZEN',
          message: err.data?.message || err.message || 'Transaction blocked by card security controls.'
        });
      } else {
        setPayError(err.message || 'Payment execution failed.');
        throw err;
      }
    } finally {
      setSubmittingPayment(false);
    }
  };

  // Medium Risk Handlers
  const handleMediumRiskConfirmWithOtp = async (otpCode) => {
    const finalPayload = {
      ...mediumRiskModal.payload,
      verificationToken: mediumRiskModal.preCheck?.verificationToken,
      customerInitiatedConfirmed: true,
      otp: otpCode
    };
    await executeFinalTransaction(finalPayload);
    setMediumRiskModal({ open: false, preCheck: null, payload: null });
  };

  const handleMediumRiskDeny = async () => {
    try {
      await api.denyTransaction({
        ...mediumRiskModal.payload,
        verificationToken: mediumRiskModal.preCheck?.verificationToken,
        customerDenied: true,
        denialReason: 'Customer reported: Did not initiate medium risk transaction'
      });
      await fetchTransactions();
      if (refreshNotifications) {
        setTimeout(refreshNotifications, 500);
      }
    } catch (err) {
      console.warn('Deny transaction error:', err);
    }
  };

  // High Risk Handlers
  const handleHighRiskConfirmInitiation = async () => {
    try {
      await api.createTransaction({
        ...highRiskModal.payload,
        verificationToken: highRiskModal.preCheck?.verificationToken,
        customerInitiatedConfirmed: true
      });
      await fetchTransactions();
      if (refreshNotifications) {
        setTimeout(refreshNotifications, 500);
      }
    } catch (err) {
      console.warn('High risk hold recording:', err);
    }
  };

  const handleHighRiskDeny = async () => {
    try {
      await api.denyTransaction({
        ...highRiskModal.payload,
        verificationToken: highRiskModal.preCheck?.verificationToken,
        customerDenied: true,
        denialReason: 'Customer reported: Did not initiate high risk transaction'
      });
      await fetchTransactions();
      if (refreshNotifications) {
        setTimeout(refreshNotifications, 500);
      }
    } catch (err) {
      console.warn('Deny high risk transaction error:', err);
    }
  };

  const handleCopyRef = (ref) => {
    navigator.clipboard.writeText(ref);
    setCopiedRef(ref);
    setTimeout(() => setCopiedRef(''), 2000);
  };

  const handleAcknowledgeRisk = (t) => {
    setFeedbackToast({
      type: 'success',
      message: `Risk alert for Ref: ${t.transactionReference} confirmed as legitimate.`
    });
  };

  const handleReportRisk = (t) => {
    setFeedbackToast({
      type: 'warning',
      message: `Report filed for Ref: ${t.transactionReference}. Fraud Operations notified.`
    });
  };

  const exportCsv = () => {
    if (!transactions.length) return;
    const headers = ['Date', 'Reference', 'Type', 'Amount', 'Beneficiary', 'PaymentApp', 'Description'];
    const rows = transactions.map(t => [
      t.createdAt ? new Date(t.createdAt).toLocaleString('en-IN') : '',
      t.transactionReference || '',
      t.transactionType || '',
      t.amount || '',
      t.accountNumber || '',
      t.paymentApp || '',
      `"${(t.description || '').replace(/"/g, '""')}"`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `IndusInd_Passbook_Statement_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setFeedbackToast({
      type: 'success',
      message: 'Passbook statement exported to CSV successfully.'
    });
  };

  const sortedOldestFirst = [...transactions].sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
  let runningBal = initialBalance;
  const runningBalancesMap = {};
  sortedOldestFirst.forEach((t) => {
    const val = Number(t.amount) || 0;
    if (t.transactionType === 'CREDIT') {
      runningBal += val;
    } else {
      runningBal -= val;
    }
    runningBalancesMap[t.id] = runningBal;
  });

  const filteredTransactions = transactions.filter(t => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q ||
      (t.transactionReference && t.transactionReference.toLowerCase().includes(q)) ||
      (t.description && t.description.toLowerCase().includes(q)) ||
      (t.accountNumber && t.accountNumber.toLowerCase().includes(q)) ||
      (t.receiverName && t.receiverName.toLowerCase().includes(q)) ||
      (t.paymentApp && t.paymentApp.toLowerCase().includes(q));

    const matchesType = filterType === 'ALL' || t.transactionType === filterType;
    return matchesSearch && matchesType;
  });

  const recentOutboundTransfers = transactions.filter(t => t.transactionType === 'DEBIT').slice(0, 6);
  const cardTransactions = transactions.filter(t => 
    (t.paymentApp && (t.paymentApp.includes('UPI') || t.paymentApp.includes('Card') || t.paymentApp.includes('IndusNet'))) || 
    t.transactionType === 'DEBIT'
  ).slice(0, 6);

  const debitTxns = transactions.filter(t => t.transactionType === 'DEBIT');
  const creditTxns = transactions.filter(t => t.transactionType === 'CREDIT');
  const totalDebitSpend = debitTxns.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const totalCreditInflow = creditTxns.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 space-y-6 pb-24 md:pb-12">
      
      {/* 1. SLIMMED EXECUTIVE HERO BANNER */}
      <HeroSummary
        customerName={customerProfile?.name || user?.name || user?.username || 'Pioneer Member'}
        accountNumber={customerProfile?.accountNumber || 'INDUS100200300'}
        onPayUpi={() => openPaymentModal('UPI', UPI_PROVIDERS[0])}
        onTransferImps={() => openPaymentModal('BANK')}
        onAddFunds={() => openPaymentModal('DEPOSIT')}
        onDownloadStatement={exportCsv}
        onShowQr={() => setShowAccountQr(true)}
      />

      {/* NOTIFICATION SERVICE RESILIENCE, 10s AUTO-RETRY & WORKAROUND BANNER */}
      {(() => {
        const pending = deliveryStatus?.pendingRetries || [];
        const latestFailed = (deliveryStatus?.recentDeliveries || []).find(d => d.status === 'FAILED_OUTBOX_SAVED');
        if (pending.length > 0) {
          const item = pending[0];
          return (
            <div className="bg-amber-50 border border-amber-300 text-amber-950 px-5 py-4 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-sm animate-in fade-in">
              <div className="flex items-start space-x-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Clock className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <p className="font-bold text-[14px] leading-tight text-amber-950 flex flex-wrap items-center gap-2">
                    <span>Notification Service (8082) is Down — Auto-Retry Queued</span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-amber-200 text-amber-900">
                      Retry #{(item.retryCount || 0) + 1}/{item.maxRetries || 3} {item.secondsUntilNextRetry > 0 ? `in ${item.secondsUntilNextRetry}s` : 'now...'}
                    </span>
                    {glitchCountdown && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-indigo-100 text-indigo-800 border border-indigo-200">
                        Glitch ({glitchCountdown.modeLabel}) recovers in {glitchCountdown.secondsLeft}s
                      </span>
                    )}
                  </p>
                  <p className="text-[12px] text-amber-800 mt-1">
                    Fault: <strong className="font-mono">{item.lastError}</strong>. Your transaction &amp; AI fraud checks remain protected; queued alert <code className="font-mono bg-amber-100 px-1 rounded">{item.transactionReference}</code> will automatically retry {item.secondsUntilNextRetry > 0 ? <>in <strong>{item.secondsUntilNextRetry}s</strong></> : <strong>shortly</strong>}.
                    {pending.length > 1 && ` (+${pending.length - 1} more queued)`}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                {onRetryNotifications && (
                  <button
                    type="button"
                    onClick={onRetryNotifications}
                    className="px-3.5 py-2 bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs rounded-xl cursor-pointer flex items-center space-x-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry Now</span>
                  </button>
                )}
                {onOpenWireMockLab && (
                  <button
                    type="button"
                    onClick={onOpenWireMockLab}
                    className="px-3.5 py-2 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    WireMock Lab
                  </button>
                )}
              </div>
            </div>
          );
        }

        if (recoveredBanner) {
          return (
            <div className="bg-emerald-50 border border-emerald-300 text-emerald-950 px-5 py-3.5 rounded-2xl flex items-center justify-between gap-3 shadow-sm animate-in fade-in">
              <div className="flex items-center space-x-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <p className="text-[13px] font-semibold">
                  Notification Service Recovered! Queued security/payment alert (<code className="font-mono">{recoveredBanner.reference}</code>) was delivered automatically on retry #{recoveredBanner.attempt}.
                </p>
              </div>
            </div>
          );
        }

        if (notifStatus === 'DOWN' || deliveryStatus?.serviceHealth === 'DOWN') {
          return (
            <div className="bg-rose-50 border border-rose-200 text-rose-950 px-5 py-3.5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center space-x-3">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                <div className="text-[12px]">
                  <p className="font-bold text-rose-900 flex flex-wrap items-center gap-2">
                    <span>Notification Service (8082) Unreachable — In-App Fallback Active</span>
                    {glitchCountdown && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-indigo-100 text-indigo-800 border border-indigo-200">
                        Glitch ({glitchCountdown.modeLabel}) recovers in {glitchCountdown.secondsLeft}s
                      </span>
                    )}
                  </p>
                  <p className="text-rose-700 mt-0.5">
                    {latestFailed
                      ? `Alert ${latestFailed.transactionReference} preserved in In-App Security Outbox after 3 failed retries.`
                      : 'Payments & AI Fraud Shield continue normally; cached alerts remain available while 8082 is down.'}
                  </p>
                </div>
              </div>
              {onOpenWireMockLab && (
                <button
                  type="button"
                  onClick={onOpenWireMockLab}
                  className="px-3.5 py-1.5 bg-rose-700 hover:bg-rose-800 text-white font-bold text-xs rounded-xl cursor-pointer shrink-0"
                >
                  Open WireMock Lab
                </button>
              )}
            </div>
          );
        }

        if (notifStatus === 'DEGRADED_SLOW' || deliveryStatus?.serviceHealth === 'DEGRADED_SLOW') {
          return (
            <div className="bg-amber-50/90 border border-amber-200 text-amber-900 px-5 py-3 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-[12px]">
              <div className="flex items-center space-x-2.5">
                <Zap className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <strong>High Latency Detected on Notification Service (8082):</strong> Asynchronous dispatch prevented payment delays while downstream alerts complete slowly.
                </span>
              </div>
              {glitchCountdown && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                  Glitch ({glitchCountdown.modeLabel}) recovers in {glitchCountdown.secondsLeft}s
                </span>
              )}
            </div>
          );
        }

        if (glitchCountdown) {
          return (
            <div className="bg-indigo-50 border border-indigo-200 text-indigo-900 px-5 py-3 rounded-2xl flex items-center justify-between gap-3 text-[12px]">
              <div className="flex items-center space-x-2.5">
                <Clock className="w-4 h-4 text-indigo-600 shrink-0 animate-pulse" />
                <span>
                  <strong>Temporary Glitch ({glitchCountdown.modeLabel}) Active:</strong> WireMock will auto-recover to Normal in <strong>{glitchCountdown.secondsLeft}s</strong>.
                </span>
              </div>
            </div>
          );
        }

        return null;
      })()}

      {/* PROMINENT FROZEN CARD & PAYMENTS BANNER */}
      {cardSettings?.isFrozen && (
        <div className="bg-rose-50 border border-rose-300 text-rose-950 px-5 py-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm animate-in fade-in">
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Lock className="w-5 h-5" strokeWidth={2.2} />
            </div>
            <div>
              <p className="font-bold text-[15px] leading-tight text-rose-900">
                Card &amp; Outbound Payments Are Frozen
              </p>
              <p className="text-[13px] text-rose-700 mt-0.5">
                All debit transfers, UPI payments, and card charges are paused for security.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveTab('cards');
              window.scrollTo({ top: 300, behavior: 'smooth' });
            }}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-[13px] rounded-xl shadow-xs cursor-pointer shrink-0 transition-colors flex items-center space-x-1.5"
          >
            <Unlock className="w-4 h-4" />
            <span>Unfreeze Card</span>
          </button>
        </div>
      )}

      {/* =========================================================================
          TAB 1: OVERVIEW (Stacked Cohesive Layers - Zero Blank Space)
          ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          
          {/* LAYER 1: Financial Snapshot & Cleared Funds Deck (Full-Width) */}
          <section className="space-y-4">
            {loadingTxns ? (
              <SkeletonSummaryRow />
            ) : (
              <SummaryRow
                currentBalance={currentBalance}
                period={summaryPeriod}
                onPeriodChange={setSummaryPeriod}
                moneyIn={periodCreditSum}
                moneyOut={periodDebitSum}
                inCount={periodCredits.length}
                outCount={periodDebits.length}
                accountNumber={customerProfile?.accountNumber || 'INDUS100200300'}
              />
            )}
          </section>

          {/* LAYER 2: Instant Transfer & Beneficiary Routing Hub (Full-Width) */}
          <section className="bg-white rounded-[20px] border border-slate-200/80 shadow-banking-card p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-xl bg-rose-50 text-[#85142a] flex items-center justify-center shadow-xs">
                    <Send className="w-4 h-4 text-[#85142a]" strokeWidth={2} />
                  </div>
                  <h2 className="text-[18px] sm:text-[20px] font-bold text-slate-900 tracking-tight">
                    Instant Payments &amp; Quick Transfer Hub
                  </h2>
                </div>
                <p className="text-[13px] text-slate-500 mt-0.5">
                  Zero-fee instant routing via IndusPay UPI, IMPS 24x7, or internal IndusInd account
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-[12px] tabular-nums font-bold text-slate-700 bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
                  Daily Limit: {formatINR(todayDebit)} of {formatINR(dailyLimit)}
                </span>
              </div>
            </div>

            {/* 4 Payment Channel Cards in full-width grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <button
                onClick={() => openPaymentModal('UPI', UPI_PROVIDERS[0])}
                className="p-4 rounded-2xl border-2 border-rose-200 hover:border-[#85142a] bg-rose-50/40 hover:bg-rose-50/80 transition-all text-left flex flex-col justify-between group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-[#85142a] text-white flex items-center justify-center shadow-xs mb-2">
                  <Smartphone className="w-5 h-5 text-amber-200" strokeWidth={1.75} />
                </div>
                <div>
                  <span className="font-bold text-[14px] sm:text-[15px] text-[#500a18] group-hover:text-[#85142a] block">
                    IndusPay UPI
                  </span>
                  <p className="text-[12px] text-slate-500 mt-0.5 line-clamp-1">
                    Send to any UPI handle
                  </p>
                  <span className="text-[11px] font-bold text-[#85142a] mt-1.5 inline-block">Instant • Zero Fee</span>
                </div>
              </button>

              <button
                onClick={() => openPaymentModal('BANK')}
                className="p-4 rounded-2xl border-2 border-slate-200 hover:border-[#85142a] bg-slate-50 hover:bg-rose-50/40 transition-all text-left flex flex-col justify-between group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-800 text-white flex items-center justify-center shadow-xs mb-2">
                  <Building2 className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <div>
                  <span className="font-bold text-[14px] sm:text-[15px] text-slate-800 group-hover:text-[#85142a] block">
                    IMPS Transfer
                  </span>
                  <p className="text-[12px] text-slate-500 mt-0.5 line-clamp-1">
                    To any bank IFSC
                  </p>
                  <span className="text-[11px] font-bold text-slate-600 mt-1.5 inline-block">24x7 Real-time</span>
                </div>
              </button>

              <button
                onClick={() => openPaymentModal('WITHIN_INDUS')}
                className="p-4 rounded-2xl border-2 border-slate-200 hover:border-[#85142a] bg-slate-50 hover:bg-rose-50/40 transition-all text-left flex flex-col justify-between group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#85142a] to-[#500a18] text-white flex items-center justify-center shadow-xs mb-2">
                  <Lock className="w-5 h-5 text-amber-300" strokeWidth={1.75} />
                </div>
                <div>
                  <span className="font-bold text-[14px] sm:text-[15px] text-slate-800 group-hover:text-[#85142a] block">
                    Within IndusInd
                  </span>
                  <p className="text-[12px] text-slate-500 mt-0.5 line-clamp-1">
                    IndusInd to IndusInd
                  </p>
                  <span className="text-[11px] font-bold text-emerald-600 mt-1.5 inline-block">0-Second Clearing</span>
                </div>
              </button>

              <button
                onClick={() => openPaymentModal('DEPOSIT')}
                className="p-4 rounded-2xl border-2 border-emerald-200 hover:border-emerald-500 bg-emerald-50/40 hover:bg-emerald-50/80 transition-all text-left flex flex-col justify-between group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs mb-2">
                  <PlusCircle className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <div>
                  <span className="font-bold text-[14px] sm:text-[15px] text-slate-800 group-hover:text-emerald-700 block">
                    Self-Deposit
                  </span>
                  <p className="text-[12px] text-slate-500 mt-0.5 line-clamp-1">
                    Top up passbook funds
                  </p>
                  <span className="text-[11px] font-bold text-emerald-600 mt-1.5 inline-block">Immediate Credit</span>
                </div>
              </button>
            </div>

            {/* Quick Pay Beneficiaries row inside this same layer */}
            <div className="pt-4 border-t border-slate-100">
              <BeneficiaryRow
                embedded={true}
                onSelectBeneficiary={(b) => {
                  setPayForm({
                    accountNumber: b.handle || b.account || 'INDUS100200300',
                    ifscCode: b.ifsc || 'INDB0000001',
                    beneficiaryName: b.name,
                    amount: '1500',
                    transactionType: 'DEBIT',
                    description: `Transfer to ${b.name}`
                  });
                  setPaymentMode(b.handle ? 'UPI' : 'BANK');
                  setShowPayModal(true);
                }}
                onAddNewPayee={() => {
                  setPaymentMode('BANK');
                  setShowPayModal(true);
                }}
              />
            </div>
          </section>

          {/* LAYER 3: Card Security, Daily Limits & Quick Services (Balanced Dual-Deck) */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 min-w-0">
              <CardWidget
                customerName={customerProfile?.name || user?.name || user?.username}
                accountNumber={userAccNumber}
                cardLast4={cardSettings?.cardLast4 || userCardLast4}
                cardNumber={cardSettings?.cardNumber}
                cardExpiry={cardSettings?.cardExpiry || userCardExpiry}
                cardVariant={cardSettings?.cardVariant || userCardVariant}
                creditLimit={cardSettings?.creditLimit ? Number(cardSettings.creditLimit) : 200000}
                usedLimit={cardSettings?.usedLimit ? Number(cardSettings.usedLimit) : 42500}
                cardFrozen={Boolean(cardSettings?.isFrozen)}
                onlineActive={Boolean(cardSettings?.onlineEnabled)}
                intlActive={Boolean(cardSettings?.internationalEnabled)}
                onUpdateSetting={handleUpdateCardSetting}
                onRequestUnfreezeOtp={handleRequestUnfreezeOtp}
              />
            </div>

            <div className="lg:col-span-6 flex flex-col gap-5 min-w-0">
              <DailyLimitBar
                dailyUsed={todayDebit}
                dailyLimit={dailyLimit}
              />
              <QuickServices
                onPayBills={() => openPaymentModal('UPI')}
                onRecharge={() => openPaymentModal('UPI')}
                onFixedDeposit={() => {
                  setFeedbackToast({
                    type: 'info',
                    message: 'Fixed Deposit booking opened. Special 7.85% p.a. rate applied.'
                  });
                }}
                onStatements={exportCsv}
                onChequeBook={() => {
                  setFeedbackToast({
                    type: 'success',
                    message: 'Cheque book order placed (25 leaves).'
                  });
                }}
                onHelp={() => {
                  setFeedbackToast({
                    type: 'info',
                    message: '24x7 Pioneer Concierge: Dial 1860 267 7777.'
                  });
                }}
              />
              <SecurityTipsCard
                onHelp={() => {
                  setFeedbackToast({
                    type: 'info',
                    message: '24x7 Pioneer Concierge & Fraud Hotline: 1860 267 7777.'
                  });
                }}
              />
            </div>
          </section>

          {/* LAYER 4: Real-time Transaction Ledger & Recent Activity Stream (Full-Width) */}
          <section>
            {loadingTxns ? (
              <div className="bg-white rounded-[20px] p-6 border border-slate-200">
                <SkeletonTransactionList count={5} />
              </div>
            ) : (
              <TransactionList
                transactions={transactions}
                onViewAll={() => setActiveTab('passbook')}
                onAuditTxn={(id) => setSelectedLlmTxnId(id)}
                onViewReceipt={(t) => setSelectedTxn(t)}
                onInitiateTransfer={() => openPaymentModal('UPI')}
                onAcknowledgeRisk={handleAcknowledgeRisk}
                onReportRisk={handleReportRisk}
              />
            )}
          </section>

        </div>
      )}

      {/* =========================================================================
          TAB 2: PAY & TRANSFER HUB (Stacked Layers - Zero Blank Space)
          ========================================================================= */}
      {activeTab === 'transfer' && (
        <div className="space-y-8">
          
          {/* LAYER 1: Transfer Mode Selection Deck */}
          <section className="bg-white rounded-[20px] p-6 sm:p-8 border border-slate-200/80 shadow-banking-card space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#85142a] text-white flex items-center justify-center shadow-xs">
                    <Send className="w-4 h-4 text-amber-200" strokeWidth={1.75} />
                  </div>
                  <h2 className="text-[20px] font-bold text-slate-900 tracking-tight">
                    Instant Transfer Hub
                  </h2>
                </div>
                <p className="text-[14px] text-slate-500 mt-1">
                  Select payment route or enter recipient credentials below
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-[13px] tabular-nums font-bold text-slate-700 bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
                  Daily Limit: {formatINR(todayDebit)} of {formatINR(dailyLimit)} used
                </span>
              </div>
            </div>

            {/* Payment Channels Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                onClick={() => {
                  setPaymentMode('UPI');
                  setPayForm(prev => ({
                    ...prev,
                    accountNumber: `${upiIdUsername}@indus`,
                    beneficiaryName: 'IndusPay Beneficiary',
                    transactionType: 'DEBIT',
                    description: 'UPI Fund Transfer'
                  }));
                }}
                className={`p-5 rounded-2xl border-2 transition-all text-left flex items-start space-x-3.5 cursor-pointer ${
                  paymentMode === 'UPI' 
                    ? 'border-[#85142a] bg-rose-50/80 shadow-xs ring-2 ring-rose-200' 
                    : 'border-rose-200 bg-rose-50/30 hover:bg-rose-50/70'
                }`}
              >
                <div className="w-11 h-11 rounded-xl bg-[#85142a] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                  <Smartphone className="w-5 h-5 text-amber-200" strokeWidth={1.75} />
                </div>
                <div>
                  <span className="font-bold text-[15px] text-[#500a18] block">
                    IndusPay UPI
                  </span>
                  <p className="text-[13px] text-slate-500 mt-0.5 leading-tight">
                    Send to any UPI handle (@indus, @okaxis)
                  </p>
                  <span className="text-[12px] font-bold text-[#85142a] mt-2 inline-block">Instant • Zero Fee</span>
                </div>
              </button>

              <button
                onClick={() => {
                  setPaymentMode('BANK');
                  setPayForm(prev => ({
                    ...prev,
                    accountNumber: 'INDUS987654321',
                    ifscCode: 'INDB0000001',
                    beneficiaryName: 'Beneficiary Account',
                    transactionType: 'DEBIT',
                    description: 'IMPS Domestic Fund Transfer'
                  }));
                }}
                className={`p-5 rounded-2xl border-2 transition-all text-left flex items-start space-x-3.5 cursor-pointer ${
                  paymentMode === 'BANK' 
                    ? 'border-[#85142a] bg-rose-50/80 shadow-xs ring-2 ring-rose-200' 
                    : 'border-slate-200 bg-slate-50 hover:bg-rose-50/40'
                }`}
              >
                <div className="w-11 h-11 rounded-xl bg-slate-800 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                  <Building2 className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <div>
                  <span className="font-bold text-[15px] text-slate-800 block">
                    IMPS Transfer
                  </span>
                  <p className="text-[13px] text-slate-500 mt-0.5 leading-tight">
                    Domestic transfer to any bank IFSC
                  </p>
                  <span className="text-[12px] font-bold text-slate-500 mt-2 inline-block">24x7 Real-time</span>
                </div>
              </button>

              <button
                onClick={() => {
                  setPaymentMode('WITHIN_INDUS');
                  setPayForm(prev => ({
                    ...prev,
                    accountNumber: 'INDUS987654321',
                    beneficiaryName: 'IndusInd Beneficiary',
                    transactionType: 'DEBIT',
                    description: 'Within IndusInd Bank Transfer'
                  }));
                }}
                className={`p-5 rounded-2xl border-2 transition-all text-left flex items-start space-x-3.5 cursor-pointer ${
                  paymentMode === 'WITHIN_INDUS' 
                    ? 'border-[#85142a] bg-rose-50/80 shadow-xs ring-2 ring-rose-200' 
                    : 'border-slate-200 bg-slate-50 hover:bg-rose-50/40'
                }`}
              >
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#85142a] to-[#500a18] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                  <Lock className="w-5 h-5 text-amber-300" strokeWidth={1.75} />
                </div>
                <div>
                  <span className="font-bold text-[15px] text-slate-800 block">
                    Within IndusInd
                  </span>
                  <p className="text-[13px] text-slate-500 mt-0.5 leading-tight">
                    Instant transfer to IndusInd account
                  </p>
                  <span className="text-[12px] font-bold text-emerald-600 mt-2 inline-block">0-Second Clearing</span>
                </div>
              </button>

              <button
                onClick={() => {
                  setPaymentMode('DEPOSIT');
                  setPayForm(prev => ({
                    ...prev,
                    accountNumber: customerProfile?.accountNumber || 'INDUS100200300',
                    beneficiaryName: user?.name || 'Self Account',
                    transactionType: 'CREDIT',
                    amount: '5000',
                    description: 'IndusInd Pioneer Passbook Self-Deposit'
                  }));
                }}
                className={`p-5 rounded-2xl border-2 transition-all text-left flex items-start space-x-3.5 cursor-pointer ${
                  paymentMode === 'DEPOSIT' 
                    ? 'border-emerald-500 bg-emerald-50 shadow-xs ring-2 ring-emerald-200' 
                    : 'border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50/80'
                }`}
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                  <PlusCircle className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <div>
                  <span className="font-bold text-[15px] text-slate-800 block">
                    Add / Self-Deposit
                  </span>
                  <p className="text-[13px] text-slate-500 mt-0.5 leading-tight">
                    Top up your available account balance
                  </p>
                  <span className="text-[12px] font-bold text-emerald-600 mt-2 inline-block">Immediate Credit</span>
                </div>
              </button>
            </div>
          </section>

          {/* LAYER 2: Direct Quick Transfer Action Card */}
          <section className="bg-white rounded-[20px] p-6 sm:p-8 border border-slate-200/80 shadow-banking-card space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-[18px] font-bold text-slate-900 tracking-tight">
                  Transfer Details ({paymentMode === 'UPI' ? 'UPI Route' : paymentMode === 'BANK' ? 'IMPS Route' : paymentMode === 'WITHIN_INDUS' ? 'Internal Route' : 'Self Deposit'})
                </h3>
                <p className="text-[13px] text-slate-500">
                  Cleared Balance Available: <strong className="text-slate-800">{formatINR(currentBalance)}</strong>
                </p>
              </div>

              {payError && (
                <div className="text-[13px] text-rose-700 font-bold bg-rose-50 border border-rose-200 px-3.5 py-1.5 rounded-xl">
                  {payError}
                </div>
              )}
            </div>

            <form onSubmit={handleProceedToReview} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {/* Beneficiary Field */}
                <div>
                  <label className="block text-[13px] font-bold text-slate-700 mb-1.5">
                    {paymentMode === 'UPI' ? 'Recipient UPI ID / VPA' : 'Beneficiary Account Number'}
                  </label>
                  <input
                    type="text"
                    value={payForm.accountNumber}
                    onChange={(e) => setPayForm({ ...payForm, accountNumber: e.target.value })}
                    required
                    placeholder={paymentMode === 'UPI' ? 'e.g. rahul@okaxis' : 'e.g. INDUS987654321'}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-[14px] text-slate-800 focus:ring-2 focus:ring-[#85142a] focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Recipient Name Field */}
                <div>
                  <label className="block text-[13px] font-bold text-slate-700 mb-1.5">
                    Beneficiary Legal Name
                  </label>
                  <input
                    type="text"
                    value={payForm.beneficiaryName}
                    onChange={(e) => setPayForm({ ...payForm, beneficiaryName: e.target.value })}
                    required
                    placeholder="e.g. Aarav Sharma"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-[14px] text-slate-800 focus:ring-2 focus:ring-[#85142a] focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Amount Field */}
                <div>
                  <label className="block text-[13px] font-bold text-slate-700 mb-1.5">
                    Amount (₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-[15px]">₹</span>
                    <input
                      type="number"
                      step="any"
                      min="1"
                      value={payForm.amount}
                      onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                      required
                      placeholder="e.g. 1500"
                      className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-[14px] font-bold text-slate-900 focus:ring-2 focus:ring-[#85142a] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Quick Amount Pills */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[12px] font-bold text-slate-400 uppercase tracking-wider mr-1">Quick Amount:</span>
                {[500, 1000, 2500, 5000, 10000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setPayForm({ ...payForm, amount: String(amt) })}
                    className="px-3 py-1 bg-slate-100 hover:bg-rose-50 hover:text-[#85142a] text-slate-700 text-[12px] font-bold rounded-lg transition-colors border border-slate-200 cursor-pointer"
                  >
                    +₹{amt.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>

              {/* Description & Submit Button */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 items-end pt-2">
                <div className="sm:col-span-2">
                  <label className="block text-[13px] font-bold text-slate-700 mb-1.5">
                    Remark / Purpose
                  </label>
                  <input
                    type="text"
                    value={payForm.description}
                    onChange={(e) => setPayForm({ ...payForm, description: e.target.value })}
                    placeholder="e.g. Weekly Groceries / Family Support"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-[14px] text-slate-800 focus:ring-2 focus:ring-[#85142a] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={submittingPayment || isAiChecking}
                    className="w-full py-2.5 px-6 bg-gradient-to-r from-[#85142a] to-[#500a18] hover:from-[#6d0d21] hover:to-[#3b0611] text-white font-bold text-[14px] rounded-xl shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-4 h-4 text-amber-200" />
                    <span>Proceed to Review</span>
                  </button>
                </div>
              </div>
            </form>
          </section>

          {/* LAYER 3: One-Tap Quick Pay Beneficiaries */}
          <section>
            <BeneficiaryRow
              onSelectBeneficiary={(b) => {
                setPayForm({
                  accountNumber: b.handle || b.account || 'INDUS100200300',
                  ifscCode: b.ifsc || 'INDB0000001',
                  beneficiaryName: b.name,
                  amount: '1500',
                  transactionType: 'DEBIT',
                  description: `Transfer to ${b.name}`
                });
                setPaymentMode(b.handle ? 'UPI' : 'BANK');
                window.scrollTo({ top: 380, behavior: 'smooth' });
              }}
              onAddNewPayee={() => {
                setPaymentMode('BANK');
                setShowPayModal(true);
              }}
            />
          </section>

          {/* LAYER 4: Recent Outbound Transfer Ledger */}
          <section className="bg-white rounded-[20px] border border-slate-200/80 shadow-banking-card overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-[18px] font-bold text-slate-900 tracking-tight">
                  Recent Outbound Transfers
                </h3>
                <p className="text-[13px] text-slate-500 mt-0.5">
                  Your recent outgoing payments and beneficiary routing history
                </p>
              </div>

              <button
                onClick={() => setActiveTab('passbook')}
                className="text-[13px] font-bold text-[#85142a] hover:underline cursor-pointer"
              >
                View Full Ledger →
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {recentOutboundTransfers.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-[14px]">
                  No outbound transfers recorded yet. Use the transfer card above to make your first payment.
                </div>
              ) : (
                recentOutboundTransfers.map((t) => (
                  <div key={t.id} className="p-4 sm:p-5 flex items-center justify-between hover:bg-slate-50/70 transition-colors">
                    <div className="flex items-center space-x-3.5">
                      <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center flex-shrink-0">
                        <ArrowUpRight className="w-5 h-5 text-rose-700" strokeWidth={2} />
                      </div>
                      <div>
                        <p className="font-bold text-[15px] text-slate-900">{t.receiverName || t.description || 'Beneficiary'}</p>
                        <div className="flex items-center space-x-2 text-[12px] text-slate-500 mt-0.5">
                          <span>{t.createdAt ? new Date(t.createdAt).toLocaleDateString('en-IN') : 'Recent'}</span>
                          <span>•</span>
                          <span className="font-mono">{t.accountNumber}</span>
                          <span>•</span>
                          <span className="font-semibold text-slate-600">{t.paymentApp || 'IndusInd UPI'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <p className="text-[16px] font-bold text-rose-700 tabular-nums">
                          -{formatINR(t.amount)}
                        </p>
                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          {t.status || 'SUCCESS'}
                        </span>
                      </div>

                      <div className="flex items-center space-x-1.5">
                        <button
                          onClick={() => {
                            setPayForm({
                              accountNumber: t.accountNumber || 'INDUS100200300',
                              ifscCode: 'INDB0000001',
                              beneficiaryName: t.receiverName || 'Beneficiary Account',
                              amount: String(t.amount || 1000),
                              transactionType: 'DEBIT',
                              description: `Repeat: ${t.description || 'Fund Transfer'}`
                            });
                            window.scrollTo({ top: 380, behavior: 'smooth' });
                          }}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-[#85142a] text-[12px] font-bold rounded-lg transition-colors border border-slate-200 cursor-pointer flex items-center space-x-1"
                          title="Repeat this transfer"
                        >
                          <Repeat className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Repeat</span>
                        </button>

                        <button
                          onClick={() => setSelectedTxn(t)}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[12px] font-semibold rounded-lg transition-colors border border-slate-200 cursor-pointer"
                        >
                          Receipt
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* LAYER 5: Transfer Security & Guidelines */}
          <section className="bg-gradient-to-r from-amber-50 to-rose-50 border border-amber-200/80 rounded-[20px] p-6 text-slate-800">
            <div className="flex items-start space-x-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-amber-800" strokeWidth={2} />
              </div>
              <div className="space-y-1">
                <h4 className="text-[15px] font-bold text-slate-900">
                  IndusInd 24x7 Real-Time Fraud &amp; Transfer Protection
                </h4>
                <p className="text-[13px] text-slate-600 leading-relaxed">
                  Every outgoing transaction is evaluated in real-time by the IndusInd AI Neural Network. High-risk transactions are quarantined for security review. IMPS transfers clear in real-time 24x7x365 with zero service fees.
                </p>
              </div>
            </div>
          </section>

        </div>
      )}

      {/* =========================================================================
          TAB 3: PASSBOOK STATEMENT (Full Ledger with Layered Analytics)
          ========================================================================= */}
      {activeTab === 'passbook' && (
        <div className="space-y-8">
          
          {/* LAYER 1: Financial Metrics Bar */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-[20px] border border-slate-200/80 shadow-banking-card">
              <p className="text-[12px] font-bold uppercase tracking-wider text-slate-500">Current Cleared Balance</p>
              <p className="text-[26px] font-bold text-[#500a18] tabular-nums mt-1">{formatINR(currentBalance)}</p>
              <p className="text-[12px] text-emerald-700 font-semibold mt-1">● Cleared &amp; Ready for UPI/IMPS</p>
            </div>

            <div className="bg-white p-5 rounded-[20px] border border-slate-200/80 shadow-banking-card">
              <p className="text-[12px] font-bold uppercase tracking-wider text-slate-500">Total Money Received (+₹)</p>
              <p className="text-[26px] font-bold text-emerald-600 tabular-nums mt-1">+{formatINR(totalCreditInflow)}</p>
              <p className="text-[12px] text-slate-500 font-medium mt-1">{creditTxns.length} credit transactions</p>
            </div>

            <div className="bg-white p-5 rounded-[20px] border border-slate-200/80 shadow-banking-card">
              <p className="text-[12px] font-bold uppercase tracking-wider text-slate-500">Total Money Outflow (-₹)</p>
              <p className="text-[26px] font-bold text-rose-700 tabular-nums mt-1">-{formatINR(totalDebitSpend)}</p>
              <p className="text-[12px] text-slate-500 font-medium mt-1">{debitTxns.length} debit transactions</p>
            </div>

            <div className="bg-white p-5 rounded-[20px] border border-slate-200/80 shadow-banking-card flex flex-col justify-between">
              <div>
                <p className="text-[12px] font-bold uppercase tracking-wider text-slate-500">Ledger Statement</p>
                <p className="text-[26px] font-bold text-slate-900 tabular-nums mt-1">{transactions.length} Records</p>
              </div>
              <button
                onClick={exportCsv}
                className="mt-2 w-full py-2 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-[#85142a] rounded-xl text-[12px] font-bold transition-all border border-slate-200 cursor-pointer flex items-center justify-center space-x-1.5"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <span>Export Official CSV</span>
              </button>
            </div>
          </section>

          {/* LAYER 2 & 3: Search, Filters & Full Transaction Ledger Table */}
          <section className="bg-white rounded-[20px] border border-slate-200/80 shadow-banking-card overflow-hidden">
            
            {/* Header & Filter Bar */}
            <div className="p-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-slate-50/50">
              <div>
                <h2 className="text-[20px] font-bold text-slate-900 tracking-tight">Account Statement &amp; Passbook</h2>
                <p className="text-[14px] text-slate-500 mt-0.5">Verified transaction ledger with running cleared balance</p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Search */}
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" strokeWidth={1.75} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search ref, payee, remark..."
                    className="w-full pl-10 pr-3.5 py-2 text-[13px] bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#85142a] focus:outline-none"
                  />
                </div>

                {/* Filter */}
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="px-3.5 py-2 text-[13px] font-semibold bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#85142a] focus:outline-none cursor-pointer text-slate-700"
                >
                  <option value="ALL">All Entries</option>
                  <option value="DEBIT">Outflow / Debits (-₹)</option>
                  <option value="CREDIT">Inflow / Credits (+₹)</option>
                </select>

                <button
                  onClick={exportCsv}
                  className="flex items-center space-x-1.5 px-3.5 py-2 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-[#85142a] rounded-xl text-[13px] font-bold transition-all border border-slate-200 cursor-pointer"
                  title="Download Statement"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
                  <span>CSV</span>
                </button>

                <button
                  onClick={fetchTransactions}
                  className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
                  title="Refresh Transactions"
                >
                  <RefreshCw className={`w-4 h-4 ${loadingTxns ? 'animate-spin' : ''}`} strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {/* Table Container */}
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[12px] font-bold text-slate-600 uppercase tracking-wider">
                    <th className="py-4 px-6">Date &amp; Reference</th>
                    <th className="py-4 px-6">Beneficiary / Merchant</th>
                    <th className="py-4 px-6">Purpose / Remark</th>
                    <th className="py-4 px-6 text-right">Amount (₹)</th>
                    <th className="py-4 px-6 text-right">Passbook Balance (₹)</th>
                    <th className="py-4 px-6 text-center">Safety Status</th>
                    <th className="py-4 px-6 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[14px]">
                  {loadingTxns ? (
                    <tr>
                      <td colSpan="7" className="py-12 text-center text-slate-400">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#85142a] mb-2" strokeWidth={1.75} />
                        <span>Loading IndusInd Passbook records...</span>
                      </td>
                    </tr>
                  ) : filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-12 text-center text-slate-400 space-y-2">
                        <p className="font-semibold text-slate-700">No transactions found matching your criteria.</p>
                        <button
                          onClick={() => {
                            setSearchQuery('');
                            setFilterType('ALL');
                          }}
                          className="text-[13px] text-[#85142a] font-bold underline cursor-pointer"
                        >
                          Clear search filters
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((t) => {
                      const isCredit = t.transactionType === 'CREDIT';
                      const rowBal = runningBalancesMap[t.id] ?? currentBalance;
                      const isFraudAlert = t.isFraud === 1 || (t.riskScore && t.riskScore >= 70);
                      const payeeName = toTitleCase(t.receiverName || t.description || t.accountNumber || 'Beneficiary');

                      return (
                        <tr key={t.id} className="hover:bg-rose-50/20 transition-colors">
                          
                          <td className="py-4 px-6">
                            <div className="font-bold text-slate-900">{formatDate(t.createdAt)}</div>
                            <div className="flex items-center space-x-1.5 mt-0.5">
                              <span className="tabular-nums font-mono text-[12px] text-slate-400">{t.transactionReference}</span>
                              <button
                                onClick={() => handleCopyRef(t.transactionReference)}
                                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                                title="Copy Ref"
                              >
                                {copiedRef === t.transactionReference ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" strokeWidth={1.75} />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
                                )}
                              </button>
                            </div>
                          </td>

                          <td className="py-4 px-6">
                            <div className="space-y-1">
                              <p className="font-bold text-slate-800 truncate max-w-[170px]" title={payeeName}>
                                {payeeName}
                              </p>
                              <div className="flex items-center space-x-1.5">
                                <span className="px-2 py-0.5 rounded-md bg-rose-50 text-[#85142a] font-bold text-[11px] border border-rose-200">
                                  {t.paymentApp || (t.accountNumber?.includes('@') ? 'IndusPay UPI' : 'IMPS 24x7')}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="py-4 px-6 max-w-[180px] truncate" title={t.description}>
                            <span className="text-slate-600 font-medium">{t.description || 'N/A'}</span>
                          </td>

                          <td className="py-4 px-6 text-right whitespace-nowrap">
                            <span className={`tabular-nums font-bold text-[15px] ${
                              isCredit ? 'text-[#059669]' : 'text-[#dc2626]'
                            }`}>
                              {isCredit ? `+${formatINR(t.amount)}` : `-${formatINR(t.amount)}`}
                            </span>
                          </td>

                          <td className="py-4 px-6 text-right tabular-nums font-bold text-slate-900 whitespace-nowrap">
                            {formatINR(rowBal)}
                          </td>

                          <td className="py-4 px-6 text-center">
                            {isFraudAlert ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-extrabold bg-red-100 text-red-800 border border-red-300">
                                Risk Alert
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                                Completed
                              </span>
                            )}
                          </td>

                          <td className="py-4 px-6 text-center">
                            <div className="flex items-center justify-center space-x-1.5">
                              <button
                                onClick={() => setSelectedLlmTxnId(t.id)}
                                className="px-2.5 py-1 bg-gradient-to-r from-[#85142a] to-[#591024] hover:from-[#670f21] hover:to-[#3a0610] text-white rounded-lg text-[12px] font-bold transition-all shadow-xs flex items-center space-x-1 cursor-pointer"
                                title="Ask AI to explain this transaction"
                              >
                                <Sparkles className="w-3.5 h-3.5 text-[#cfa052]" strokeWidth={1.75} />
                                <span>Explain</span>
                              </button>
                              <button
                                onClick={() => setSelectedTxn(t)}
                                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[12px] font-semibold transition-colors border border-slate-200 cursor-pointer"
                              >
                                Receipt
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
          </section>

          {/* LAYER 4: Spending Breakdown & Monthly Categorization */}
          <section className="bg-white rounded-[20px] p-6 border border-slate-200/80 shadow-banking-card space-y-4">
            <h3 className="text-[17px] font-bold text-slate-900 tracking-tight">
              Spending Insights &amp; Category Distribution
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[12px] text-slate-500 font-bold uppercase">Peer-to-Peer Transfers</span>
                <p className="text-[20px] font-bold text-slate-900 mt-1">{formatINR(totalDebitSpend * 0.45)}</p>
                <p className="text-[12px] text-slate-500 mt-0.5">45% of total outflow</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[12px] text-slate-500 font-bold uppercase">Merchant &amp; Shopping</span>
                <p className="text-[20px] font-bold text-slate-900 mt-1">{formatINR(totalDebitSpend * 0.35)}</p>
                <p className="text-[12px] text-slate-500 mt-0.5">35% of total outflow</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[12px] text-slate-500 font-bold uppercase">Utilities &amp; Recharges</span>
                <p className="text-[20px] font-bold text-slate-900 mt-1">{formatINR(totalDebitSpend * 0.20)}</p>
                <p className="text-[12px] text-slate-500 mt-0.5">20% of total outflow</p>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200">
                <span className="text-[12px] text-emerald-800 font-bold uppercase">Average Transaction Size</span>
                <p className="text-[20px] font-bold text-emerald-800 mt-1">
                  {transactions.length > 0 ? formatINR((totalDebitSpend + totalCreditInflow) / transactions.length) : '₹0'}
                </p>
                <p className="text-[12px] text-emerald-700 mt-0.5">Across all transactions</p>
              </div>
            </div>
          </section>

        </div>
      )}

      {/* =========================================================================
          TAB 4: CARDS & LIMITS CONTROL (Dedicated Card Center - Zero Blank Space)
          ========================================================================= */}
      {activeTab === 'cards' && (
        <div className="space-y-8">
          
          {/* LAYER 1: Digital Card & Cardholder Security Controls (Balanced Dual-Deck - Zero Blank Space) */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 min-w-0">
              <CardWidget
                customerName={customerProfile?.name || user?.name || user?.username}
                accountNumber={userAccNumber}
                cardLast4={cardSettings?.cardLast4 || userCardLast4}
                cardNumber={cardSettings?.cardNumber}
                cardExpiry={cardSettings?.cardExpiry || userCardExpiry}
                cardVariant={cardSettings?.cardVariant || userCardVariant}
                creditLimit={cardSettings?.creditLimit ? Number(cardSettings.creditLimit) : 200000}
                usedLimit={cardSettings?.usedLimit ? Number(cardSettings.usedLimit) : 42500}
                cardFrozen={Boolean(cardSettings?.isFrozen)}
                onlineActive={Boolean(cardSettings?.onlineEnabled)}
                intlActive={Boolean(cardSettings?.internationalEnabled)}
                onUpdateSetting={handleUpdateCardSetting}
                onRequestUnfreezeOtp={handleRequestUnfreezeOtp}
              />
            </div>

            <div className="lg:col-span-6 flex flex-col gap-5 min-w-0">
              <DailyLimitBar
                dailyUsed={todayDebit}
                dailyLimit={dailyLimit}
              />

              {/* Card Channels & Features Overview Deck */}
              <div className="bg-white rounded-[20px] border border-slate-200/80 shadow-banking-card p-5 sm:p-6 space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-[15px] sm:text-[16px] font-semibold text-slate-900 tracking-tight">
                      Card Channels &amp; Authorization Status
                    </h3>
                    <p className="text-[12px] text-slate-500 mt-0.5">
                      Real-time status of payment rails tied to your Pioneer RuPay Platinum card
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-0.5">
                  <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 flex items-center justify-between">
                    <div>
                      <p className="text-[13px] font-bold text-slate-800">Online Transactions</p>
                      <p className="text-[11px] text-slate-500">E-Commerce &amp; OTT</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${cardSettings?.onlineEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                      {cardSettings?.onlineEnabled ? 'ENABLED' : 'DISABLED'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 flex items-center justify-between">
                    <div>
                      <p className="text-[13px] font-bold text-slate-800">International Usage</p>
                      <p className="text-[11px] text-slate-500">Cross-Border Spends</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${cardSettings?.internationalEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                      {cardSettings?.internationalEnabled ? 'ENABLED' : 'DISABLED'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 flex items-center justify-between">
                    <div>
                      <p className="text-[13px] font-bold text-slate-800">Contactless (NFC)</p>
                      <p className="text-[11px] text-slate-500">Tap to Pay up to ₹5,000</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      ACTIVE
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 flex items-center justify-between">
                    <div>
                      <p className="text-[13px] font-bold text-slate-800">ATM Cash Withdrawals</p>
                      <p className="text-[11px] text-slate-500">All India ATMs 24x7</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${cardSettings?.isFrozen ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      {cardSettings?.isFrozen ? 'PAUSED' : 'ACTIVE'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Emergency Card Services & PIN Management */}
              <div className="bg-white rounded-[20px] p-5 sm:p-6 border border-slate-200/80 shadow-banking-card space-y-3">
                <h3 className="text-[15px] sm:text-[16px] font-semibold text-slate-900 tracking-tight">
                  Emergency Card Services &amp; PIN Management
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setFeedbackToast({
                        type: 'info',
                        message: 'Card PIN change OTP dispatched to your registered mobile number.'
                      });
                    }}
                    className="p-3 rounded-xl bg-slate-50/70 hover:bg-slate-100 border border-slate-200/80 text-left transition-all cursor-pointer group"
                  >
                    <Lock className="w-4 h-4 text-[#85142a] mb-1.5" />
                    <p className="font-bold text-[13px] text-slate-800 group-hover:text-[#85142a]">Set / Reset PIN</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">Instant paperless</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFeedbackToast({
                        type: 'warning',
                        message: 'To report lost or stolen card, please call 1860 267 7777 or use the Freeze toggle above.'
                      });
                    }}
                    className="p-3 rounded-xl bg-rose-50/50 hover:bg-rose-50 border border-rose-200/80 text-left transition-all cursor-pointer group"
                  >
                    <ShieldAlert className="w-4 h-4 text-rose-700 mb-1.5" />
                    <p className="font-bold text-[13px] text-rose-900 group-hover:text-rose-700">Lost / Stolen</p>
                    <p className="text-[11px] text-rose-600 mt-0.5">Report immediately</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFeedbackToast({
                        type: 'info',
                        message: '24x7 Pioneer Concierge: 1860 267 7777'
                      });
                    }}
                    className="p-3 rounded-xl bg-slate-50/70 hover:bg-slate-100 border border-slate-200/80 text-left transition-all cursor-pointer group"
                  >
                    <HelpCircle className="w-4 h-4 text-slate-700 mb-1.5" />
                    <p className="font-bold text-[13px] text-slate-800">24x7 Pioneer Desk</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">Priority banking line</p>
                  </button>
                </div>
              </div>

              <SecurityTipsCard
                onHelp={() => {
                  setFeedbackToast({
                    type: 'info',
                    message: '24x7 Pioneer Concierge & Fraud Hotline: 1860 267 7777.'
                  });
                }}
              />
            </div>
          </section>

          {/* LAYER 2: Recent Card Transactions Stream (Full-Width) */}
          <section className="bg-white rounded-[20px] border border-slate-200/80 shadow-banking-card overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-[18px] font-bold text-slate-900 tracking-tight">
                  Recent Card &amp; Digital Payments
                </h3>
                <p className="text-[13px] text-slate-500 mt-0.5">
                  Transactions charged against this card number and linked accounts
                </p>
              </div>

              <button
                onClick={() => setActiveTab('passbook')}
                className="text-[13px] font-bold text-[#85142a] hover:underline cursor-pointer"
              >
                View in Passbook →
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {cardTransactions.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-[14px]">
                  No card transactions found in recent activity.
                </div>
              ) : (
                cardTransactions.map((t) => (
                  <div key={t.id} className="p-4 sm:p-5 flex items-center justify-between hover:bg-slate-50/70 transition-colors">
                    <div className="flex items-center space-x-3.5">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center flex-shrink-0">
                        <CreditCard className="w-5 h-5 text-[#85142a]" strokeWidth={1.75} />
                      </div>
                      <div>
                        <p className="font-bold text-[15px] text-slate-900">{t.receiverName || t.description || 'Merchant'}</p>
                        <div className="flex items-center space-x-2 text-[12px] text-slate-500 mt-0.5">
                          <span>{t.createdAt ? new Date(t.createdAt).toLocaleDateString('en-IN') : 'Recent'}</span>
                          <span>•</span>
                          <span className="font-mono">{t.accountNumber}</span>
                          <span>•</span>
                          <span className="font-semibold text-slate-600">{t.paymentApp || 'Card'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <p className="text-[16px] font-bold text-rose-700 tabular-nums">
                          -{formatINR(t.amount)}
                        </p>
                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          {t.status || 'SUCCESS'}
                        </span>
                      </div>

                      <button
                        onClick={() => setSelectedTxn(t)}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[12px] font-semibold rounded-lg transition-colors border border-slate-200 cursor-pointer"
                      >
                        Receipt
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

        </div>
      )}

      {/* Profile Drawer */}
      <ProfileDrawer
        isOpen={effectiveDrawerOpen}
        onClose={() => setEffectiveDrawerOpen(false)}
        user={user}
        customerProfile={customerProfile}
      />

      {/* Mobile Bottom Navigation */}
      <BottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenProfileDrawer={() => setEffectiveDrawerOpen(true)}
      />

      {/* STEP 1: PAYMENT INPUT FORM MODAL */}
      {showPayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 my-8 animate-in zoom-in-95">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#591024] via-[#85142a] to-[#670f21] text-white p-6 relative border-b border-[#cfa052]/30">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <div className="bg-white p-1 rounded-lg shadow-sm">
                    <IndusIndLogo size="sm" showTagline={false} />
                  </div>
                  <div>
                    <h3 className="font-bold text-[16px] tracking-tight text-white">Funds Transfer</h3>
                    <p className="text-[12px] text-rose-200 font-medium">IndusNet Settlement Gateway</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[12px] text-rose-200 uppercase tracking-wider block font-medium">Balance</span>
                  <span className="tabular-nums font-bold text-[15px] text-[#e5c158]">
                    {formatINR(currentBalance)}
                  </span>
                </div>
              </div>

              {/* Mode Switcher Tabs */}
              <div className="grid grid-cols-4 p-1 bg-black/25 rounded-2xl backdrop-blur-xs text-[12px] font-bold">
                <button
                  type="button"
                  onClick={() => setPaymentMode('UPI')}
                  className={`py-2 rounded-xl transition-all flex items-center justify-center space-x-1 cursor-pointer ${
                    paymentMode === 'UPI'
                      ? 'bg-white text-[#85142a] shadow-md font-bold'
                      : 'text-rose-100 hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>UPI VPA</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMode('BANK')}
                  className={`py-2 rounded-xl transition-all flex items-center justify-center space-x-1 cursor-pointer ${
                    paymentMode === 'BANK'
                      ? 'bg-white text-[#85142a] shadow-md font-bold'
                      : 'text-rose-100 hover:text-white'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>IMPS</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMode('WITHIN_INDUS')}
                  className={`py-2 rounded-xl transition-all flex items-center justify-center space-x-1 cursor-pointer ${
                    paymentMode === 'WITHIN_INDUS'
                      ? 'bg-white text-[#85142a] shadow-md font-bold'
                      : 'text-rose-100 hover:text-white'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Internal</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMode('DEPOSIT')}
                  className={`py-2 rounded-xl transition-all flex items-center justify-center space-x-1 cursor-pointer ${
                    paymentMode === 'DEPOSIT'
                      ? 'bg-white text-emerald-700 shadow-md font-bold'
                      : 'text-rose-100 hover:text-white'
                  }`}
                >
                  <PlusCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Deposit</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleProceedToReview} className="p-6 space-y-4 text-[14px]">
              
              {payError && (
                <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-red-700 flex items-start space-x-2 text-[13px]">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-600" strokeWidth={1.75} />
                  <span className="leading-relaxed font-medium">{payError}</span>
                </div>
              )}

              {/* Remitter Strip */}
              <div className="p-3 bg-rose-50/50 rounded-2xl border border-rose-100 flex items-center justify-between text-[13px]">
                <div>
                  <span className="text-[12px] uppercase font-bold text-slate-500 tracking-wider block">From Account:</span>
                  <span className="tabular-nums font-bold text-[#500a18]">INDUS100200300 (Pioneer Savings)</span>
                </div>
                <span className="text-[12px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                  Zero Fee
                </span>
              </div>

              {/* UPI Mode */}
              {paymentMode === 'UPI' && (
                <div className="space-y-3">
                  <label className="block font-bold text-slate-700 text-[14px]">
                    Select UPI Application &amp; Handle:
                  </label>
                  
                  <div className="grid grid-cols-3 gap-2">
                    {UPI_PROVIDERS.map((provider) => {
                      const isSelected = selectedUpiProvider.id === provider.id;
                      return (
                        <button
                          key={provider.id}
                          type="button"
                          onClick={() => handleSelectUpiProvider(provider)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                            isSelected 
                              ? 'border-[#85142a] ring-2 ring-[#85142a]/20 bg-rose-50/50' 
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full mb-1">
                            <span className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${provider.badgeColor}`}>
                              {provider.iconText}
                            </span>
                            {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-[#85142a]" strokeWidth={1.75} />}
                          </div>
                          <div>
                            <div className="font-bold text-slate-800 text-[12px] leading-tight">{provider.name}</div>
                            <div className="text-[11px] text-slate-400 font-mono mt-0.5">{provider.defaultHandle}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2">
                    <label className="block font-bold text-slate-700 mb-1 text-[14px]">
                      Recipient UPI ID / Mobile Number:
                    </label>
                    <div className="flex rounded-xl shadow-xs border border-slate-300 overflow-hidden focus-within:ring-2 focus-within:ring-[#85142a]">
                      <div className="bg-slate-100 px-3 py-2.5 text-slate-500 font-semibold flex items-center border-r border-slate-200">
                        @
                      </div>
                      <input
                        type="text"
                        required
                        value={upiIdUsername}
                        onChange={(e) => setUpiIdUsername(e.target.value)}
                        placeholder="e.g. mobile or handle"
                        className="w-full px-3 py-2.5 text-[14px] font-mono focus:outline-none bg-slate-50"
                      />
                      <select
                        value={selectedHandle}
                        onChange={(e) => setSelectedHandle(e.target.value)}
                        className="bg-slate-100 px-3 py-2.5 font-mono text-[13px] text-[#85142a] font-bold border-l border-slate-200 focus:outline-none cursor-pointer"
                      >
                        {selectedUpiProvider.handles.map(h => (
                          <option key={h} value={h}>{h}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* IMPS Mode */}
              {paymentMode === 'BANK' && (
                <div className="space-y-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1 text-[14px]">Beneficiary Account Number</label>
                    <input
                      type="text"
                      required
                      value={payForm.accountNumber}
                      onChange={(e) => setPayForm({ ...payForm, accountNumber: e.target.value })}
                      placeholder="e.g. INDUS987654321"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-[14px] font-mono focus:ring-2 focus:ring-[#85142a] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1 text-[14px]">IFSC Code</label>
                      <input
                        type="text"
                        required
                        value={payForm.ifscCode}
                        onChange={(e) => setPayForm({ ...payForm, ifscCode: e.target.value })}
                        placeholder="INDB0000001"
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-[13px] font-mono uppercase focus:ring-2 focus:ring-[#85142a] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1 text-[14px]">Beneficiary Name</label>
                      <input
                        type="text"
                        required
                        value={payForm.beneficiaryName}
                        onChange={(e) => setPayForm({ ...payForm, beneficiaryName: e.target.value })}
                        placeholder="Recipient Name"
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-[14px] focus:ring-2 focus:ring-[#85142a] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Within IndusInd */}
              {paymentMode === 'WITHIN_INDUS' && (
                <div className="space-y-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1 text-[14px]">IndusInd Account Number</label>
                    <input
                      type="text"
                      required
                      value={payForm.accountNumber}
                      onChange={(e) => setPayForm({ ...payForm, accountNumber: e.target.value })}
                      placeholder="e.g. INDUS100200002"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-[14px] font-mono focus:ring-2 focus:ring-[#85142a] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1 text-[14px]">Beneficiary Name</label>
                    <input
                      type="text"
                      required
                      value={payForm.beneficiaryName}
                      onChange={(e) => setPayForm({ ...payForm, beneficiaryName: e.target.value })}
                      placeholder="Customer Name"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-[14px] focus:ring-2 focus:ring-[#85142a] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Deposit Mode */}
              {paymentMode === 'DEPOSIT' && (
                <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-emerald-900 text-[13px]">
                  <p className="font-bold">Self-Deposit Top Up</p>
                  <p className="text-emerald-700 mt-0.5">
                    Credits funds directly into your primary IndusInd savings account INDUS100200300.
                  </p>
                </div>
              )}

              {/* Amount Input */}
              <div className="space-y-1">
                <label className="block font-bold text-slate-700 text-[14px]">Amount (₹)</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 font-bold text-base text-slate-400">₹</span>
                  <input
                    type="number"
                    required
                    min="1"
                    step="any"
                    value={payForm.amount}
                    onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                    className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-[16px] font-bold tabular-nums focus:ring-2 focus:ring-[#85142a] focus:outline-none"
                  />
                </div>
              </div>

              {/* Remark */}
              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[14px]">Purpose / Remark</label>
                <input
                  type="text"
                  value={payForm.description}
                  onChange={(e) => setPayForm({ ...payForm, description: e.target.value })}
                  placeholder="e.g. Rent, Dining, Groceries"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-[14px] focus:ring-2 focus:ring-[#85142a] focus:outline-none"
                />
              </div>

              {/* Frozen Warning inside Pay Modal */}
              {cardSettings?.isFrozen && payForm.transactionType !== 'CREDIT' && (
                <div className="flex items-center space-x-2 text-[12px] text-rose-800 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
                  <Lock className="w-4 h-4 text-rose-600 shrink-0" />
                  <span className="font-medium">Your card is frozen. Unfreeze to continue.</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowPayModal(false)}
                  className="w-1/2 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all cursor-pointer text-[14px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={cardSettings?.isFrozen && payForm.transactionType !== 'CREDIT'}
                  title={cardSettings?.isFrozen && payForm.transactionType !== 'CREDIT' ? 'Your card is frozen. Unfreeze to continue.' : undefined}
                  className="w-1/2 py-2.5 bg-[#85142a] hover:bg-[#670f21] text-white font-bold rounded-xl transition-all shadow-md flex items-center justify-center space-x-2 cursor-pointer text-[14px] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span>Review &amp; Confirm →</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* STEP 2: PRE-TRANSFER REVIEW & CONFIRMATION MODAL */}
      <TransferConfirmModal
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false);
          setShowPayModal(true);
        }}
        onConfirm={handleConfirmTransfer}
        isSubmitting={submittingPayment || isAiChecking}
        isCardFrozen={Boolean(cardSettings?.isFrozen)}
        transferData={{
          beneficiaryName: paymentMode === 'UPI' ? `${selectedUpiProvider.shortName} Payee` : payForm.beneficiaryName,
          accountNumber: paymentMode === 'UPI' ? `${upiIdUsername}${selectedHandle}` : payForm.accountNumber,
          amount: enteredAmount,
          paymentMode,
          description: payForm.description,
          fromAccount: 'INDUS100200300'
        }}
      />

      {/* BLOCKED TRANSACTION MODAL (FRIENDLY EXPLANATION & IMMEDIATE RESOLUTION) */}
      {blockedTxnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in" role="dialog" aria-modal="true">
          <div className="bg-white rounded-[24px] max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-xs ${
                blockedTxnModal.reason === 'CARD_FROZEN'
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-amber-100 text-amber-800'
              }`}>
                <Lock className="w-6 h-6" strokeWidth={2} />
              </div>
              <button
                type="button"
                onClick={() => setBlockedTxnModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                aria-label="Close message"
              >
                ✕
              </button>
            </div>

            <div>
              <h3 className="text-[18px] font-bold text-slate-900 tracking-tight">
                {blockedTxnModal.reason === 'CARD_FROZEN'
                  ? 'Transaction Paused - Card Frozen'
                  : blockedTxnModal.reason === 'ONLINE_DISABLED'
                  ? 'Online Transaction Disabled'
                  : 'International Usage Disabled'}
              </h3>
              <p className="text-[14px] text-slate-600 mt-2 leading-relaxed">
                {blockedTxnModal.message || 'Your card security settings prevented this transaction.'}
              </p>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 text-[13px] text-slate-600 space-y-1">
              <div className="flex items-center space-x-1.5 text-slate-800 font-semibold text-[12px]">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Zero Account Impact</span>
              </div>
              <p className="text-[12px] text-slate-500">
                No funds were deducted. You can manage or unfreeze this card immediately in Card Controls.
              </p>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setBlockedTxnModal(null)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer text-[14px]"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={() => {
                  setBlockedTxnModal(null);
                  setActiveTab('cards');
                  window.scrollTo({ top: 300, behavior: 'smooth' });
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#85142a] hover:bg-[#670f21] text-white font-bold cursor-pointer text-[14px] shadow-sm text-center"
              >
                Card Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MEDIUM RISK VERIFICATION MODAL */}
      <MediumRiskModal
        isOpen={mediumRiskModal.open}
        onClose={() => setMediumRiskModal({ open: false, preCheck: null, payload: null })}
        payload={mediumRiskModal.payload || {}}
        preCheck={mediumRiskModal.preCheck || {}}
        notifStatus={notifStatus}
        deliveryStatus={deliveryStatus}
        onConfirmWithOtp={handleMediumRiskConfirmWithOtp}
        onDeny={handleMediumRiskDeny}
      />

      {/* HIGH RISK SECURITY REVIEW MODAL */}
      <HighRiskModal
        isOpen={highRiskModal.open}
        onClose={() => setHighRiskModal({ open: false, preCheck: null, payload: null })}
        payload={highRiskModal.payload || {}}
        preCheck={highRiskModal.preCheck || {}}
        notifStatus={notifStatus}
        deliveryStatus={deliveryStatus}
        onConfirmInitiation={handleHighRiskConfirmInitiation}
        onDeny={handleHighRiskDeny}
      />

      {/* ACCOUNT QR MODAL */}
      {showAccountQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-center">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-[16px] text-[#500a18]">Account QR Code</h3>
              <button onClick={() => setShowAccountQr(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 inline-block">
              <QrCode className="w-40 h-40 text-[#500a18] mx-auto" strokeWidth={1.75} />
            </div>

            <div>
              <p className="font-bold text-[15px] text-slate-800">{customerProfile?.name || user?.name || 'Aarav Sharma'}</p>
              <p className="font-mono text-[14px] text-[#85142a] font-bold mt-0.5">{upiIdUsername}@indus</p>
              <p className="text-[12px] text-slate-500 mt-1">Scan to receive instant UPI funds into INDUS100200300</p>
            </div>

            <button
              onClick={() => setShowAccountQr(false)}
              className="w-full py-2.5 bg-[#85142a] text-white font-bold rounded-xl text-[14px] cursor-pointer shadow-xs"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* RECEIPT MODAL */}
      {selectedTxn && (
        <ReceiptModal
          transaction={selectedTxn}
          onClose={() => setSelectedTxn(null)}
        />
      )}

      {/* GUARDIAN AI LLM EXPLAINER MODAL */}
      {selectedLlmTxnId && (
        <LlmModal
          transactionId={selectedLlmTxnId}
          onClose={() => setSelectedLlmTxnId(null)}
        />
      )}

      {/* FEEDBACK FLOATING TOAST */}
      {feedbackToast && (
        <div 
          className="fixed bottom-6 left-6 z-50 max-w-sm bg-slate-900 text-white p-3.5 rounded-2xl shadow-xl border border-slate-700 flex items-center space-x-2.5 animate-in slide-in-from-bottom-4 text-[13px]"
          role="status"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping flex-shrink-0" />
          <p className="font-medium text-slate-100">{feedbackToast.message}</p>
        </div>
      )}

    </div>
  );
}
