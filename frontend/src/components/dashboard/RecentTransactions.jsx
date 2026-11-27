import React from 'react';
import { 
  ArrowDownLeft, 
  ArrowUpRight, 
  Smartphone, 
  Building2, 
  ExternalLink, 
  Sparkles, 
  FileText,
  Clock,
  PlusCircle,
  ReceiptText
} from 'lucide-react';
import { formatINR, formatDate } from '../../utils/formatters';

/**
 * Above-the-fold Recent Transactions List
 * Shows the last 5 transactions with icon, merchant/beneficiary, date, colored amounts (+₹ / -₹), and status badge.
 * Includes a "View all" link to the full Passbook statement.
 */
export default function RecentTransactions({
  transactions = [],
  onViewAll,
  onAuditTxn,
  onViewReceipt,
  onInitiateTransfer
}) {
  const recentList = transactions.slice(0, 5);

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
      
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h2 className="font-extrabold text-base text-[#500a18] tracking-tight">
            Recent Transactions
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Last 5 real-time cleared account activities</p>
        </div>

        <button
          onClick={onViewAll}
          className="text-xs font-bold text-[#85142a] hover:text-[#500a18] flex items-center space-x-1 p-1 rounded-lg hover:bg-rose-50/70 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a]"
        >
          <span>View all in Passbook</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* List or Empty State */}
      {recentList.length === 0 ? (
        <div className="p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
            <ReceiptText className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-sm text-slate-800">No Transactions Recorded Yet</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              You haven't initiated any outward transfers or received credits in this account yet.
            </p>
          </div>
          <button
            onClick={onInitiateTransfer}
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-[#85142a] hover:bg-[#670f21] text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Make First Transfer</span>
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {recentList.map((t) => {
            const isCredit = t.transactionType === 'CREDIT';
            const isUpi = Boolean(t.accountNumber?.includes('@') || t.paymentApp?.includes('UPI'));
            const isFraudAlert = t.isFraud === 1 || t.riskScore >= 70;
            const isFlagged = t.riskBand === 'MEDIUM';

            return (
              <div 
                key={t.id} 
                className="p-4 sm:px-6 flex items-center justify-between gap-4 hover:bg-rose-50/20 transition-colors"
              >
                
                {/* Left: Icon & Beneficiary/Merchant Info */}
                <div className="flex items-center space-x-3.5 min-w-0 flex-1">
                  
                  {/* Category/Direction Icon */}
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-xs ${
                    isCredit 
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                      : 'bg-rose-50 text-[#85142a] border border-rose-200'
                  }`}>
                    {isCredit ? (
                      <ArrowDownLeft className="w-5 h-5" />
                    ) : isUpi ? (
                      <Smartphone className="w-5 h-5" />
                    ) : (
                      <Building2 className="w-5 h-5" />
                    )}
                  </div>

                  {/* Title & Date */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center space-x-2">
                      <p className="font-bold text-xs sm:text-sm text-slate-900 truncate" title={t.receiverName || t.accountNumber}>
                        {t.receiverName || t.accountNumber || 'Cleared Transaction'}
                      </p>
                      
                      {/* Security Status Badge */}
                      {isFraudAlert ? (
                        <span className="px-2 py-0.2 rounded-full text-[9px] font-black bg-red-100 text-red-800 border border-red-200">
                          Risk Alert
                        </span>
                      ) : isFlagged ? (
                        <span className="px-2 py-0.2 rounded-full text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                          Review
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.2 rounded-md text-[9px] font-semibold bg-emerald-50 text-emerald-700">
                          Cleared
                        </span>
                      )}
                    </div>

                    <div className="flex items-center space-x-2 text-[11px] text-slate-400 mt-0.5">
                      <span>{formatDate(t.createdAt)}</span>
                      <span>•</span>
                      <span className="font-mono text-[10px]">{t.transactionReference}</span>
                      <span className="hidden sm:inline">•</span>
                      <span className="hidden sm:inline text-slate-500 font-medium truncate max-w-[150px]">
                        {t.description || (isCredit ? 'Credit' : 'Transfer')}
                      </span>
                    </div>
                  </div>

                </div>

                {/* Right: Amount & Action Buttons */}
                <div className="flex items-center space-x-3 flex-shrink-0">
                  
                  {/* Tabular Formatted Amount */}
                  <div className="text-right">
                    <p className={`font-mono font-tabular font-black text-sm sm:text-base ${
                      isCredit ? 'text-emerald-600' : 'text-[#85142a]'
                    }`}>
                      {formatINR(t.amount, { showSign: true })}
                    </p>
                    <span className="text-[10px] font-semibold text-slate-400 block uppercase">
                      {t.paymentApp || (isCredit ? 'Deposit' : 'IMPS')}
                    </span>
                  </div>

                  {/* Quick AI Audit & Receipt Trigger */}
                  <div className="hidden sm:flex items-center space-x-1 pl-1">
                    <button
                      onClick={() => onAuditTxn && onAuditTxn(t.id)}
                      className="p-1.5 text-slate-400 hover:text-[#85142a] hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="AI Risk Audit"
                      aria-label="AI Risk Audit for transaction"
                    >
                      <Sparkles className="w-4 h-4 text-[#cfa052]" />
                    </button>
                    <button
                      onClick={() => onViewReceipt && onViewReceipt(t)}
                      className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                      title="View Receipt"
                      aria-label="View receipt for transaction"
                    >
                      <FileText className="w-4 h-4" />
                    </button>
                  </div>

                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
