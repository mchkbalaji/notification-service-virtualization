import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { 
  Sparkles, 
  ShieldAlert, 
  ShieldCheck, 
  AlertTriangle, 
  X, 
  Copy, 
  Check, 
  Terminal, 
  Cpu, 
  FileCode2,
  Crown
} from 'lucide-react';
import IndusIndLogo from './IndusIndLogo';

export default function LlmModal({ transactionId, onClose }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [explanation, setExplanation] = useState(null);
  const [contextData, setContextData] = useState(null);
  const [activeTab, setActiveTab] = useState('explanation'); // 'explanation' | 'prompt' | 'json'
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function fetchData() {
      try {
        setLoading(true);
        setError(null);
        const [expl, ctx] = await Promise.all([
          api.explainWithLlm(transactionId),
          api.getLlmContext(transactionId)
        ]);
        if (isMounted) {
          setExplanation(expl);
          setContextData(ctx);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Failed to fetch AI risk analysis.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }
    if (transactionId) {
      fetchData();
    }
    return () => { isMounted = false; };
  }, [transactionId]);

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!transactionId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-rose-100 overflow-hidden my-8 transform transition-all">
        
        {/* Header - IndusInd Burgundy Gradient */}
        <div className="bg-gradient-to-r from-[#500a18] via-[#85142a] to-[#500a18] px-6 py-5 text-white flex items-center justify-between shadow-md border-b border-[#cfa052]/30">
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-inner">
              <Sparkles className="w-6 h-6 text-[#cfa052]" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-extrabold text-lg text-white tracking-wide">IndusInd Guardian AI</h3>
                <span className="text-[10px] bg-[#cfa052]/20 text-[#f4e3be] border border-[#cfa052]/40 px-2 py-0.5 rounded-full font-mono font-bold">
                  SafeGuard DNN v3.1
                </span>
              </div>
              <p className="text-xs text-rose-200">
                Cognitive Fraud Telemetry &amp; LLM Risk Evaluation Engine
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

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-2">
          <button
            onClick={() => setActiveTab('explanation')}
            className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'explanation'
                ? 'border-[#85142a] text-[#85142a] bg-white rounded-t-lg shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-[#85142a]" />
            <span>AI Fraud Audit</span>
          </button>
          <button
            onClick={() => setActiveTab('prompt')}
            className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'prompt'
                ? 'border-[#85142a] text-[#85142a] bg-white rounded-t-lg shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Terminal className="w-4 h-4 text-[#85142a]" />
            <span>LLM Telemetry Prompt</span>
          </button>
          <button
            onClick={() => setActiveTab('json')}
            className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'json'
                ? 'border-[#85142a] text-[#85142a] bg-white rounded-t-lg shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <FileCode2 className="w-4 h-4 text-slate-600" />
            <span>Raw Context JSON</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto">
          {loading && (
            <div className="py-16 flex flex-col items-center justify-center space-y-4">
              <div className="w-12 h-12 border-4 border-[#85142a] border-t-transparent rounded-full animate-spin"></div>
              <div className="text-center">
                <p className="font-bold text-slate-800 text-sm">Evaluating Multi-Dimensional Telemetry...</p>
                <p className="text-xs text-slate-500 mt-1">Cross-referencing velocity, deviation score, device fingerprint &amp; geo-IP</p>
              </div>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm flex items-start space-x-3">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Failed to load LLM analysis</p>
                <p className="text-xs mt-1 text-red-600">{error}</p>
              </div>
            </div>
          )}

          {!loading && !error && explanation && (
            <>
              {activeTab === 'explanation' && (
                <div className="space-y-6">
                  {/* Verdict & Score Banner */}
                  <div className={`p-5 rounded-2xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs ${
                    explanation.verdict === 'FRAUD_FLAGGED'
                      ? 'bg-red-50 border-red-200 text-red-900'
                      : explanation.verdict === 'SUSPICIOUS_MONITOR'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  }`}>
                    <div className="flex items-center space-x-4">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-sm ${
                        explanation.verdict === 'FRAUD_FLAGGED'
                          ? 'bg-red-600 text-white'
                          : explanation.verdict === 'SUSPICIOUS_MONITOR'
                          ? 'bg-amber-500 text-white'
                          : 'bg-emerald-600 text-white'
                      }`}>
                        {explanation.verdict === 'FRAUD_FLAGGED' ? '🚨' : explanation.verdict === 'SUSPICIOUS_MONITOR' ? '⚠️' : '✅'}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-bold uppercase tracking-wider opacity-75">AI Decision Verdict</span>
                          <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                            explanation.verdict === 'FRAUD_FLAGGED'
                              ? 'bg-red-200 text-red-800'
                              : explanation.verdict === 'SUSPICIOUS_MONITOR'
                              ? 'bg-amber-200 text-amber-900'
                              : 'bg-emerald-200 text-emerald-900'
                          }`}>
                            {explanation.riskLevel} RISK
                          </span>
                        </div>
                        <h4 className="text-xl font-black mt-0.5 tracking-tight">{explanation.verdict}</h4>
                        <p className="text-xs opacity-80 mt-0.5">
                          Evaluated by {explanation.modelName} • {(explanation.confidenceScore * 100).toFixed(0)}% Confidence
                        </p>
                      </div>
                    </div>

                    {/* Risk Score Dial */}
                    <div className="bg-white/90 backdrop-blur-sm px-5 py-3 rounded-xl border border-slate-200 shadow-xs flex items-center space-x-4">
                      <div className="text-right">
                        <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Risk Score</p>
                        <p className={`text-2xl font-black ${
                          explanation.riskScore >= 70 ? 'text-[#85142a]' : explanation.riskScore >= 40 ? 'text-amber-600' : 'text-emerald-700'
                        }`}>
                          {explanation.riskScore}<span className="text-xs text-slate-400 font-normal">/100</span>
                        </p>
                      </div>
                      <div className="w-12 h-12 rounded-full border-4 flex items-center justify-center font-bold text-xs"
                           style={{
                             borderColor: explanation.riskScore >= 70 ? '#85142a' : explanation.riskScore >= 40 ? '#d97706' : '#059669'
                           }}>
                        {explanation.riskScore}%
                      </div>
                    </div>
                  </div>

                  {/* Executive Summary */}
                  <div className="bg-rose-50/40 p-4 rounded-2xl border border-rose-100">
                    <h5 className="text-xs font-extrabold uppercase text-[#85142a] tracking-wider mb-1 flex items-center space-x-1.5">
                      <span>📋</span>
                      <span>Executive Intelligence Summary</span>
                    </h5>
                    <p className="text-sm text-slate-800 font-medium leading-relaxed">
                      {explanation.executiveSummary}
                    </p>
                  </div>

                  {/* Telemetry Highlights */}
                  {explanation.telemetryHighlights && explanation.telemetryHighlights.length > 0 && (
                    <div>
                      <h5 className="text-xs font-bold uppercase text-slate-500 tracking-wider mb-2 flex items-center space-x-1.5">
                        <span>🔍</span>
                        <span>Compounding Telemetry Signals</span>
                      </h5>
                      <div className="flex flex-wrap gap-2">
                        {explanation.telemetryHighlights.map((hl, i) => (
                          <span
                            key={i}
                            className="text-xs px-3 py-1 rounded-full font-bold bg-rose-50 text-[#85142a] border border-rose-200 flex items-center space-x-1 shadow-xs"
                          >
                            <span>⚡</span>
                            <span>{hl}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Reasoning Points */}
                  <div>
                    <h5 className="text-xs font-bold uppercase text-slate-500 tracking-wider mb-2.5 flex items-center space-x-1.5">
                      <span>🧠</span>
                      <span>Detailed Multi-Factor Reasoning</span>
                    </h5>
                    <ul className="space-y-2">
                      {explanation.reasoningPoints.map((point, index) => (
                        <li key={index} className="flex items-start space-x-3 text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-100 shadow-xs">
                          <span className="w-5 h-5 rounded-full bg-rose-100 text-[#85142a] flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                            {index + 1}
                          </span>
                          <span className="leading-relaxed">{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Recommended Action & RBI Guidelines */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-rose-50/60 border border-rose-200">
                      <div className="flex items-center space-x-2 text-[#500a18] font-bold text-xs uppercase tracking-wider mb-1">
                        <ShieldCheck className="w-4 h-4 text-[#85142a]" />
                        <span>Recommended Banking Action</span>
                      </div>
                      <p className="text-xs text-rose-950 font-medium leading-relaxed">
                        {explanation.recommendedAction}
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200">
                      <div className="flex items-center space-x-2 text-amber-900 font-bold text-xs uppercase tracking-wider mb-1">
                        <span>🏛️</span>
                        <span>RBI Regulatory &amp; Compliance Note</span>
                      </div>
                      <p className="text-xs text-amber-950 font-medium leading-relaxed">
                        {explanation.rbiComplianceAdvice}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* LLM Prompt Template Tab */}
              {activeTab === 'prompt' && contextData && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-slate-800">Prompt Ready for External LLMs</h4>
                      <p className="text-xs text-slate-500">
                        Compatible with Gemini 1.5, OpenAI GPT-4, Claude 3.5, and local Ollama/Mistral models
                      </p>
                    </div>
                    <button
                      onClick={() => copyToClipboard(`${contextData.systemPrompt}\n\nUSER PROMPT:\n${contextData.userPrompt}\n\nDATA CONTEXT:\n${contextData.formattedJsonContext}`)}
                      className="px-3.5 py-1.5 bg-[#85142a] hover:bg-[#670f21] text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-xs transition-all cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Full Prompt</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 block">
                      System Prompt (IndusInd Guardian AI Persona)
                    </label>
                    <div className="bg-slate-900 text-slate-100 p-3.5 rounded-xl text-xs font-mono border border-slate-800 overflow-x-auto">
                      {contextData.systemPrompt}
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 block">
                      User Prompt (Transaction Ingestion)
                    </label>
                    <div className="bg-slate-900 text-amber-300 p-3.5 rounded-xl text-xs font-mono border border-slate-800 overflow-x-auto">
                      {contextData.userPrompt}
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 block">
                      Identified Risk Signals (Injected into Context)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {contextData.identifiedSignals.map((sig, i) => (
                        <span key={i} className="text-[11px] px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 font-mono font-medium border border-amber-300">
                          {sig}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Raw JSON Context Tab */}
              {activeTab === 'json' && contextData && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-slate-800">Structured Banking Telemetry Payload</h4>
                      <p className="text-xs text-slate-500">Standardized JSON structure ingested by IndusInd Guardian AI</p>
                    </div>
                    <button
                      onClick={() => copyToClipboard(contextData.formattedJsonContext)}
                      className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center space-x-1 shadow-xs transition-all cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied JSON</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy JSON</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="bg-slate-950 text-emerald-400 p-4 rounded-xl text-xs font-mono border border-slate-800 overflow-x-auto max-h-[50vh]">
                    {contextData.formattedJsonContext}
                  </pre>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-2 text-[11px] text-slate-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>IndusInd Guardian AI Telemetry Stream Connected</span>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl text-xs transition-all shadow-xs cursor-pointer"
          >
            Close Explainer
          </button>
        </div>

      </div>
    </div>
  );
}
