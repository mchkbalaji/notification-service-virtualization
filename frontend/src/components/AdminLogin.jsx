import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  AlertCircle, 
  ArrowLeft,
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import { api, TokenStorage } from '../services/api';
import IndusIndLogo from './IndusIndLogo';

export default function AdminLogin({ onLoginSuccess, onNavigateCustomer }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('Admin@123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setError('');

    const cleanUser = username.trim();
    if (!cleanUser) {
      setError('Please enter your administrator username or employee ID.');
      return;
    }
    if (!password) {
      setError('Please enter your administrator password.');
      return;
    }

    setLoading(true);

    try {
      const response = await api.login(cleanUser, password);
      
      // Enforce admin role authorization
      if (response.role !== 'ROLE_ADMIN') {
        TokenStorage.clear();
        throw new Error('Access Denied: This console is strictly restricted to authorized bank administrators.');
      }

      onLoginSuccess(response);
    } catch (err) {
      setError(err.message || 'Invalid administrator credentials. Access denied.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#140408] flex flex-col font-['Plus_Jakarta_Sans',sans-serif] text-slate-100">
      
      {/* Header Strip */}
      <header className="border-b border-[#3a0b16] bg-[#2a0710]/80 backdrop-blur-md px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <IndusIndLogo size="md" variant="white" showTagline={true} />
          <div className="hidden sm:block border-l border-white/20 pl-3">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#cfa052] bg-black/40 px-2 py-0.5 rounded border border-[#cfa052]/40">
              Enterprise Risk Command Center
            </span>
          </div>
        </div>

        <button
          onClick={onNavigateCustomer}
          className="flex items-center space-x-1.5 text-xs text-rose-200 hover:text-white px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 transition-all cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Customer NetBanking</span>
        </button>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md">
          
          <div className="bg-[#24060d]/90 backdrop-blur-xl border border-[#85142a]/40 rounded-3xl p-8 shadow-2xl shadow-black/60 relative overflow-hidden">
            
            {/* Ambient Background Glow */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-[#cfa052]/10 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-rose-600/10 rounded-full blur-3xl pointer-events-none"></div>

            <div className="relative z-10 text-center mb-6">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#85142a] to-[#3a0610] border border-[#cfa052]/40 flex items-center justify-center mx-auto mb-3 shadow-lg">
                <ShieldCheck className="w-6 h-6 text-[#cfa052]" />
              </div>
              <h2 className="text-xl font-black tracking-tight text-white">Administrator Command Console</h2>
              <p className="text-xs text-rose-200/80 mt-1">
                Authorized Personnel Only • Audit Logging Active
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-950/60 border border-red-800/80 rounded-xl text-red-200 text-xs flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-400" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-rose-200 mb-1">
                  Employee ID / Admin Username
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-rose-300">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter admin username"
                    className="w-full pl-10 pr-3 py-2.5 text-sm bg-black/40 border border-[#85142a]/60 rounded-xl text-white placeholder-rose-400/40 focus:outline-none focus:ring-2 focus:ring-[#cfa052] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-rose-200 mb-1">
                  Security Password / Token
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-rose-300">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter security password"
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-black/40 border border-[#85142a]/60 rounded-xl text-white placeholder-rose-400/40 focus:outline-none focus:ring-2 focus:ring-[#cfa052] font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-rose-300 hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3 bg-gradient-to-r from-[#85142a] via-[#a31934] to-[#670f21] hover:from-[#670f21] hover:to-[#500a18] text-white font-black text-sm rounded-xl transition-all shadow-lg shadow-rose-950/40 flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50 border border-[#cfa052]/40"
              >
                {loading ? (
                  <span>Authenticating Administrator...</span>
                ) : (
                  <>
                    <Lock className="w-4 h-4 text-[#cfa052]" />
                    <span>Authorize Admin Console</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-white/10 text-center">
              <span className="text-[11px] text-rose-300 font-mono">
                Default Credentials: <code className="bg-black/50 px-1.5 py-0.5 rounded text-[#cfa052]">admin</code> / <code className="bg-black/50 px-1.5 py-0.5 rounded text-[#cfa052]">Admin@123</code>
              </span>
            </div>

          </div>

        </div>
      </main>

      <footer className="text-center py-4 text-xs text-rose-300/60 border-t border-[#3a0b16] font-mono">
        © 2026 IndusInd Bank Limited • Enterprise Security Operations &amp; Risk Compliance
      </footer>

    </div>
  );
}
