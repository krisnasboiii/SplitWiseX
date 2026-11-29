import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthScreen } from './components/auth/AuthScreen';
import { CheckCircle2, Database, KeyRound, LogOut, ShieldCheck, User as UserIcon, Users } from 'lucide-react';

function DashboardView() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-[#010736] text-[#FCF1D0] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-2xl rounded-2xl bg-[#0D1C42] border border-[#22396F]/50 p-8 shadow-2xl">
        {/* User Profile Bar */}
        <div className="flex items-center justify-between pb-6 border-b border-[#22396F]/40">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#22396F] to-[#010736] border border-[#34D399]/40 flex items-center justify-center text-[#34D399] font-display font-bold text-xl shadow-inner">
              {user?.initials || 'U'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-2xl font-bold tracking-tight text-[#FCF1D0]">
                  {user?.fullName}
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#34D399]/15 border border-[#34D399]/30 text-[10px] font-medium text-[#34D399]">
                  <CheckCircle2 className="w-3 h-3" /> Authenticated
                </span>
              </div>
              <p className="text-xs text-[#FCF1D0]/60 font-mono">@{user?.username} · {user?.email}</p>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#010736]/70 hover:bg-[#F87171]/20 border border-[#22396F]/50 hover:border-[#F87171]/40 text-xs font-semibold text-[#FCF1D0]/80 hover:text-[#F87171] transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        </div>

        {/* Phase 2 Verification Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
          <div className="rounded-xl bg-[#010736]/60 border border-[#22396F]/40 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#34D399] mb-2">
              <ShieldCheck className="w-4 h-4" /> HttpOnly Cookie Session
            </div>
            <p className="text-xs text-[#FCF1D0]/70 leading-relaxed">
              Session is secured via an encrypted, HttpOnly, SameSite cookie. Tokens cannot be stolen via JavaScript XSS attacks.
            </p>
          </div>

          <div className="rounded-xl bg-[#010736]/60 border border-[#22396F]/40 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#34D399] mb-2">
              <Database className="w-4 h-4" /> Live PostgreSQL Record
            </div>
            <p className="text-xs text-[#FCF1D0]/70 leading-relaxed font-mono">
              User ID: <span className="text-[#FCF1D0]">{user?.id}</span>
              <br />
              Registered: <span className="text-[#FCF1D0]">{new Date(user?.createdAt || '').toLocaleDateString('en-IN')}</span>
            </p>
          </div>
        </div>

        {/* Next Step Teaser */}
        <div className="mt-6 rounded-xl bg-[#22396F]/20 border border-[#22396F]/40 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#22396F]/60 flex items-center justify-center text-[#FCF1D0]">
              <Users className="w-4 h-4 text-[#34D399]" />
            </div>
            <div>
              <div className="text-xs font-semibold text-[#FCF1D0]">Phase 2 Completed Successfully</div>
              <div className="text-[11px] text-[#FCF1D0]/60">Ready to build Phase 3: Application Shell & Navigation</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Main() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#010736] flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-3 border-[#22396F] border-t-[#34D399] rounded-full animate-spin mb-4" />
        <p className="text-xs text-[#FCF1D0]/60 font-mono tracking-wider uppercase">Restoring Session...</p>
      </div>
    );
  }

  return user ? <DashboardView /> : <AuthScreen />;
}

export default function App() {
  return (
    <AuthProvider>
      <Main />
    </AuthProvider>
  );
}
