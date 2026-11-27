import React from 'react';
import { Plus } from 'lucide-react';
import { toTitleCase } from '../../utils/formatters';

/**
 * BeneficiaryRow - Quick Pay Beneficiaries Card
 * - Spaced evenly across full card width (justify-between) on desktop/tablet
 * - Horizontal swipe scroll on mobile
 * - "Add Payee" 56px dashed circle tile as first item
 * - 56px circular avatars, 14px name, 12px grey provider label
 */
export default function BeneficiaryRow({
  beneficiaries = [],
  onSelectBeneficiary,
  onAddNewPayee,
  embedded = false
}) {
  const defaultPayees = [
    { id: 1, name: 'Aarav Sharma', handle: 'aarav@okaxis', account: 'INDUS100200300', ifsc: 'INDB0000001', app: 'Google Pay' },
    { id: 2, name: 'Priya Patel', handle: 'priya@indus', account: 'INDUS100200301', ifsc: 'INDB0000001', app: 'IndusPay' },
    { id: 3, name: 'Rohan Gupta', handle: 'rohan@ybl', account: 'INDUS100200302', ifsc: 'INDB0000001', app: 'PhonePe' },
    { id: 4, name: 'Ananya Verma', handle: 'ananya@paytm', account: 'INDUS100200303', ifsc: 'INDB0000001', app: 'Paytm' },
    { id: 5, name: 'Devendra Mehra', handle: 'devendra@indus', account: 'INDUS100200304', ifsc: 'INDB0000001', app: 'IndusPay' }
  ];

  const payees = beneficiaries.length > 0 ? beneficiaries : defaultPayees;

  const content = (
    <div className="space-y-4 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[16px] sm:text-[18px] font-bold text-slate-900 tracking-tight">
            Quick Pay Beneficiaries
          </h2>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Send money with a single tap to verified saved payees
          </p>
        </div>

        <button
          onClick={onAddNewPayee}
          className="text-[13px] font-semibold text-[#85142a] hover:text-[#500a18] flex items-center space-x-1 p-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a] rounded-lg"
        >
          <span>Add New</span>
          <Plus className="w-4 h-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* Avatars Container: Spaced evenly on desktop (sm:justify-between), horizontal scroll on mobile */}
      <div className="flex items-center sm:justify-between space-x-6 sm:space-x-0 overflow-x-auto pb-2 pt-1 scrollbar-none">
        
        {/* "Add Payee" 56px Dashed Circle Tile */}
        <button
          onClick={onAddNewPayee}
          className="flex-shrink-0 flex flex-col items-center justify-center w-20 text-center cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a] rounded-xl"
          aria-label="Add new beneficiary"
        >
          <div className="w-14 h-14 rounded-full border-2 border-dashed border-slate-300 group-hover:border-[#85142a] group-hover:bg-rose-50/40 text-slate-500 group-hover:text-[#85142a] flex items-center justify-center transition-colors">
            <Plus className="w-6 h-6 stroke-[2]" />
          </div>
          <span className="text-[14px] font-semibold text-slate-700 group-hover:text-[#85142a] mt-2 text-center w-full">
            Add Payee
          </span>
          <span className="text-[12px] text-slate-400 text-center w-full">
            New VPA
          </span>
        </button>

        {/* 56px Avatars */}
        {payees.map((p) => {
          const initials = p.name
            .split(' ')
            .map(n => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();

          const formattedTitle = toTitleCase(p.name);
          const firstName = formattedTitle.split(' ')[0];
          const appName = p.app || (p.handle ? p.handle.split('@')[1] : 'UPI');

          return (
            <button
              key={p.id}
              onClick={() => onSelectBeneficiary && onSelectBeneficiary(p)}
              className="flex-shrink-0 flex flex-col items-center justify-center w-20 text-center cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a] rounded-xl"
              aria-label={`Pay ${formattedTitle}`}
            >
              {/* 56px Avatar */}
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#85142a] to-[#500a18] text-[#cfa052] font-bold text-[16px] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                {initials}
              </div>
              {/* Name below: 14px */}
              <span className="text-[14px] font-semibold text-slate-800 group-hover:text-[#500a18] mt-2 text-center w-full truncate">
                {firstName}
              </span>
              {/* UPI app label: 12px grey */}
              <span className="text-[12px] text-slate-500 text-center w-full truncate">
                {appName}
              </span>
            </button>
          );
        })}

      </div>
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="bg-white rounded-[20px] border border-slate-200/80 shadow-banking-card p-6">
      {content}
    </div>
  );
}
