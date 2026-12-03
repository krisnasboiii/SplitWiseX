import type { DashboardSummary, Group, User } from '../types';
import { Avatar } from '../components/ui/Avatar';
import { formatPaise, formatSignedPaise } from '../utils/format';
import { ArrowDownLeft, ArrowUpRight, FolderPlus, Receipt, Sparkles, TrendingUp, Users } from 'lucide-react';

interface HomePageProps {
  currentUser: User;
  groups: Group[];
  summary: DashboardSummary;
  loadingGroups: boolean;
  searchQuery?: string;
  onNavigateToGroups: () => void;
  onSelectGroup: (groupId: string) => void;
  onOpenCreateGroup: () => void;
  onOpenAddExpense: () => void;
}

export function HomePage({
  currentUser,
  groups,
  summary,
  loadingGroups,
  searchQuery = '',
  onNavigateToGroups,
  onSelectGroup,
  onOpenCreateGroup,
  onOpenAddExpense,
}: HomePageProps) {
  const filteredGroups = searchQuery.trim()
    ? groups.filter(
        (g) =>
          g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          g.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : groups;

  const currency = currentUser.currencySymbol || '₹';
  const overallPositive = summary.overallNetBalancePaise > 0;
  const overallNegative = summary.overallNetBalancePaise < 0;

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
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#010736]/70 hover:bg-[#22396F]/50 border border-[#22396F]/60 text-xs font-semibold text-[#FCF1D0] transition-colors active:scale-[0.98] cursor-pointer"
            >
              <FolderPlus className="w-4 h-4 text-[#34D399]" />
              <span>Create Group</span>
            </button>
            <button
              onClick={onOpenAddExpense}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#22396F] hover:bg-[#2c498e] border border-[#22396F] text-xs font-semibold text-[#FCF1D0] shadow-md shadow-[#22396F]/30 transition-colors active:scale-[0.98] cursor-pointer"
            >
              <Receipt className="w-4 h-4 text-[#34D399]" />
              <span>Add Expense</span>
            </button>
          </div>
        </div>
      </div>

      {/* Balance Summary Cards (Backend-Calculated) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#0D1C42] border border-[#22396F]/50 p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs text-[#FCF1D0]/60 mb-2">
            <span>Overall Balance</span>
            <TrendingUp
              className={`w-4 h-4 ${overallNegative ? 'text-[#F87171]' : 'text-[#34D399]'}`}
            />
          </div>
          <div
            className={`font-mono text-2xl font-bold tabular-nums ${
              overallPositive
                ? 'text-[#34D399]'
                : overallNegative
                  ? 'text-[#F87171]'
                  : 'text-[#FCF1D0]'
            }`}
          >
            {formatSignedPaise(summary.overallNetBalancePaise, currency)}
          </div>
          <p className="text-[11px] text-[#FCF1D0]/50 mt-1">
            {overallPositive
              ? 'Net owed to you'
              : overallNegative
                ? 'Net you owe across groups'
                : 'All settled up'}
          </p>
        </div>

        <div className="rounded-2xl bg-[#0D1C42] border border-[#22396F]/50 p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs text-[#FCF1D0]/60 mb-2">
            <span>You are owed</span>
            <ArrowDownLeft className="w-4 h-4 text-[#34D399]" />
          </div>
          <div className="font-mono text-2xl font-bold text-[#34D399] tabular-nums">
            {formatPaise(summary.totalOwedToUserPaise, currency)}
          </div>
          <p className="text-[11px] text-[#FCF1D0]/50 mt-1">Across active groups</p>
        </div>

        <div className="rounded-2xl bg-[#0D1C42] border border-[#22396F]/50 p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs text-[#FCF1D0]/60 mb-2">
            <span>You owe</span>
            <ArrowUpRight className="w-4 h-4 text-[#F87171]" />
          </div>
          <div className="font-mono text-2xl font-bold text-[#F87171] tabular-nums">
            {formatPaise(summary.totalUserOwesPaise, currency)}
          </div>
          <p className="text-[11px] text-[#FCF1D0]/50 mt-1">Across active groups</p>
        </div>
      </div>

      {/* Groups Section */}
      <div className="rounded-2xl bg-[#0D1C42] border border-[#22396F]/50 p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#34D399]" />
            <h2 className="font-display text-base font-bold text-[#FCF1D0]">
              Your Active Groups ({filteredGroups.length})
            </h2>
          </div>
          {groups.length > 0 && (
            <button
              onClick={onNavigateToGroups}
              className="text-xs font-semibold text-[#34D399] hover:underline cursor-pointer"
            >
              View all
            </button>
          )}
        </div>

        {loadingGroups ? (
          <div className="py-8 text-center text-xs text-[#FCF1D0]/50">Loading groups from PostgreSQL...</div>
        ) : filteredGroups.length === 0 ? (
          <div className="text-center py-10 rounded-xl bg-[#010736]/50 border border-dashed border-[#22396F]/40 p-6">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#22396F]/50 flex items-center justify-center text-[#34D399] mb-3">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="font-display text-sm font-semibold text-[#FCF1D0]">
              {searchQuery.trim() ? `No groups matching "${searchQuery}"` : 'No groups created yet'}
            </h3>
            <p className="text-xs text-[#FCF1D0]/60 max-w-sm mx-auto mt-1 mb-4">
              Groups make it effortless to split apartment rent, weekend trips, and dinner bills with friends.
            </p>
            {!searchQuery.trim() && (
              <button
                onClick={onOpenCreateGroup}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#22396F] hover:bg-[#2c498e] text-xs font-semibold text-[#FCF1D0] transition-colors cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5 text-[#34D399]" />
                <span>Create your first group</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredGroups.slice(0, 4).map((g) => {
              const net = g.myNetBalancePaise ?? 0;
              return (
                <div
                  key={g.id}
                  onClick={() => onSelectGroup(g.id)}
                  className="p-4 rounded-xl bg-[#010736]/60 hover:bg-[#22396F]/30 border border-[#22396F]/40 hover:border-[#34D399]/40 transition-colors cursor-pointer group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-[#FCF1D0] group-hover:text-[#34D399] transition-colors truncate">
                        {g.name}
                      </h3>
                      <p className="text-[11px] text-[#FCF1D0]/60 line-clamp-1 mt-0.5">
                        {g.description || 'No description provided'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          net > 0
                            ? 'text-[#34D399]'
                            : net < 0
                              ? 'text-[#F87171]'
                              : 'text-[#FCF1D0]/55'
                        }`}
                      >
                        {net === 0 ? 'Settled' : formatSignedPaise(net, currency)}
                      </span>
                      <p className="text-[10px] font-mono text-[#FCF1D0]/45">
                        {g._count?.expenses || 0} expenses
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-[#22396F]/20 text-[11px]">
                    <div className="flex items-center -space-x-1.5">
                      {g.members?.slice(0, 4).map((m) => (
                        <Avatar key={m.userId} user={m.user} size="xs" ring />
                      ))}
                      {(g._count?.members || 0) > 4 && (
                        <span className="text-[9px] font-mono text-[#FCF1D0]/60 pl-2">
                          +{(g._count?.members || 0) - 4} more
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-[#34D399] group-hover:translate-x-0.5 transition-transform">
                      View Ledger →
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
