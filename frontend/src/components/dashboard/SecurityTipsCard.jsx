import React from 'react';
import { ShieldCheck, PhoneCall, ChevronRight, Lock } from 'lucide-react';

/**
 * SecurityTipsCard - High-Trust Safe Banking & Security Advisory
 * - Sits in the balanced right column alongside DailyLimitBar and QuickServices
 * - Provides verified security guidance and 24x7 Pioneer hotline assistance
 */
export default function SecurityTipsCard({ onHelp }) {
  return (
    <div className="bg-white rounded-[20px] border border-slate-200/80 p-5 sm:p-6 shadow-banking-card flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-5 h-5 text-emerald-700" strokeWidth={1.75} />
            </div>
            <div>
              <h3 className="text-[15px] font-semibold text-slate-900 tracking-tight">
                Security &amp; Safe Banking
              </h3>
              <p className="text-[12px] text-slate-500">
                Pioneer 256-bit secure gateway
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            Protected
          </span>
        </div>

        <ul className="space-y-2.5 text-[13px] text-slate-600 mt-3">
          <li className="flex items-start space-x-2.5">
            <div className="w-1.5 h-1.5 rounded-full bg-[#85142a] mt-2 flex-shrink-0" />
            <p className="leading-snug">
              <strong className="font-semibold text-slate-800">Never share OTP / PIN:</strong> Bank officials will never ask for your confidential authentication codes.
            </p>
          </li>
          <li className="flex items-start space-x-2.5">
            <div className="w-1.5 h-1.5 rounded-full bg-[#85142a] mt-2 flex-shrink-0" />
            <p className="leading-snug">
              <strong className="font-semibold text-slate-800">Verify UPI Handles:</strong> Always verify recipient beneficiary names before confirming instant transfers.
            </p>
          </li>
          <li className="flex items-start space-x-2.5">
            <div className="w-1.5 h-1.5 rounded-full bg-[#85142a] mt-2 flex-shrink-0" />
            <p className="leading-snug">
              <strong className="font-semibold text-slate-800">Card Controls:</strong> Toggle instant freeze or disable international usage anytime via this dashboard.
            </p>
          </li>
        </ul>
      </div>

      <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-[12px]">
        <div className="flex items-center space-x-1.5 text-slate-600">
          <PhoneCall className="w-3.5 h-3.5 text-[#85142a]" />
          <span>Concierge: <strong className="text-slate-800 font-semibold">1860 267 7777</strong></span>
        </div>
        <button
          onClick={onHelp}
          className="font-semibold text-[#85142a] hover:text-[#500a18] flex items-center space-x-0.5 group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#85142a] rounded p-0.5"
          aria-label="Contact 24x7 Pioneer Desk"
        >
          <span>Assistance</span>
          <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>
    </div>
  );
}
