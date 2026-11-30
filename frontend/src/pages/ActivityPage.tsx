import React from 'react';
import { Activity, Clock } from 'lucide-react';

export function ActivityPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#FCF1D0]">
          Activity Feed
        </h1>
        <p className="text-xs text-[#FCF1D0]/60 mt-1">
          Recent transactions, settlements, and group invites across your account.
        </p>
      </div>

      <div className="rounded-2xl bg-[#0D1C42] border border-[#22396F]/50 p-12 text-center shadow-xl">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#010736] border border-[#22396F]/60 flex items-center justify-center text-[#34D399] mb-4">
          <Activity className="w-7 h-7" />
        </div>
        <h2 className="font-display text-lg font-bold text-[#FCF1D0]">No recent activity</h2>
        <p className="text-xs text-[#FCF1D0]/60 max-w-md mx-auto mt-2 leading-relaxed">
          Every time an expense is split or a settlement is recorded, an audit event will be logged here chronologically.
        </p>
      </div>
    </div>
  );
}
