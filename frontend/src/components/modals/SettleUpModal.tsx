import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Handshake,
  Smartphone,
  X,
} from 'lucide-react';
import type { DebtTransfer, Group, SettlementMethod, User } from '../../types';
import { Avatar } from '../ui/Avatar';
import { formatPaise } from '../../utils/format';
import { rupeesInputToPaise } from '../../utils/splits';
import { createSettlementApi } from '../../api/settlements.api';

interface SettleUpModalProps {
  open: boolean;
  group: Group;
  currentUser: User;
  simplifiedDebts: DebtTransfer[];
  prefill?: DebtTransfer | null;
  onClose: () => void;
  onSettled: () => Promise<void> | void;
}

const METHODS: { id: SettlementMethod; label: string; detail: string; icon: typeof Smartphone }[] = [
  { id: 'UPI', label: 'Instant UPI', detail: 'GPay / PhonePe / BHIM', icon: Smartphone },
  { id: 'BANK_TRANSFER', label: 'Bank Transfer', detail: 'IMPS / NEFT / RTGS', icon: Building2 },
  { id: 'CASH', label: 'Cash', detail: 'Handed in person', icon: Banknote },
  { id: 'CARD', label: 'Card', detail: 'Debit / Credit card', icon: CreditCard },
];

export function SettleUpModal({
  open,
  group,
  currentUser,
  simplifiedDebts,
  prefill = null,
  onClose,
  onSettled,
}: SettleUpModalProps) {
  const members = useMemo(() => (group.members ?? []).map((m) => m.user), [group.members]);
  const usersById = useMemo(
    () => Object.fromEntries(members.map((u) => [u.id, u])),
    [members]
  );

  const [fromUserId, setFromUserId] = useState('');
  const [toUserId, setToUserId] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [method, setMethod] = useState<SettlementMethod>('UPI');
  const [note, setNote] = useState('');
  const [step, setStep] = useState<'form' | 'confirm' | 'success'>('form');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;

    const initialTransfer = prefill ?? simplifiedDebts[0] ?? null;
    const defaultFrom = initialTransfer?.fromUserId ?? members[0]?.id ?? currentUser.id;
    const defaultTo =
      initialTransfer?.toUserId ??
      members.find((m) => m.id !== defaultFrom)?.id ??
      currentUser.id;

    setFromUserId(defaultFrom);
    setToUserId(defaultTo);
    setAmountInput(initialTransfer ? (initialTransfer.amountPaise / 100).toFixed(2) : '');
    setMethod('UPI');
    setNote('');
    setStep('form');
    setError(null);
    setSubmitting(false);
  }, [open, prefill, simplifiedDebts, members, currentUser.id]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const amountPaise = rupeesInputToPaise(amountInput) ?? 0;
  const fromUser = usersById[fromUserId];
  const toUser = usersById[toUserId];
  const activeMethodObj = METHODS.find((m) => m.id === method) ?? METHODS[0];

  function applyQuickTransfer(debt: DebtTransfer) {
    setError(null);
    setFromUserId(debt.fromUserId);
    setToUserId(debt.toUserId);
    setAmountInput((debt.amountPaise / 100).toFixed(2));
  }

  function handleReview(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!fromUserId || !toUserId || fromUserId === toUserId) {
      setError('Select two different group members for this settlement.');
      return;
    }
    if (amountPaise <= 0) {
      setError('Enter a settlement amount greater than ₹0.00.');
      return;
    }

    setStep('confirm');
  }

  async function handleConfirmSettlement() {
    setError(null);
    setSubmitting(true);
    try {
      const res = await createSettlementApi(group.id, {
        fromUserId,
        toUserId,
        amountPaise,
        method,
        note: note.trim() || null,
      });

      if (res.success) {
        await onSettled();
        setStep('success');
      } else {
        setError(res.error?.message || 'Unable to record settlement.');
        setStep('form');
      }
    } catch (err: any) {
      setError(err.message || 'Network error while recording settlement.');
      setStep('form');
    } finally {
      setSubmitting(false);
    }
  }

  const formatUserLabel = (u?: User) => {
    if (!u) return 'Member';
    return u.id === currentUser.id ? 'You' : u.fullName;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#010736]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settle-up-title"
    >
      <div className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-3xl border border-[#22396F]/70 bg-[#0D1C42] shadow-2xl sm:rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#22396F]/50 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#22396F] text-[#34D399]">
              <Handshake className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 id="settle-up-title" className="font-display text-base font-bold text-[#FCF1D0]">
                Settle Up
              </h2>
              <p className="text-[11px] text-[#FCF1D0]/60">{group.name}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close settle up modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#FCF1D0]/60 transition-colors hover:bg-[#22396F]/40 hover:text-[#FCF1D0] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step 1: Settlement Form */}
        {step === 'form' && (
          <form onSubmit={handleReview} className="flex-1 overflow-y-auto p-6 space-y-4">
            {error && (
              <div className="rounded-xl bg-[#F87171]/15 border border-[#F87171]/35 p-3 text-xs text-[#F87171]">
                {error}
              </div>
            )}

            {/* Quick-select suggested transfers */}
            {simplifiedDebts.length > 0 && (
              <div>
                <p className="text-[11px] font-medium text-[#FCF1D0]/60 mb-1.5">
                  Suggested balances to settle
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {simplifiedDebts.map((d) => {
                    const active =
                      d.fromUserId === fromUserId &&
                      d.toUserId === toUserId &&
                      amountPaise === d.amountPaise;
                    return (
                      <button
                        key={`${d.fromUserId}-${d.toUserId}`}
                        type="button"
                        onClick={() => applyQuickTransfer(d)}
                        className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-[#34D399]/60 bg-[#34D399]/15 text-[#34D399]'
                            : 'border-[#22396F]/60 bg-[#010736]/60 text-[#FCF1D0]/75 hover:border-[#34D399]/40'
                        }`}
                      >
                        {formatUserLabel(d.fromUser ?? undefined)} →{' '}
                        {formatUserLabel(d.toUser ?? undefined)} ({formatPaise(d.amountPaise)})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Payer -> Receiver Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#FCF1D0]/80 mb-1">
                  Paid By
                </label>
                <select
                  value={fromUserId}
                  onChange={(e) => setFromUserId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#010736]/80 border border-[#22396F]/60 text-xs text-[#FCF1D0] focus:border-[#34D399] focus:outline-none"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id} className="bg-[#0D1C42] text-[#FCF1D0]">
                      {m.id === currentUser.id ? `${m.fullName} (You)` : m.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#FCF1D0]/80 mb-1">
                  Paid To
                </label>
                <select
                  value={toUserId}
                  onChange={(e) => setToUserId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#010736]/80 border border-[#22396F]/60 text-xs text-[#FCF1D0] focus:border-[#34D399] focus:outline-none"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id} className="bg-[#0D1C42] text-[#FCF1D0]">
                      {m.id === currentUser.id ? `${m.fullName} (You)` : m.fullName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Visual Transfer Strip */}
            {fromUser && toUser && fromUserId !== toUserId && (
              <div className="flex items-center justify-center gap-3 rounded-xl bg-[#010736]/60 border border-[#22396F]/40 py-2.5 px-4 text-xs">
                <div className="flex items-center gap-2">
                  <Avatar user={fromUser} size="xs" />
                  <span className="font-semibold text-[#FCF1D0]">{formatUserLabel(fromUser)}</span>
                </div>
                <ArrowRight className="h-4 w-4 text-[#34D399]" />
                <div className="flex items-center gap-2">
                  <Avatar user={toUser} size="xs" />
                  <span className="font-semibold text-[#FCF1D0]">{formatUserLabel(toUser)}</span>
                </div>
              </div>
            )}

            {/* Amount */}
            <div>
              <label className="block text-xs font-semibold text-[#FCF1D0]/80 mb-1">
                Settlement Amount (₹ INR) *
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
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-xl bg-[#010736]/75 border border-[#22396F]/60 font-mono text-sm font-semibold text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none tabular-nums"
                />
              </div>
            </div>

            {/* Indian Payment Method */}
            <div>
              <label className="block text-xs font-semibold text-[#FCF1D0]/80 mb-1.5">
                Payment Method
              </label>
              <div className="grid grid-cols-2 gap-2">
                {METHODS.map((m) => {
                  const Icon = m.icon;
                  const active = method === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMethod(m.id)}
                      className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#34D399]/60 bg-[#22396F]/70 text-[#FCF1D0]'
                          : 'border-[#22396F]/50 bg-[#010736]/55 text-[#FCF1D0]/70 hover:bg-[#22396F]/25'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 mt-0.5 ${active ? 'text-[#34D399]' : 'text-[#FCF1D0]/50'}`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#FCF1D0]">{m.label}</div>
                        <div className="text-[10px] text-[#FCF1D0]/50 truncate">{m.detail}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Note */}
            <div>
              <label className="block text-xs font-semibold text-[#FCF1D0]/80 mb-1">
                Note / Reference <span className="font-normal text-[#FCF1D0]/45">(Optional)</span>
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. GPay UPI Ref #4021, Cash handed at dinner"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#010736]/75 border border-[#22396F]/60 text-xs text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-[#22396F]/40 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-[#010736]/70 hover:bg-[#22396F]/40 border border-[#22396F]/50 text-xs font-semibold text-[#FCF1D0] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#22396F] hover:bg-[#2c498e] active:scale-[0.98] text-xs font-semibold text-[#FCF1D0] border border-[#FCF1D0]/15 transition-colors cursor-pointer"
              >
                Review Settlement
              </button>
            </div>
          </form>
        )}

        {/* Step 2: Explicit Confirmation */}
        {step === 'confirm' && (
          <div className="space-y-5 p-6">
            <div className="rounded-2xl border border-[#22396F]/60 bg-[#010736]/80 p-5 text-center">
              <p className="text-xs font-medium text-[#FCF1D0]/60">Confirm settlement record</p>
              <p className="mt-2 font-mono text-3xl font-bold text-[#34D399] tabular-nums">
                {formatPaise(amountPaise)}
              </p>
              <p className="mt-2 text-sm text-[#FCF1D0]/85">
                <span className="font-semibold text-[#FCF1D0]">{formatUserLabel(fromUser)}</span>{' '}
                paid{' '}
                <span className="font-semibold text-[#FCF1D0]">
                  {toUser?.id === currentUser.id ? 'you' : toUser?.fullName}
                </span>
              </p>
              <p className="mt-1 text-xs text-[#FCF1D0]/55">
                Via {activeMethodObj.label} · {group.name}
                {note ? ` · "${note}"` : ''}
              </p>
            </div>

            <p className="text-xs leading-relaxed text-[#FCF1D0]/60">
              This records the completed payment in your SplitWiseX ledger and recalculates group balances immediately (no external payment gateway is charged).
            </p>

            <div className="flex items-center justify-end gap-3 border-t border-[#22396F]/40 pt-4">
              <button
                type="button"
                onClick={() => setStep('form')}
                disabled={submitting}
                className="px-4 py-2.5 rounded-xl bg-[#010736]/70 hover:bg-[#22396F]/40 border border-[#22396F]/50 text-xs font-semibold text-[#FCF1D0] transition-colors cursor-pointer"
              >
                Edit Details
              </button>
              <button
                type="button"
                onClick={handleConfirmSettlement}
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#34D399] hover:bg-[#2ec28c] active:scale-[0.98] text-[#010736] font-display font-bold text-xs shadow-lg shadow-[#34D399]/20 transition-colors cursor-pointer disabled:opacity-50"
              >
                {submitting && (
                  <span className="w-3.5 h-3.5 border-2 border-[#010736] border-t-transparent rounded-full animate-spin" />
                )}
                <span>{submitting ? 'Recording...' : 'Confirm Settlement'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Success */}
        {step === 'success' && (
          <div className="p-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#34D399]/15 text-[#34D399]">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-xl font-bold text-[#FCF1D0]">Payment Settled</h3>
            <p className="mt-1.5 text-sm text-[#FCF1D0]/70">
              <span className="font-mono font-semibold text-[#34D399] tabular-nums">
                {formatPaise(amountPaise)}
              </span>{' '}
              from <span className="font-medium text-[#FCF1D0]">{formatUserLabel(fromUser)}</span> to{' '}
              <span className="font-medium text-[#FCF1D0]">
                {toUser?.id === currentUser.id ? 'you' : toUser?.fullName}
              </span>{' '}
              recorded via {activeMethodObj.label}.
            </p>

            <div className="mt-6 rounded-xl border border-[#22396F]/40 bg-[#010736]/75 px-4 py-3 text-xs text-[#FCF1D0]/60">
              Group balances in <span className="font-medium text-[#FCF1D0]">{group.name}</span> have been updated.
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-6 w-full rounded-xl bg-[#22396F] px-5 py-3 text-xs font-semibold text-[#FCF1D0] border border-[#FCF1D0]/15 transition-colors hover:bg-[#2c498e] cursor-pointer"
            >
              Back to Group
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
