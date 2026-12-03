import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, Receipt, Users, X } from 'lucide-react';
import type { Expense, ExpenseCategory, Group, SplitType, User } from '../../types';
import { Avatar } from '../ui/Avatar';
import { formatPaise } from '../../utils/format';
import { previewExpenseSplits, rupeesInputToPaise } from '../../utils/splits';
import { createExpenseApi, updateExpenseApi } from '../../api/expenses.api';

interface AddExpenseModalProps {
  open: boolean;
  groups: Group[];
  initialGroupId?: string;
  initialExpense?: Expense | null;
  currentUser: User;
  onClose: () => void;
  onSaved: (groupId: string) => Promise<void> | void;
}

const CATEGORIES: ExpenseCategory[] = [
  'DINING',
  'STAY',
  'TRANSPORT',
  'GROCERIES',
  'UTILITIES',
  'TICKETS',
  'GENERAL',
];

export function AddExpenseModal({
  open,
  groups,
  initialGroupId,
  initialExpense = null,
  currentUser,
  onClose,
  onSaved,
}: AddExpenseModalProps) {
  const isEditing = Boolean(initialExpense);
  const defaultGroupId = initialExpense?.groupId ?? initialGroupId ?? groups[0]?.id ?? '';

  const [groupId, setGroupId] = useState(defaultGroupId);
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('GENERAL');
  const [paidByUserId, setPaidByUserId] = useState(currentUser.id);
  const [splitType, setSplitType] = useState<SplitType>('EQUAL');
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [unequalInputs, setUnequalInputs] = useState<Record<string, string>>({});
  const [percentInputs, setPercentInputs] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const activeGroup = useMemo(() => groups.find((g) => g.id === groupId), [groups, groupId]);
  const groupMembers = useMemo(
    () => (activeGroup?.members ?? []).map((m) => m.user),
    [activeGroup]
  );

  // Initialize or reset modal form when opened
  useEffect(() => {
    if (!open) return;
    setError(null);
    setSaving(false);

    if (initialExpense) {
      setGroupId(initialExpense.groupId);
      setTitle(initialExpense.title);
      setAmountInput((initialExpense.amountPaise / 100).toFixed(2));
      setCategory(initialExpense.category || 'GENERAL');
      setPaidByUserId(initialExpense.paidByUserId);
      setSplitType(initialExpense.splitType);
      setNotes(initialExpense.notes ?? '');

      const pIds = (initialExpense.splits ?? []).map((s) => s.userId);
      setParticipantIds(pIds);

      const uMap: Record<string, string> = {};
      const pMap: Record<string, string> = {};
      for (const s of initialExpense.splits ?? []) {
        uMap[s.userId] = (s.amountPaise / 100).toFixed(2);
        if (s.percentage != null) {
          pMap[s.userId] = String(s.percentage);
        }
      }
      setUnequalInputs(uMap);
      setPercentInputs(pMap);
      return;
    }

    const targetGroupId = initialGroupId ?? groups[0]?.id ?? '';
    setGroupId(targetGroupId);
    setTitle('');
    setAmountInput('');
    setCategory('GENERAL');
    setPaidByUserId(currentUser.id);
    setSplitType('EQUAL');
    setNotes('');
    setUnequalInputs({});
    setPercentInputs({});

    const targetGroup = groups.find((g) => g.id === targetGroupId);
    setParticipantIds((targetGroup?.members ?? []).map((m) => m.userId));
  }, [open, initialExpense, initialGroupId, groups, currentUser.id]);

  // Keep participants & payer aligned when user switches group in create mode
  const handleGroupChange = (newGroupId: string) => {
    setGroupId(newGroupId);
    const nextGroup = groups.find((g) => g.id === newGroupId);
    const nextIds = (nextGroup?.members ?? []).map((m) => m.userId);
    setParticipantIds(nextIds);
    if (!nextIds.includes(paidByUserId)) {
      setPaidByUserId(nextIds.includes(currentUser.id) ? currentUser.id : nextIds[0] ?? '');
    }
    setUnequalInputs({});
    setPercentInputs({});
  };

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, saving, onClose]);

  const amountPaise = useMemo(() => rupeesInputToPaise(amountInput) ?? 0, [amountInput]);

  const livePreview = useMemo(
    () =>
      previewExpenseSplits({
        amountPaise,
        splitType,
        participantIds,
        unequalInputs,
        percentInputs,
      }),
    [amountPaise, splitType, participantIds, unequalInputs, percentInputs]
  );

  const toggleParticipant = (userId: string) => {
    setParticipantIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const applyEvenPercentages = () => {
    if (participantIds.length === 0) return;
    const count = participantIds.length;
    const baseBps = Math.floor(10000 / count);
    const extraBps = 10000 - baseBps * count;
    const next: Record<string, string> = {};
    participantIds.forEach((uid, idx) => {
      next[uid] = ((baseBps + (idx < extraBps ? 1 : 0)) / 100).toFixed(2);
    });
    setPercentInputs(next);
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!groupId) {
      setError('Please select or create a group first.');
      return;
    }
    if (title.trim().length < 2) {
      setError('Enter an expense title of at least 2 characters.');
      return;
    }
    if (amountPaise <= 0) {
      setError('Enter an amount greater than ₹0.00.');
      return;
    }
    if (!livePreview.valid) {
      setError(livePreview.error || 'Please fix the split breakdown.');
      return;
    }

    const unequalPaiseMap: Record<string, number> = {};
    const percentageMap: Record<string, number> = {};

    if (splitType === 'UNEQUAL') {
      for (const uid of participantIds) {
        unequalPaiseMap[uid] = Math.round((Number(unequalInputs[uid] || 0)) * 100);
      }
    } else if (splitType === 'PERCENTAGE') {
      for (const uid of participantIds) {
        percentageMap[uid] = Number(percentInputs[uid] || 0);
      }
    }

    const payload = {
      title: title.trim(),
      amountPaise,
      paidByUserId,
      splitType,
      category,
      notes: notes.trim() || null,
      participantIds,
      ...(splitType === 'UNEQUAL' ? { unequalPaiseMap } : {}),
      ...(splitType === 'PERCENTAGE' ? { percentageMap } : {}),
    };

    setSaving(true);
    try {
      const res = isEditing && initialExpense
        ? await updateExpenseApi(groupId, initialExpense.id, payload)
        : await createExpenseApi(groupId, payload);

      if (res.success) {
        await onSaved(groupId);
        onClose();
      } else {
        setError(res.error?.message || 'Failed to save expense.');
      }
    } catch (err: any) {
      setError(err.message || 'Network error while saving expense.');
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#010736]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-expense-title"
    >
      <div className="flex max-h-[92dvh] w-full max-w-xl flex-col rounded-t-3xl border border-[#22396F]/70 bg-[#0D1C42] shadow-2xl sm:rounded-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#22396F]/50 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#22396F]/70 text-[#34D399]">
              <Receipt className="h-4 w-4" />
            </div>
            <div>
              <h2 id="add-expense-title" className="font-display text-base font-bold text-[#FCF1D0]">
                {isEditing ? 'Edit Expense' : 'Add Expense'}
              </h2>
              <p className="text-[11px] text-[#FCF1D0]/60">
                Split equally, unequally, or by percentage in ₹ INR
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close expense modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#FCF1D0]/60 transition-colors hover:bg-[#22396F]/40 hover:text-[#FCF1D0] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        {groups.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#22396F]/50 text-[#34D399]">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="font-display text-sm font-bold text-[#FCF1D0]">Create a group first</h3>
            <p className="text-xs text-[#FCF1D0]/60 max-w-xs mx-auto">
              Expenses belong to a group so SplitWiseX knows who to split with.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-[#22396F] px-4 py-2 text-xs font-semibold text-[#FCF1D0] cursor-pointer"
            >
              Got it
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {error && (
                <div className="rounded-xl bg-[#F87171]/15 border border-[#F87171]/35 p-3 text-xs text-[#F87171]">
                  {error}
                </div>
              )}

              {/* Group & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#FCF1D0]/80 mb-1">Group</label>
                  <select
                    value={groupId}
                    disabled={isEditing}
                    onChange={(e) => handleGroupChange(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#010736]/80 border border-[#22396F]/60 text-xs text-[#FCF1D0] focus:border-[#34D399] focus:outline-none disabled:opacity-60"
                  >
                    {groups.map((g) => (
                      <option key={g.id} value={g.id} className="bg-[#0D1C42] text-[#FCF1D0]">
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#FCF1D0]/80 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#010736]/80 border border-[#22396F]/60 text-xs text-[#FCF1D0] focus:border-[#34D399] focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c} className="bg-[#0D1C42] text-[#FCF1D0]">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-[#FCF1D0]/80 mb-1">
                  Expense Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Baga Beach Shack Dinner, Cab from Airport"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#010736]/75 border border-[#22396F]/60 text-xs text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none"
                />
              </div>

              {/* Amount & Payer */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#FCF1D0]/80 mb-1">
                    Amount (₹ INR) *
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-2.5 font-mono text-xs text-[#34D399]">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      inputMode="decimal"
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      placeholder="0.00"
                      required
                      className="w-full pl-8 pr-3.5 py-2.5 rounded-xl bg-[#010736]/75 border border-[#22396F]/60 font-mono text-xs text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#FCF1D0]/80 mb-1">
                    Paid By
                  </label>
                  <select
                    value={paidByUserId}
                    onChange={(e) => setPaidByUserId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#010736]/80 border border-[#22396F]/60 text-xs text-[#FCF1D0] focus:border-[#34D399] focus:outline-none"
                  >
                    {groupMembers.map((m) => (
                      <option key={m.id} value={m.id} className="bg-[#0D1C42] text-[#FCF1D0]">
                        {m.id === currentUser.id ? `${m.fullName} (You)` : m.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Split Mode Switcher */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#FCF1D0]/80">Split Method</label>
                  {splitType === 'PERCENTAGE' && (
                    <button
                      type="button"
                      onClick={applyEvenPercentages}
                      className="text-[11px] font-medium text-[#34D399] hover:underline cursor-pointer"
                    >
                      Distribute evenly
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 rounded-xl bg-[#010736]/80 p-1 border border-[#22396F]/40">
                  {(['EQUAL', 'UNEQUAL', 'PERCENTAGE'] as SplitType[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSplitType(mode)}
                      className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        splitType === mode
                          ? 'bg-[#22396F] text-[#FCF1D0] shadow-sm'
                          : 'text-[#FCF1D0]/60 hover:text-[#FCF1D0]'
                      }`}
                    >
                      {mode === 'EQUAL' ? 'Equal' : mode === 'UNEQUAL' ? 'Unequal (₹)' : 'Percent (%)'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Participants List */}
              <div className="space-y-2 rounded-xl bg-[#010736]/55 border border-[#22396F]/40 p-3">
                <div className="flex items-center justify-between px-1 pb-1">
                  <span className="text-[11px] font-medium text-[#FCF1D0]/65">
                    Split between ({participantIds.length} of {groupMembers.length} members)
                  </span>
                  <button
                    type="button"
                    onClick={() => setParticipantIds(groupMembers.map((m) => m.id))}
                    className="text-[11px] text-[#34D399] hover:underline cursor-pointer"
                  >
                    Select all
                  </button>
                </div>

                {groupMembers.map((member) => {
                  const checked = participantIds.includes(member.id);
                  const previewSplit = livePreview.splits.find((s) => s.userId === member.id);

                  return (
                    <div
                      key={member.id}
                      className={`flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 transition-colors ${
                        checked ? 'bg-[#0D1C42]/90 border border-[#22396F]/50' : 'opacity-60'
                      }`}
                    >
                      <label className="flex min-w-0 flex-1 items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleParticipant(member.id)}
                          className="h-4 w-4 rounded accent-[#34D399] cursor-pointer"
                        />
                        <Avatar user={member} size="xs" />
                        <span className="truncate text-xs font-medium text-[#FCF1D0]">
                          {member.id === currentUser.id ? `${member.fullName} (You)` : member.fullName}
                        </span>
                      </label>

                      {checked && splitType === 'EQUAL' && (
                        <span className="font-mono text-xs font-semibold text-[#FCF1D0] tabular-nums">
                          {amountPaise > 0 && previewSplit ? formatPaise(previewSplit.amountPaise) : '₹0.00'}
                        </span>
                      )}

                      {checked && splitType === 'UNEQUAL' && (
                        <div className="relative w-28">
                          <span className="pointer-events-none absolute left-2.5 top-2 font-mono text-xs text-[#FCF1D0]/50">
                            ₹
                          </span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            aria-label={`Amount for ${member.fullName}`}
                            value={unequalInputs[member.id] ?? ''}
                            onChange={(e) =>
                              setUnequalInputs((prev) => ({ ...prev, [member.id]: e.target.value }))
                            }
                            placeholder="0.00"
                            className="w-full rounded-lg border border-[#22396F]/60 bg-[#010736] py-1.5 pr-2 pl-6 text-right font-mono text-xs text-[#FCF1D0] tabular-nums focus:border-[#34D399] focus:outline-none"
                          />
                        </div>
                      )}

                      {checked && splitType === 'PERCENTAGE' && (
                        <div className="flex items-center gap-2">
                          {amountPaise > 0 && previewSplit && (
                            <span className="hidden sm:inline font-mono text-[11px] text-[#FCF1D0]/60 tabular-nums">
                              {formatPaise(previewSplit.amountPaise)}
                            </span>
                          )}
                          <div className="relative w-24">
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              max="100"
                              aria-label={`Percentage for ${member.fullName}`}
                              value={percentInputs[member.id] ?? ''}
                              onChange={(e) =>
                                setPercentInputs((prev) => ({ ...prev, [member.id]: e.target.value }))
                              }
                              placeholder="0"
                              className="w-full rounded-lg border border-[#22396F]/60 bg-[#010736] py-1.5 pr-6 pl-2 text-right font-mono text-xs text-[#FCF1D0] tabular-nums focus:border-[#34D399] focus:outline-none"
                            />
                            <span className="pointer-events-none absolute right-2 top-2 font-mono text-[11px] text-[#FCF1D0]/50">
                              %
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Live Split Validation Bar */}
              {amountPaise > 0 && (
                <div className="flex items-center justify-between rounded-xl border border-[#22396F]/40 bg-[#010736]/65 px-4 py-2.5 text-xs">
                  <span className="text-[#FCF1D0]/65">
                    Split status ({participantIds.length} selected)
                  </span>
                  {livePreview.valid ? (
                    <span className="font-mono font-semibold text-[#34D399] tabular-nums">
                      Balanced · {formatPaise(amountPaise)}
                    </span>
                  ) : (
                    <span className="font-mono font-semibold text-[#F87171] tabular-nums">
                      {livePreview.error}
                    </span>
                  )}
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-[#FCF1D0]/80 mb-1">
                  Notes <span className="font-normal text-[#FCF1D0]/45">(Optional)</span>
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Receipt items, UPI reference, or bill details..."
                  className="w-full resize-none rounded-xl bg-[#010736]/75 border border-[#22396F]/60 px-3.5 py-2 text-xs text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none"
                />
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="flex items-center justify-end gap-3 border-t border-[#22396F]/50 px-6 py-4">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2.5 rounded-xl bg-[#010736]/70 hover:bg-[#22396F]/40 border border-[#22396F]/50 text-xs font-semibold text-[#FCF1D0] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#34D399] hover:bg-[#2ec28c] active:scale-[0.98] text-[#010736] font-display font-bold text-xs shadow-lg shadow-[#34D399]/20 transition-colors cursor-pointer disabled:opacity-50"
              >
                {saving ? (
                  <span className="w-3.5 h-3.5 border-2 border-[#010736] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>{isEditing ? 'Update Expense' : 'Save Expense'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
