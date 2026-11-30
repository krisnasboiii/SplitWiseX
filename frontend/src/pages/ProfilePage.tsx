import React from 'react';
import type { User } from '../types';
import { Avatar } from '../components/ui/Avatar';
import { CheckCircle2, Database, KeyRound, LogOut, Mail, Phone, ShieldCheck, User as UserIcon } from 'lucide-react';

interface ProfilePageProps {
  currentUser: User;
  onLogout: () => void;
}

export function ProfilePage({ currentUser, onLogout }: ProfilePageProps) {
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#FCF1D0]">
          Account & Profile
        </h1>
        <p className="text-xs text-[#FCF1D0]/60 mt-1">
          Your registered SplitWiseX account details and session security.
        </p>
      </div>

      {/* User Card */}
      <div className="rounded-2xl bg-[#0D1C42] border border-[#22396F]/50 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-[#22396F]/40">
          <div className="flex items-center gap-4">
            <Avatar user={currentUser} size="xl" ring />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-bold text-[#FCF1D0]">{currentUser.fullName}</h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#34D399]/15 border border-[#34D399]/30 text-[10px] font-medium text-[#34D399]">
                  <CheckCircle2 className="w-3 h-3" /> Active
                </span>
              </div>
              <p className="font-mono text-xs text-[#FCF1D0]/60">@{currentUser.username}</p>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#010736] hover:bg-[#F87171]/20 border border-[#22396F]/60 hover:border-[#F87171]/40 text-xs font-semibold text-[#FCF1D0]/80 hover:text-[#F87171] transition-all cursor-pointer self-start sm:self-auto"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 text-xs">
          <div className="rounded-xl bg-[#010736]/60 border border-[#22396F]/30 p-3.5">
            <div className="flex items-center gap-1.5 text-[#FCF1D0]/50 mb-1">
              <Mail className="w-3.5 h-3.5 text-[#34D399]" />
              <span>Email Address</span>
            </div>
            <div className="font-mono text-[#FCF1D0]">{currentUser.email}</div>
          </div>

          <div className="rounded-xl bg-[#010736]/60 border border-[#22396F]/30 p-3.5">
            <div className="flex items-center gap-1.5 text-[#FCF1D0]/50 mb-1">
              <Phone className="w-3.5 h-3.5 text-[#34D399]" />
              <span>Mobile Phone</span>
            </div>
            <div className="font-mono text-[#FCF1D0]">{currentUser.phone || 'Not provided'}</div>
          </div>

          <div className="rounded-xl bg-[#010736]/60 border border-[#22396F]/30 p-3.5">
            <div className="flex items-center gap-1.5 text-[#FCF1D0]/50 mb-1">
              <Database className="w-3.5 h-3.5 text-[#34D399]" />
              <span>Database CUID</span>
            </div>
            <div className="font-mono text-[#FCF1D0] truncate">{currentUser.id}</div>
          </div>

          <div className="rounded-xl bg-[#010736]/60 border border-[#22396F]/30 p-3.5">
            <div className="flex items-center gap-1.5 text-[#FCF1D0]/50 mb-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#34D399]" />
              <span>Session Type</span>
            </div>
            <div className="text-[#34D399] font-medium">HttpOnly Cookie (7-day duration)</div>
          </div>
        </div>
      </div>
    </div>
  );
}
