import React from 'react';
import { ExternalLink, ReceiptText } from 'lucide-react';
import TransactionItem from './TransactionItem';
import EmptyState from '../common/EmptyState';

/**
 * Recent Transactions List (Above the fold)
 * - Section title 20px, subtitle 14px
 * - Row height 72px, 40px circular icons, payee 15-16px semibold, secondary line 13px grey
 * - Amount right-aligned 16px bold (red debit, green credit)
 * - Tooltip icon buttons for Receipt and Explain (replacing clunky text buttons)
 * - 18px radius, soft shadow, 1px border
 */
export default function TransactionList({
  transactions = [],
  onViewAll,
  onAuditTxn,
  onViewReceipt,
  onInitiateTransfer,
  onAcknowledgeRisk,
  onReportRisk
}) {
  const recentList = transactions.slice(0, 5);

  return (
    <div className="bg-white rounded-[20px] border border-slate-200/80 shadow-banking-card overflow-hidden">
      
      {/* Header with 24px padding */}
      <div className="p-6 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h2 className="text-[20px] font-bold text-slate-900 tracking-tight">
            Recent Transactions
          </h2>
          <p className="text-[14px] text-slate-500 mt-0.5">
            Real-time cleared account inflows and outflows
          </p>
        </div>

        <button
          onClick={onViewAll}
          className="text-[14px] font-semibold text-[#85142a] hover:text-[#500a18] flex items-center space-x-1.5 p-1 rounded-lg hover:bg-rose-50/70 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a]"
          aria-label="View all transactions in Passbook"
        >
          <span>View all in Passbook</span>
          <ExternalLink className="w-4 h-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* List or Empty State */}
      {recentList.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No Transactions Recorded Yet"
          description="You haven't initiated any outward transfers or received credits in this account yet."
          actionLabel="Make First Transfer"
          onAction={onInitiateTransfer}
        />
      ) : (
        <div className="divide-y divide-slate-100">
          {recentList.map((t) => (
            <TransactionItem
              key={t.id}
              transaction={t}
              onViewReceipt={onViewReceipt}
              onAuditTxn={onAuditTxn}
              onAcknowledgeRisk={onAcknowledgeRisk}
              onReportRisk={onReportRisk}
            />
          ))}
        </div>
      )}

    </div>
  );
}
