import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Crown,
  Handshake,
  Plus,
  Receipt,
  Settings,
  Trash2,
  Users,
} from 'lucide-react';
import type { DebtTransfer, Expense, GroupDetailsData, Settlement, User } from '../types';
import { deleteGroupApi, getGroupByIdApi } from '../api/groups.api';
import { deleteExpenseApi } from '../api/expenses.api';
import { deleteSettlementApi } from '../api/settlements.api';
import { Avatar, AvatarStack } from '../components/ui/Avatar';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { GroupSettingsModal } from '../components/modals/GroupSettingsModal';
import { ExpenseDetailModal } from '../components/modals/ExpenseDetailModal';
import { SettleUpModal } from '../components/modals/SettleUpModal';
import { formatPaise, formatRelativeDate, formatSignedPaise } from '../utils/format';

interface GroupDetailsPageProps {
  currentUser: User;
  refreshNonce: number;
  onRefreshGroups: () => void;
  onOpenAddExpense: (groupId: string, expenseToEdit?: Expense | null) => void;
}

const METHOD_DISPLAY: Record<string, string> = {
  UPI: 'UPI',
  BANK_TRANSFER: 'Bank Transfer',
  CASH: 'Cash',
  CARD: 'Card',
};

export function GroupDetailsPage({
  currentUser,
  refreshNonce,
  onRefreshGroups,
  onOpenAddExpense,
}: GroupDetailsPageProps) {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();

  const [details, setDetails] = useState<GroupDetailsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
  const [isDeletingExpense, setIsDeletingExpense] = useState(false);

  const [settleModalState, setSettleModalState] = useState<{
    open: boolean;
    prefill?: DebtTransfer | null;
  }>({ open: false });
  const [settlementToDelete, setSettlementToDelete] = useState<Settlement | null>(null);
  const [isDeletingSettlement, setIsDeletingSettlement] = useState(false);

  const fetchGroupDetails = useCallback(async () => {
    if (!groupId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getGroupByIdApi(groupId);
      if (res.success && res.data) {
        setDetails(res.data);
      } else {
        setError(res.error?.message || 'Unable to load group details.');
      }
    } catch (err: any) {
      setError(err.message || 'Network error while fetching group details.');
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    fetchGroupDetails();
  }, [fetchGroupDetails, refreshNonce]);

  const membersUsers = useMemo(() => {
    return (details?.group.members ?? []).map((m) => m.user);
  }, [details]);

  const currentMemberRole = useMemo(() => {
    return details?.group.members?.find((m) => m.userId === currentUser.id)?.role ?? 'MEMBER';
  }, [details, currentUser.id]);

  // Unified chronological ledger combining expenses and settlements
  const ledgerItems = useMemo(() => {
    if (!details) return [];
    const combined: Array<
      | { kind: 'expense'; id: string; createdAt: string; data: Expense }
      | { kind: 'settlement'; id: string; createdAt: string; data: Settlement }
    > = [
      ...details.expenses.map((e) => ({ kind: 'expense' as const, id: e.id, createdAt: e.createdAt, data: e })),
      ...details.settlements.map((s) => ({ kind: 'settlement' as const, id: s.id, createdAt: s.createdAt, data: s })),
    ];
    return combined.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [details]);

  async function handleConfirmDeleteGroup() {
    if (!details) return;
    setIsDeleting(true);
    try {
      const res = await deleteGroupApi(details.group.id);
      if (res.success) {
        setDeleteDialogOpen(false);
        setSettingsOpen(false);
        onRefreshGroups();
        navigate('/groups');
      }
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleConfirmDeleteExpense() {
    if (!details || !expenseToDelete) return;
    setIsDeletingExpense(true);
    try {
      const res = await deleteExpenseApi(details.group.id, expenseToDelete.id);
      if (res.success) {
        setExpenseToDelete(null);
        setSelectedExpense(null);
        await fetchGroupDetails();
        onRefreshGroups();
      }
    } finally {
      setIsDeletingExpense(false);
    }
  }

  async function handleConfirmDeleteSettlement() {
    if (!details || !settlementToDelete) return;
    setIsDeletingSettlement(true);
    try {
      const res = await deleteSettlementApi(details.group.id, settlementToDelete.id);
      if (res.success) {
        setSettlementToDelete(null);
        await fetchGroupDetails();
        onRefreshGroups();
      }
    } finally {
      setIsDeletingSettlement(false);
    }
  }

  function formatMemberName(userId: string, fallback?: string) {
    if (userId === currentUser.id) return 'You';
    return fallback || 'Member';
  }

  if (loading && !details) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-36 rounded-lg bg-[#0D1C42] animate-pulse" />
        <div className="h-32 rounded-2xl bg-[#0D1C42] border border-[#22396F]/40 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="h-56 rounded-2xl bg-[#0D1C42] border border-[#22396F]/40 lg:col-span-7 animate-pulse" />
          <div className="h-56 rounded-2xl bg-[#0D1C42] border border-[#22396F]/40 lg:col-span-5 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !details) {
    return (
      <div className="rounded-2xl bg-[#0D1C42] border border-[#F87171]/35 p-8 text-center shadow-xl max-w-lg mx-auto mt-8">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F87171]/15 text-[#F87171]">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="font-display text-lg font-bold text-[#FCF1D0]">Unable to Open Group</h2>
        <p className="mt-1.5 text-xs text-[#FCF1D0]/65">{error || 'Group not found.'}</p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/groups')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#010736]/80 border border-[#22396F]/60 px-4 py-2 text-xs font-semibold text-[#FCF1D0] hover:bg-[#22396F]/40 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Groups
          </button>
          <button
            type="button"
            onClick={fetchGroupDetails}
            className="rounded-xl bg-[#22396F] px-4 py-2 text-xs font-semibold text-[#FCF1D0] hover:bg-[#2c498e] cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const currency = currentUser.currencySymbol || '₹';
  const { group, summary, memberBalances, simplifiedDebts } = details;
  const myBalance = summary.myBalance;

  return (
    <div className="space-y-7">
      {/* Top Breadcrumb + Header */}
      <header className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/groups')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg px-2 py-1.5 -ml-2 text-sm font-medium text-[#FCF1D0]/70 transition-colors hover:bg-[#0D1C42] hover:text-[#FCF1D0] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Groups</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Group settings"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#FCF1D0]/12 bg-[#0D1C42] px-3.5 py-2 text-xs font-medium text-[#FCF1D0]/85 transition-colors hover:bg-[#22396F]/50 hover:text-[#FCF1D0] active:scale-[0.98] whitespace-nowrap cursor-pointer"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
            <span>Group Settings</span>
          </button>
        </div>

        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#FCF1D0] sm:text-3xl">
              {group.name}
            </h1>
            {group.description && (
              <p className="mt-1.5 max-w-2xl text-sm text-[#FCF1D0]/65">{group.description}</p>
            )}
            <div className="mt-3.5 flex flex-wrap items-center gap-3">
              <AvatarStack users={membersUsers} max={5} size="sm" />
              <span className="text-xs text-[#FCF1D0]/60">
                {membersUsers
                  .map((m) => (m.id === currentUser.id ? 'You' : m.fullName.split(' ')[0]))
                  .join(', ')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAddExpense(group.id)}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#22396F] px-5 py-2.5 text-sm font-semibold text-[#FCF1D0] border border-[#FCF1D0]/15 transition-colors hover:bg-[#2c498e] active:scale-[0.98] whitespace-nowrap sm:flex-initial cursor-pointer"
            >
              <Plus className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
              <span>Add Expense</span>
            </button>
            <button
              type="button"
              onClick={() => setSettleModalState({ open: true, prefill: simplifiedDebts[0] ?? null })}
              disabled={simplifiedDebts.length === 0}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#FCF1D0]/12 bg-[#0D1C42] px-5 py-2.5 text-sm font-semibold text-[#FCF1D0] transition-colors hover:bg-[#22396F]/50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap sm:flex-initial cursor-pointer"
            >
              <Handshake className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
              <span>Settle Up</span>
            </button>
          </div>
        </div>
      </header>

      {/* Group Financial Overview Strip */}
      <section
        aria-label="Group financial overview"
        className="rounded-2xl border border-[#FCF1D0]/10 bg-[#0D1C42] p-5 sm:p-6 shadow-xl"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-[#FCF1D0]/10">
          <div className="sm:pr-6">
            <p className="text-xs font-medium text-[#FCF1D0]/60">Total group expenses</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-[#FCF1D0] tabular-nums">
              {formatPaise(summary.totalGroupExpensesPaise, currency)}
            </p>
            <p className="mt-1 text-xs text-[#FCF1D0]/50">
              {summary.expenseCount} {summary.expenseCount === 1 ? 'expense' : 'expenses'} ·{' '}
              {summary.settlementCount} {summary.settlementCount === 1 ? 'settlement' : 'settlements'}
            </p>
          </div>

          <div className="border-t border-[#FCF1D0]/10 pt-4 sm:border-t-0 sm:px-6 sm:pt-0">
            <p className="text-xs font-medium text-[#FCF1D0]/60">Your total paid</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-[#FCF1D0] tabular-nums">
              {formatPaise(myBalance.totalPaidPaise, currency)}
            </p>
            <p className="mt-1 text-xs text-[#FCF1D0]/50">
              Your share:{' '}
              <span className="font-mono tabular-nums">{formatPaise(myBalance.totalSharePaise, currency)}</span>
            </p>
          </div>

          <div className="border-t border-[#FCF1D0]/10 pt-4 sm:border-t-0 sm:pl-6 sm:pt-0">
            <p className="text-xs font-medium text-[#FCF1D0]/60">Your net balance</p>
            <p
              className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
                myBalance.netBalancePaise > 0
                  ? 'text-[#34D399]'
                  : myBalance.netBalancePaise < 0
                    ? 'text-[#F87171]'
                    : 'text-[#FCF1D0]'
              }`}
            >
              {formatSignedPaise(myBalance.netBalancePaise, currency)}
            </p>
            <p className="mt-1 text-xs text-[#FCF1D0]/50">
              {myBalance.netBalancePaise > 0
                ? 'You are owed overall'
                : myBalance.netBalancePaise < 0
                  ? 'You owe overall'
                  : 'All settled up in this group'}
            </p>
          </div>
        </div>
      </section>

      {/* Two-Column Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          aria-label="Who owes whom"
          className="rounded-2xl border border-[#FCF1D0]/10 bg-[#0D1C42] p-5 sm:p-6 lg:col-span-7 shadow-xl"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#FCF1D0]">Who owes whom</h2>
              <p className="mt-0.5 text-xs text-[#FCF1D0]/55">
                Backend-simplified transfers to settle all balances
              </p>
            </div>
            {simplifiedDebts.length > 0 && (
              <span className="rounded-full bg-[#22396F]/70 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#FCF1D0]/80">
                {simplifiedDebts.length} {simplifiedDebts.length === 1 ? 'transfer' : 'transfers'}
              </span>
            )}
          </div>

          {simplifiedDebts.length === 0 ? (
            <div className="mt-5 flex items-center gap-3 rounded-xl border border-[#34D399]/25 bg-[#34D399]/10 p-4">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#34D399]" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-[#FCF1D0]">
                  Everyone in this group is completely settled up.
                </p>
                <p className="text-xs text-[#FCF1D0]/60">No pending payments remaining.</p>
              </div>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-[#FCF1D0]/10">
              {simplifiedDebts.map((debt) => {
                const isUserDebtor = debt.fromUserId === currentUser.id;
                const isUserCreditor = debt.toUserId === currentUser.id;
                const fromName = formatMemberName(debt.fromUserId, debt.fromUser?.fullName);
                const toName = formatMemberName(debt.toUserId, debt.toUser?.fullName);

                return (
                  <li
                    key={`${debt.fromUserId}-${debt.toUserId}`}
                    className="flex flex-col gap-3 py-3.5 first:pt-1 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar user={debt.fromUser} size="sm" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-sm">
                          <span className="font-semibold text-[#FCF1D0]">{fromName}</span>
                          <span className="text-[#FCF1D0]/55">owes</span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#FCF1D0]/45" aria-hidden="true" />
                          <span className="font-semibold text-[#FCF1D0]">{toName}</span>
                        </div>
                        <p className="text-xs text-[#FCF1D0]/50">
                          {isUserDebtor
                            ? 'Your pending payment'
                            : isUserCreditor
                              ? 'Owed directly to you'
                              : 'Direct peer transfer'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <span
                        className={`font-mono text-sm font-semibold tabular-nums ${
                          isUserDebtor
                            ? 'text-[#F87171]'
                            : isUserCreditor
                              ? 'text-[#34D399]'
                              : 'text-[#FCF1D0]'
                        }`}
                      >
                        {formatPaise(debt.amountPaise, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSettleModalState({ open: true, prefill: debt })}
                        className="min-h-[36px] rounded-lg border border-[#FCF1D0]/15 bg-[#22396F] px-3 py-1.5 text-xs font-semibold text-[#FCF1D0] transition-colors hover:bg-[#2c498e] active:scale-[0.98] whitespace-nowrap cursor-pointer"
                      >
                        Settle
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section
          aria-label="Who paid what"
          className="rounded-2xl border border-[#FCF1D0]/10 bg-[#0D1C42] p-5 sm:p-6 lg:col-span-5 shadow-xl"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-[#FCF1D0]">Who paid what</h2>
              <p className="mt-0.5 text-xs text-[#FCF1D0]/55">
                Member contributions and net standing ({memberBalances.length} members)
              </p>
            </div>
            <Users className="h-4 w-4 text-[#34D399]" />
          </div>

          <ul className="mt-4 divide-y divide-[#FCF1D0]/10">
            {[...memberBalances]
              .sort((a, b) => b.totalPaidPaise - a.totalPaidPaise)
              .map((entry) => {
                const isPositive = entry.netBalancePaise > 0;
                const isNegative = entry.netBalancePaise < 0;

                return (
                  <li
                    key={entry.userId}
                    className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar user={entry.user} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-medium text-[#FCF1D0]">
                            {entry.userId === currentUser.id
                              ? `${entry.user?.fullName ?? 'You'} (You)`
                              : entry.user?.fullName ?? 'Member'}
                          </p>
                          {entry.role === 'ADMIN' && (
                            <span title="Group Admin" className="inline-flex shrink-0">
                              <Crown className="h-3 w-3 text-[#34D399]" aria-label="Group Admin" />
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-[11px] text-[#FCF1D0]/55 tabular-nums">
                          Paid {formatPaise(entry.totalPaidPaise, currency)} · Share{' '}
                          {formatPaise(entry.totalSharePaise, currency)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${
                        isPositive
                          ? 'text-[#34D399]'
                          : isNegative
                            ? 'text-[#F87171]'
                            : 'text-[#FCF1D0]/55'
                      }`}
                    >
                      {entry.netBalancePaise === 0
                        ? 'Settled'
                        : formatSignedPaise(entry.netBalancePaise, currency)}
                    </span>
                  </li>
                );
              })}
          </ul>
        </section>
      </div>

      {/* Expense & Settlement History Ledger */}
      <section aria-label="Expense and settlement history" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#FCF1D0]">
              Expense & settlement history
            </h2>
            <p className="mt-0.5 text-xs text-[#FCF1D0]/55">
              Click any expense to inspect splits, edit, or delete
            </p>
          </div>
          <span className="font-mono text-xs text-[#FCF1D0]/55">
            {ledgerItems.length} {ledgerItems.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {ledgerItems.length === 0 ? (
          <div className="rounded-2xl border border-[#FCF1D0]/10 bg-[#0D1C42] p-10 text-center shadow-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#22396F]/55 text-[#34D399]">
              <Receipt className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-3 font-display text-base font-semibold text-[#FCF1D0]">
              No expenses recorded yet
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-xs text-[#FCF1D0]/60">
              Add your first bill to split costs across {group.members?.length ?? 0} members and watch balances update live.
            </p>
            <button
              type="button"
              onClick={() => onOpenAddExpense(group.id)}
              className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#22396F] px-4 py-2 text-xs font-semibold text-[#FCF1D0] transition-colors hover:bg-[#2c498e] active:scale-[0.98] cursor-pointer"
            >
              <Plus className="h-4 w-4 text-[#34D399]" />
              <span>Add First Expense</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#FCF1D0]/10 rounded-2xl border border-[#FCF1D0]/10 bg-[#0D1C42] shadow-xl overflow-hidden">
            {ledgerItems.map((item) => {
              if (item.kind === 'settlement') {
                const s = item.data;
                const fromName = formatMemberName(s.fromUserId, s.fromUser?.fullName);
                const toName = formatMemberName(s.toUserId, s.toUser?.fullName);
                const canDeleteSettlement =
                  currentMemberRole === 'ADMIN' ||
                  s.fromUserId === currentUser.id ||
                  s.toUserId === currentUser.id;

                return (
                  <div
                    key={`s-${s.id}`}
                    className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#34D399]/15 text-[#34D399]">
                        <Handshake className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#FCF1D0]">
                          <span className="font-semibold">{fromName}</span> settled with{' '}
                          <span className="font-semibold">{toName}</span>
                        </p>
                        <p className="mt-0.5 text-xs text-[#FCF1D0]/55">
                          {METHOD_DISPLAY[s.method] || s.method} · {formatRelativeDate(s.createdAt)}
                          {s.note ? ` · ${s.note}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="text-[11px] font-medium text-[#34D399]/85">Settled</p>
                        <p className="font-mono text-sm font-semibold text-[#34D399] tabular-nums">
                          {formatPaise(s.amountPaise, currency)}
                        </p>
                      </div>
                      {canDeleteSettlement && (
                        <button
                          type="button"
                          onClick={() => setSettlementToDelete(s)}
                          title="Remove settlement record"
                          aria-label="Remove settlement record"
                          className="p-1.5 rounded-lg text-[#FCF1D0]/30 hover:text-[#F87171] hover:bg-[#F87171]/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              }

              const exp = item.data;
              const paidByMe = exp.paidByUserId === currentUser.id;
              const mySharePaise =
                exp.splits?.find((sp) => sp.userId === currentUser.id)?.amountPaise ?? 0;
              const myDeltaPaise = (paidByMe ? exp.amountPaise : 0) - mySharePaise;
              const payerLabel = formatMemberName(exp.paidByUserId, exp.paidBy?.fullName);

              return (
                <button
                  key={`e-${exp.id}`}
                  type="button"
                  onClick={() => setSelectedExpense(exp)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-[#22396F]/30 sm:px-6 cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <Avatar user={exp.paidBy} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-display text-sm font-semibold text-[#FCF1D0] sm:text-base">
                          {exp.title}
                        </p>
                        <span className="hidden sm:inline-block rounded bg-[#010736]/70 border border-[#22396F]/50 px-1.5 py-0.5 text-[10px] font-medium text-[#FCF1D0]/65">
                          {exp.category}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#FCF1D0]/65">
                        Paid by {payerLabel}{' '}
                        <span className="font-mono tabular-nums text-[#FCF1D0]/85">
                          {formatPaise(exp.amountPaise, currency)}
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-[#FCF1D0]/45">
                        {exp.splitType} split · {exp.splits?.length ?? 0} people ·{' '}
                        {formatRelativeDate(exp.createdAt)}
                        {exp.notes ? ` · ${exp.notes}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    {myDeltaPaise > 0 ? (
                      <>
                        <p className="text-[11px] font-medium text-[#34D399]/85">you lent</p>
                        <p className="font-mono text-sm font-semibold text-[#34D399] tabular-nums sm:text-base">
                          +{formatPaise(myDeltaPaise, currency)}
                        </p>
                      </>
                    ) : myDeltaPaise < 0 ? (
                      <>
                        <p className="text-[11px] font-medium text-[#F87171]/85">you borrowed</p>
                        <p className="font-mono text-sm font-semibold text-[#F87171] tabular-nums sm:text-base">
                          -{formatPaise(Math.abs(myDeltaPaise), currency)}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-[11px] text-[#FCF1D0]/45">share</p>
                        <p className="text-xs font-medium text-[#FCF1D0]/60">Settled</p>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Settle Up Modal */}
      <SettleUpModal
        open={settleModalState.open}
        group={group}
        currentUser={currentUser}
        simplifiedDebts={simplifiedDebts}
        prefill={settleModalState.prefill}
        onClose={() => setSettleModalState({ open: false })}
        onSettled={async () => {
          await fetchGroupDetails();
          onRefreshGroups();
        }}
      />

      {/* Group Settings Modal */}
      <GroupSettingsModal
        open={settingsOpen}
        group={group}
        currentUser={currentUser}
        memberBalances={memberBalances}
        onClose={() => setSettingsOpen(false)}
        onUpdated={async () => {
          await fetchGroupDetails();
          onRefreshGroups();
        }}
        onRequestDeleteGroup={() => setDeleteDialogOpen(true)}
      />

      {/* Expense Breakdown Modal */}
      <ExpenseDetailModal
        expense={selectedExpense}
        currentUser={currentUser}
        canManage={
          Boolean(selectedExpense) &&
          (currentMemberRole === 'ADMIN' || selectedExpense?.paidByUserId === currentUser.id)
        }
        onClose={() => setSelectedExpense(null)}
        onEdit={(exp) => {
          setSelectedExpense(null);
          onOpenAddExpense(group.id, exp);
        }}
        onRequestDelete={(exp) => setExpenseToDelete(exp)}
      />

      {/* Delete Settlement Confirmation */}
      <ConfirmDialog
        open={Boolean(settlementToDelete)}
        title="Remove settlement record?"
        description="Removing this settlement will restore the corresponding balance between members in this group."
        confirmLabel="Remove Settlement"
        isDestructive
        isProcessing={isDeletingSettlement}
        onConfirm={handleConfirmDeleteSettlement}
        onClose={() => setSettlementToDelete(null)}
      />

      {/* Delete Expense Confirmation */}
      <ConfirmDialog
        open={Boolean(expenseToDelete)}
        title={`Delete expense "${expenseToDelete?.title}"?`}
        description="Deleting this expense will remove its split records and recalculate all group balances immediately."
        confirmLabel="Delete Expense"
        isDestructive
        isProcessing={isDeletingExpense}
        onConfirm={handleConfirmDeleteExpense}
        onClose={() => setExpenseToDelete(null)}
      />

      {/* Delete Group Confirmation */}
      <ConfirmDialog
        open={deleteDialogOpen}
        title={`Delete group "${group.name}"?`}
        description="This will permanently delete the group, all its expenses, splits, and activity logs from PostgreSQL. This cannot be undone."
        confirmLabel="Delete Group"
        isDestructive
        isProcessing={isDeleting}
        onConfirm={handleConfirmDeleteGroup}
        onClose={() => setDeleteDialogOpen(false)}
      />
    </div>
  );
}
