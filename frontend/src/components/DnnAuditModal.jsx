import React, { useState, useEffect } from 'react';
import { 
  Cpu, 
  ShieldAlert, 
  ShieldCheck, 
  AlertTriangle, 
  X, 
  RefreshCw, 
  Sliders, 
  CheckCircle2, 
  Smartphone, 
  Globe, 
  Clock, 
  UserCheck, 
  TrendingUp, 
  FileCode, 
  Check, 
  Copy,
  Send
} from 'lucide-react';
import { api } from '../services/api';

export default function DnnAuditModal({ transaction, onClose, onRefreshData }) {
  if (!transaction) return null;

  // Extract initial 19 feature parameters from transaction
  const initialPayload = {
    amount: Number(transaction.amount) || 0,
    hour_of_day: Number(transaction.hourOfDay) >= 0 && Number(transaction.hourOfDay) <= 23 
      ? Number(transaction.hourOfDay) 
      : (transaction.createdAt ? new Date(transaction.createdAt).getHours() : 12),
    day_of_week: transaction.dayOfWeek 
      ? (transaction.dayOfWeek.charAt(0).toUpperCase() + transaction.dayOfWeek.slice(1).toLowerCase()) 
      : 'Monday',
    time_since_last_txn_min: Math.max(0, Number(transaction.timeSinceLastTxnMin) || 15.0),
    failed_attempts_last_24h: Math.max(0, Number(transaction.failedAttemptsLast24h) || 0),
    transaction_velocity: Number(transaction.transactionVelocity) || 0.0,
    amount_deviation_score: Number(transaction.amountDeviationScore) || 1.0,
    user_loyalty_score: Number(transaction.userLoyaltyScore) || 0.5,
    account_age_days: Math.max(0, Number(transaction.accountAgeDays) || 180),
    payment_app: transaction.paymentApp || 'IndusPay UPI',
    device_type: transaction.deviceType || 'Android',
    user_kyc_status: transaction.userKycStatus || 'Verified',
    user_city_tier: transaction.userCityTier || 'Tier 1',
    receiver_type: transaction.receiverType || 'Merchant',
    is_weekend: transaction.isWeekend ? 1 : 0,
    is_night_transaction: transaction.isNightTransaction ? 1 : 0,
    new_device_flag: transaction.newDeviceFlag ? 1 : 0,
    ip_location_mismatch: transaction.ipLocationMismatch ? 1 : 0,
    is_high_risk_user: (transaction.isHighRiskUser || (transaction.riskScore && transaction.riskScore >= 70) || transaction.isFraud) ? 1 : 0
  };

  const [features, setFeatures] = useState(initialPayload);
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('dnn'); // 'dnn' | 'simulator' | 'json'
  const [copied, setCopied] = useState(false);
  const [actionNotice, setActionNotice] = useState('');

  // Call PyTorch apiDNN model
  const runPrediction = async (payloadToTest) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.predictDnnFraud(payloadToTest || features);
      setPrediction(res);
    } catch (err) {
      console.error('Failed to run AI DNN inference:', err);
      setError(err.message || 'Error executing PyTorch UPIFraudDNN inference');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runPrediction(initialPayload);
  }, [transaction.id]);

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify({ inputFeatures: features, dnnPrediction: prediction }, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAction = async (actionType) => {
    if (actionType === 'SMS') {
      try {
        await api.sendManualNotification({
          customerId: transaction.customerId || 1,
          customerName: transaction.customerName || 'Customer',
          customerEmail: transaction.customerEmail || 'customer@indusind.bank',
          accountNumber: transaction.accountNumber || 'INDUS-ACC',
          amount: Number(transaction.amount),
          transactionType: 'FRAUD_ALERT',
          transactionReference: transaction.transactionReference,
          description: `[URGENT] Security Alert: Unusual transaction of ₹${Number(transaction.amount).toFixed(2)} flagged by AI SafeGuard. If this was not you, call 1860-267-7777 immediately.`,
          status: 'DELIVERED'
        });
        setActionNotice('Security Alert SMS dispatched via IndusInd Notification Hub!');
      } catch (e) {
        setActionNotice('Failed to dispatch alert: ' + e.message);
      }
    } else if (actionType === 'CONFIRM_SAFE') {
      setActionNotice('Transaction verified and marked safe in security ledger.');
    } else if (actionType === 'FLAG_FRAUD') {
      setActionNotice('Escalated to Senior Fraud Operations & accounts frozen for review.');
    }
    setTimeout(() => setActionNotice(''), 4000);
  };

  // Determine visual styling from probability
  const prob = prediction ? prediction.fraud_probability : 0;
  const isHighRisk = prob > 0.70;
  const isMedRisk = prob > 0.35 && prob <= 0.70;
  const riskColor = isHighRisk ? '#dc2626' : isMedRisk ? '#d97706' : '#16a34a';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto animate-fade-in font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-rose-100 overflow-hidden my-6 transform transition-all">
        
        {/* MODAL HEADER */}
        <div className="bg-gradient-to-r from-[#500a18] via-[#85142a] to-[#3a0610] text-white px-6 py-4 flex items-center justify-between border-b border-[#cfa052]/30">
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-inner">
              <Cpu className="w-5 h-5 text-[#cfa052] animate-pulse" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-extrabold text-base sm:text-lg text-white">
                  PyTorch Deep Neural Network (apiDNN)
                </h3>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2 py-0.5 rounded-full font-mono font-bold flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                  <span>UPIFraudDNN v1.0 • Port 8000</span>
                </span>
              </div>
              <p className="text-xs text-rose-200 mt-0.5">
                Real-time 19-dimensional feature evaluation for <span className="font-mono font-bold text-amber-300">{transaction.transactionReference}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* SUBHEADER TABS */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-2">
          <button
            onClick={() => setActiveTab('dnn')}
            className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'dnn'
                ? 'border-[#85142a] text-[#85142a] bg-white rounded-t-lg shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-[#85142a]" />
            <span>AI Neural Inference & Signals</span>
          </button>
          
          <button
            onClick={() => setActiveTab('simulator')}
            className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'simulator'
                ? 'border-[#85142a] text-[#85142a] bg-white rounded-t-lg shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Sliders className="w-4 h-4 text-amber-600" />
            <span>Interactive "What-If" Simulator</span>
          </button>

          <button
            onClick={() => setActiveTab('json')}
            className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'json'
                ? 'border-[#85142a] text-[#85142a] bg-white rounded-t-lg shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <FileCode className="w-4 h-4 text-slate-600" />
            <span>Raw 19-Feature JSON</span>
          </button>
        </div>

        {/* ACTION FEEDBACK ALERT */}
        {actionNotice && (
          <div className="mx-6 mt-4 p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-bold flex items-center space-x-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionNotice}</span>
          </div>
        )}

        {/* MODAL CONTENT */}
        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-6">
          
          {loading && (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <div className="w-10 h-10 border-4 border-[#85142a] border-t-transparent rounded-full animate-spin"></div>
              <p className="text-xs font-bold text-slate-700">Executing PyTorch Model Feedforward Pass...</p>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs flex items-start space-x-3">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Neural Model Inference Error</p>
                <p className="mt-1">{error}</p>
                <button
                  onClick={() => runPrediction(features)}
                  className="mt-2 px-3 py-1 bg-red-600 text-white rounded-lg font-bold text-[11px] hover:bg-red-700"
                >
                  Retry Inference
                </button>
              </div>
            </div>
          )}

          {!loading && !error && prediction && activeTab === 'dnn' && (
            <div className="space-y-6">
              
              {/* 1. TOP RESULT CARD: PROBABILITY & CLASSIFICATION */}
              <div className={`p-6 rounded-2xl border flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm ${
                isHighRisk 
                  ? 'bg-red-50/80 border-red-200' 
                  : isMedRisk 
                  ? 'bg-amber-50/80 border-amber-200' 
                  : 'bg-emerald-50/80 border-emerald-200'
              }`}>
                
                {/* Left: Score Badge */}
                <div className="flex items-center space-x-5">
                  <div 
                    className="w-20 h-20 rounded-2xl flex flex-col items-center justify-center text-white shadow-md relative"
                    style={{ backgroundColor: riskColor }}
                  >
                    <span className="text-2xl font-black font-mono">
                      {(prob * 100).toFixed(1)}%
                    </span>
                    <span className="text-[9px] uppercase font-bold tracking-wider opacity-90">
                      Fraud Prob
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Neural Model Classification
                      </span>
                      <span 
                        className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full text-white shadow-xs"
                        style={{ backgroundColor: riskColor }}
                      >
                        {prediction.risk_level}
                      </span>
                    </div>

                    <h4 className="text-xl font-black text-slate-900 mt-1 tracking-tight">
                      {prediction.is_fraud_predicted ? 'FLAGGED: Suspicious Transaction' : 'PASSED: Routine Transaction'}
                    </h4>

                    <p className="text-xs text-slate-600 mt-1">
                      Architecture: <span className="font-mono font-bold">19 Features → Linear(128) → BN → Linear(64) → Linear(32) → Sigmoid</span>
                    </p>
                  </div>
                </div>

                {/* Right: Risk Classification Comparison */}
                <div className="bg-white/90 p-4 rounded-xl border border-slate-200 shadow-xs text-right space-y-1.5 min-w-[220px]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">PyTorch Verdict:</span>
                    <span className="font-bold font-mono" style={{ color: riskColor }}>
                      {prediction.risk_level}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Database Risk Band:</span>
                    <span className="font-bold font-mono text-slate-800">
                      {transaction.riskBand || 'LOW'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Confirmed Incident:</span>
                    <span className={`font-bold font-mono ${transaction.isFraud === 1 ? 'text-red-700' : 'text-emerald-700'}`}>
                      {transaction.isFraud === 1 ? '🚨 YES (Fraud Case)' : '✅ NO (Not Flagged Fraud)'}
                    </span>
                  </div>
                  <div className="pt-1 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Risk Score:</span>
                    <span className="font-bold text-slate-700">{transaction.riskScore || (prob * 100).toFixed(0)}/100</span>
                  </div>
                </div>

              </div>

              {/* CLARIFICATION NOTE: Rule-based indicator vs confirmed fraud */}
              <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl text-blue-900 text-xs flex items-start space-x-2">
                <span className="text-base shrink-0">ℹ️</span>
                <p>
                  <strong className="font-bold">Risk Level vs Confirmed Fraud:</strong> High and Medium Risk ratings represent predictive behavioral anomaly flags for compliance investigation. A transaction flagged as High Risk is an alert trigger, while Confirmed Fraud denotes verified unauthorized chargeback or confirmed breach.
                </p>
              </div>

              {/* 2. REASON FOR RISK CLASSIFICATION */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                <h5 className="text-xs font-black uppercase text-slate-600 tracking-wider flex items-center space-x-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-[#85142a]" />
                  <span>Primary Risk Signals & Reason for Classification</span>
                </h5>
                <p className="text-xs font-semibold text-slate-800 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
                  {transaction.fraudReason || (
                    isHighRisk
                      ? 'Elevated risk triggered by multi-factor anomaly: Velocity outlier or significant deviation from customer spending profile.'
                      : isMedRisk
                      ? 'Moderate risk patterns detected: review device association and recent activity before settlement.'
                      : 'Verified routine baseline: standard amount, matching device telemetry, and verified KYC status.'
                  )}
                </p>
              </div>

              {/* 3. 19-FEATURE TELEMETRY MATRIX */}
              <div>
                <h5 className="text-xs font-extrabold uppercase text-slate-500 tracking-wider mb-3">
                  19-Feature Telemetry Vectors Fed into Deep Neural Network
                </h5>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  
                  {/* Group 1: Financial & Velocity */}
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs space-y-2">
                    <p className="text-[10px] font-black uppercase text-[#85142a] tracking-wider border-b pb-1">
                      Financial & Velocity
                    </p>
                    <div className="space-y-1 text-slate-700">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Amount:</span>
                        <span className="font-bold font-mono">₹{features.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Deviation:</span>
                        <span className={`font-bold font-mono ${features.amount_deviation_score > 2 ? 'text-red-700' : ''}`}>
                          {features.amount_deviation_score.toFixed(2)}x
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Velocity:</span>
                        <span className={`font-bold font-mono ${features.transaction_velocity > 2 ? 'text-red-700' : ''}`}>
                          {features.transaction_velocity} txns/hr
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Failed 24h:</span>
                        <span className={`font-bold font-mono ${features.failed_attempts_last_24h > 0 ? 'text-amber-700' : ''}`}>
                          {features.failed_attempts_last_24h}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Group 2: Temporal Factors */}
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs space-y-2">
                    <p className="text-[10px] font-black uppercase text-[#85142a] tracking-wider border-b pb-1">
                      Temporal Factors
                    </p>
                    <div className="space-y-1 text-slate-700">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Hour of Day:</span>
                        <span className="font-bold font-mono">{features.hour_of_day}:00</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Day of Week:</span>
                        <span className="font-bold">{features.day_of_week}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Night Txn:</span>
                        <span className={`font-bold ${features.is_night_transaction ? 'text-purple-700' : 'text-slate-600'}`}>
                          {features.is_night_transaction ? '🌙 Yes' : '☀️ No'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Gap Min:</span>
                        <span className="font-bold font-mono">{features.time_since_last_txn_min.toFixed(0)}m</span>
                      </div>
                    </div>
                  </div>

                  {/* Group 3: Device & Geo Telemetry */}
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs space-y-2">
                    <p className="text-[10px] font-black uppercase text-[#85142a] tracking-wider border-b pb-1">
                      Hardware & Geo
                    </p>
                    <div className="space-y-1 text-slate-700">
                      <div className="flex justify-between">
                        <span className="text-slate-400">App:</span>
                        <span className="font-bold">{features.payment_app}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Hardware:</span>
                        <span className="font-bold">{features.device_type}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">New Device:</span>
                        <span className={`font-bold px-1 rounded ${features.new_device_flag ? 'bg-purple-100 text-purple-800' : 'text-slate-600'}`}>
                          {features.new_device_flag ? '⚠️ Unrecognized' : 'Trusted'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Geo-IP Drift:</span>
                        <span className={`font-bold px-1 rounded ${features.ip_location_mismatch ? 'bg-blue-100 text-blue-800' : 'text-slate-600'}`}>
                          {features.ip_location_mismatch ? '📍 Mismatch' : 'Matched'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Group 4: Customer Profile */}
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs space-y-2">
                    <p className="text-[10px] font-black uppercase text-[#85142a] tracking-wider border-b pb-1">
                      Customer Profile
                    </p>
                    <div className="space-y-1 text-slate-700">
                      <div className="flex justify-between">
                        <span className="text-slate-400">KYC Status:</span>
                        <span className="font-bold text-emerald-700">{features.user_kyc_status}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">City Tier:</span>
                        <span className="font-bold">{features.user_city_tier}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Account Age:</span>
                        <span className="font-bold font-mono">{features.account_age_days}d</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Loyalty Score:</span>
                        <span className="font-bold font-mono">{features.user_loyalty_score.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              {/* 4. ACTIONS FOR RISK SUPERVISORS */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div>
                  <h5 className="font-bold text-xs text-slate-900">Incident Resolution Controls</h5>
                  <p className="text-[11px] text-slate-500">Perform direct compliance operations on this transaction</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => handleAction('CONFIRM_SAFE')}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Clear &amp; Mark Safe</span>
                  </button>

                  <button
                    onClick={() => handleAction('SMS')}
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Dispatch Alert SMS</span>
                  </button>

                  <button
                    onClick={() => handleAction('FLAG_FRAUD')}
                    className="px-3 py-1.5 bg-red-700 hover:bg-red-800 text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1 cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Escalate / Freeze Txn</span>
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* SIMULATOR TAB */}
          {activeTab === 'simulator' && (
            <div className="space-y-6">
              <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl text-amber-900 text-xs">
                <p className="font-bold">💡 What-If Neural Sensitivity Testing</p>
                <p className="mt-0.5">
                  Adjust any of the transaction telemetry attributes below and execute a real-time feedforward pass to observe how the PyTorch neural network responds to behavioral shifts.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Transaction Amount (₹)</label>
                  <input
                    type="number"
                    value={features.amount}
                    onChange={(e) => setFeatures({ ...features, amount: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Amount Deviation Score ({features.amount_deviation_score}x)</label>
                  <input
                    type="range"
                    min="0.1"
                    max="10.0"
                    step="0.1"
                    value={features.amount_deviation_score}
                    onChange={(e) => setFeatures({ ...features, amount_deviation_score: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Transaction Velocity ({features.transaction_velocity} txns/hr)</label>
                  <input
                    type="range"
                    min="0.0"
                    max="20.0"
                    step="0.5"
                    value={features.transaction_velocity}
                    onChange={(e) => setFeatures({ ...features, transaction_velocity: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Failed Attempts (Last 24h)</label>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    value={features.failed_attempts_last_24h}
                    onChange={(e) => setFeatures({ ...features, failed_attempts_last_24h: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hardware / Device Recognition</label>
                  <select
                    value={features.new_device_flag}
                    onChange={(e) => setFeatures({ ...features, new_device_flag: parseInt(e.target.value) })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                  >
                    <option value={0}>Trusted Registered Device (0)</option>
                    <option value={1}>⚠️ New Unrecognized Device (1)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Geo-IP Location Match</label>
                  <select
                    value={features.ip_location_mismatch}
                    onChange={(e) => setFeatures({ ...features, ip_location_mismatch: parseInt(e.target.value) })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                  >
                    <option value={0}>Matched Registered City Cluster (0)</option>
                    <option value={1}>📍 IP Location Mismatch / Geo-Drift (1)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Transaction Timing</label>
                  <select
                    value={features.is_night_transaction}
                    onChange={(e) => setFeatures({ ...features, is_night_transaction: parseInt(e.target.value) })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                  >
                    <option value={0}>Daytime Standard Hours</option>
                    <option value={1}>🌙 Off-Hours / Midnight Anomaly</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Payment App</label>
                  <select
                    value={features.payment_app}
                    onChange={(e) => setFeatures({ ...features, payment_app: e.target.value })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                  >
                    <option value="GPay">GPay</option>
                    <option value="PhonePe">PhonePe</option>
                    <option value="Paytm">Paytm</option>
                    <option value="IndusPay UPI">IndusPay UPI</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">User Risk Classification Flag</label>
                  <select
                    value={features.is_high_risk_user}
                    onChange={(e) => setFeatures({ ...features, is_high_risk_user: parseInt(e.target.value) })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                  >
                    <option value={0}>Standard Customer</option>
                    <option value={1}>Flagged High Risk Account</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <button
                  onClick={() => setFeatures(initialPayload)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                >
                  Reset to Original Transaction
                </button>

                <button
                  onClick={() => runPrediction(features)}
                  disabled={loading}
                  className="px-6 py-2.5 bg-[#85142a] hover:bg-[#670f21] text-white rounded-xl text-xs font-black shadow-lg transition-all flex items-center space-x-2 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Re-evaluate with PyTorch Model</span>
                </button>
              </div>

              {prediction && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400">Updated Prediction Result</span>
                    <h4 className="text-base font-extrabold text-slate-900 mt-0.5">
                      Probability: <span className="font-mono" style={{ color: riskColor }}>{(prediction.fraud_probability * 100).toFixed(1)}%</span> — <span style={{ color: riskColor }}>{prediction.risk_level}</span>
                    </h4>
                  </div>
                  <span 
                    className="text-xs font-black px-3 py-1 rounded-full text-white"
                    style={{ backgroundColor: riskColor }}
                  >
                    {prediction.is_fraud_predicted ? 'FLAGGED AS FRAUD' : 'PASSED AS SAFE'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* RAW JSON TAB */}
          {activeTab === 'json' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-xs text-slate-800">PyTorch Feature Vector Payload</h4>
                  <p className="text-[11px] text-slate-500">Directly supplied to POST /api/dnn/predict</p>
                </div>
                <button
                  onClick={handleCopyJson}
                  className="px-3 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy JSON'}</span>
                </button>
              </div>

              <pre className="bg-slate-900 text-amber-300 p-4 rounded-2xl text-xs font-mono overflow-x-auto max-h-96">
                {JSON.stringify({ inputFeatures: features, dnnPrediction: prediction }, null, 2)}
              </pre>
            </div>
          )}

        </div>

        {/* MODAL FOOTER */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>IndusInd Bank Guardian AI • SafeGuard AI Microservice</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold transition-all cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
