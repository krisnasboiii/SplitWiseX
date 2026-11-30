import React from 'react';
import type { User } from '../types';
import { ArrowDownLeft, ArrowUpRight, FolderPlus, Receipt, Sparkles, TrendingUp, Users } from 'lucide-react';

interface HomePageProps {
  currentUser: User;
  onNavigateToGroups: () => void;
  onOpenCreateGroup: () => void;
  onOpenAddExpense: () => void;
}

export function HomePage({
  currentUser,
  onNavigateToGroups,
  onOpenCreateGroup,
  onOpenAddExpense,
}: HomePageProps) {
  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0D1C42] to-[#22396F]/40 border border-[#22396F]/60 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#34D399]/15 border border-[#34D399]/30 text-xs font-medium text-[#34D399] mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Welcome back
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FCF1D0]">
              Namaste, {currentUser.fullName}!
            </h1>
            <p className="text-xs sm:text-sm text-[#FCF1D0]/65 mt-1">
              Track group expenses, check who owes whom, and settle up with zero confusion.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={onOpenCreateGroup}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#010736]/70 hover:bg-[#22396F]/50 border border-[#22396F]/60 text-xs font-semibold text-[#FCF1D0] transition-all cursor-pointer"
            >
              <FolderPlus className="w-4 h-4 text-[#34D399]" />
              <span>Create Group</span>
            </button>
            <button
              onClick={onOpenAddExpense}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#22396F] hover:bg-[#2c498e] border border-[#22396F] text-xs font-semibold text-[#FCF1D0] shadow-md shadow-[#22396F]/30 transition-all cursor-pointer"
            >
              <Receipt className="w-4 h-4 text-[#34D399]" />
              <span>Add Expense</span>
            </button>
          </div>
        </div>
      </div>

      {/* Total Balance Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Net Balance */}
        <div className="rounded-2xl bg-[#0D1C42] border border-[#22396F]/50 p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs text-[#FCF1D0]/60 mb-2">
            <span>Overall Balance</span>
            <TrendingUp className="w-4 h-4 text-[#34D399]" />
          </div>
          <div className="font-mono text-2xl font-bold text-[#34D399]">
            +₹0.00
          </div>
          <p className="text-[11px] text-[#FCF1D0]/50 mt-1">All settled up</p>
        </div>

        {/* You are owed */}
        <div className="rounded-2xl bg-[#0D1C42] border border-[#22396F]/50 p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs text-[#FCF1D0]/60 mb-2">
            <span>You are owed</span>
            <ArrowDownLeft className="w-4 h-4 text-[#34D399]" />
          </div>
          <div className="font-mono text-2xl font-bold text-[#FCF1D0]">
            ₹0.00
          </div>
          <p className="text-[11px] text-[#FCF1D0]/50 mt-1">From 0 members</p>
        </div>

        {/* You owe */}
        <div className="rounded-2xl bg-[#0D1C42] border border-[#22396F]/50 p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs text-[#FCF1D0]/60 mb-2">
            <span>You owe</span>
            <ArrowUpRight className="w-4 h-4 text-[#F87171]" />
          </div>
          <div className="font-mono text-2xl font-bold text-[#FCF1D0]">
            ₹0.00
          </div>
          <p className="text-[11px] text-[#FCF1D0]/50 mt-1">To 0 members</p>
        </div>
      </div>

      {/* Groups Section Preview */}
      <div className="rounded-2xl bg-[#0D1C42] border border-[#22396F]/50 p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#34D399]" />
            <h2 className="font-display text-base font-bold text-[#FCF1D0]">Your Active Groups</h2>
          </div>
          <button
            onClick={onNavigateToGroups}
            className="text-xs font-semibold text-[#34D399] hover:underline cursor-pointer"
          >
            View all
          </button>
        </div>

        {/* Empty State */}
        <div className="text-center py-10 rounded-xl bg-[#010736]/50 border border-dashed border-[#22396F]/40 p-6">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#22396F]/50 flex items-center justify-center text-[#34D399] mb-3">
            <Users className="w-6 h-6" />
          </div>
          <h3 className="font-display text-sm font-semibold text-[#FCF1D0]">No groups created yet</h3>
          <p className="text-xs text-[#FCF1D0]/60 max-w-sm mx-auto mt-1 mb-4">
            Groups make it effortless to split apartment rent, weekend trips, and dinner bills with friends.
          </p>
          <button
            onClick={onOpenCreateGroup}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#22396F] hover:bg-[#2c498e] text-xs font-semibold text-[#FCF1D0] transition-colors cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5 text-[#34D399]" />
            <span>Create your first group</span>
          </button>
        </div>
      </div>
    </div>
  );
}
