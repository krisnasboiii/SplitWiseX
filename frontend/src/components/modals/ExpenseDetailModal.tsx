import { useEffect } from 'react';
import type { Expense, User } from '../../types';
import { Avatar } from '../ui/Avatar';
import { formatPaise, formatRelativeDate } from '../../utils/format';
import { Calendar, Pencil, Receipt, Tag, Trash2, X } from 'lucide-react';

interface ExpenseDetailModalProps {
  expense: Expense | null;
  currentUser: User;
  canManage?: boolean;
  onClose: () => void;
  onEdit?: (expense: Expense) => void;
  onRequestDelete?: (expense: Expense) => void;
}

export function ExpenseDetailModal({
  expense,
  currentUser,
  canManage = false,
  onClose,
  onEdit,
  onRequestDelete,
}: ExpenseDetailModalProps) {
  useEffect(() => {
    if (!expense) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [expense, onClose]);

  if (!expense) return null;

  const currency = currentUser.currencySymbol || '₹';
  const payerName =
    expense.paidByUserId === currentUser.id ? 'You' : expense.paidBy?.fullName ?? 'Member';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#010736]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-detail-title"
    >
      <div className="flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-3xl border border-[#22396F]/70 bg-[#0D1C42] shadow-2xl sm:rounded-2xl overflow-hidden">
        <div className="flex items-start justify-between border-b border-[#22396F]/50 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#22396F] text-[#34D399]">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <h2 id="expense-detail-title" className="font-display text-base font-bold text-[#FCF1D0]">
                {expense.title}
              </h2>
              <p className="text-[11px] text-[#FCF1D0]/60">
                Paid by {payerName} · {formatRelativeDate(expense.createdAt)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close expense breakdown"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#FCF1D0]/60 hover:bg-[#22396F]/40 hover:text-[#FCF1D0] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Summary Box */}
          <div className="rounded-xl bg-[#010736]/70 border border-[#22396F]/50 p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#FCF1D0]/55">Total Expense</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#FCF1D0] tabular-nums">
                {formatPaise(expense.amountPaise, currency)}
              </p>
            </div>
            <div className="text-right space-y-1">
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#22396F]/60 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#34D399]">
                <Tag className="h-3 w-3" /> {expense.category}
              </span>
              <p className="text-[11px] text-[#FCF1D0]/55">{expense.splitType} split</p>
            </div>
          </div>

          {expense.notes && (
            <div className="rounded-xl bg-[#010736]/45 border border-[#22396F]/30 p-3 text-xs text-[#FCF1D0]/75">
              <span className="font-semibold text-[#FCF1D0]/90">Notes: </span>
              {expense.notes}
            </div>
          )}

          {/* Split Breakdown */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#FCF1D0]/70 mb-2.5">
              Split Breakdown ({expense.splits?.length ?? 0} participants)
            </h3>
            <ul className="divide-y divide-[#22396F]/30 rounded-xl bg-[#010736]/55 border border-[#22396F]/40">
              {(expense.splits ?? []).map((split) => (
                <li key={split.id} className="flex items-center justify-between px-4 py-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <Avatar user={split.user} size="sm" />
                    <div>
                      <span className="font-semibold text-[#FCF1D0]">
                        {split.userId === currentUser.id ? 'You' : split.user?.fullName ?? 'Member'}
                      </span>
                      {split.percentage != null && (
                        <span className="ml-2 font-mono text-[10px] text-[#FCF1D0]/50">
                          ({split.percentage}%)
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-[#FCF1D0] tabular-nums">
                    {formatPaise(split.amountPaise, currency)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-[#FCF1D0]/45">
            <Calendar className="h-3.5 w-3.5" />
            <span>Recorded on {new Date(expense.createdAt).toLocaleString('en-IN')}</span>
          </div>
        </div>

        {canManage && (onEdit || onRequestDelete) && (
          <div className="flex items-center justify-end gap-2.5 border-t border-[#22396F]/50 px-6 py-3.5">
            {onRequestDelete && (
              <button
                type="button"
                onClick={() => onRequestDelete(expense)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F87171]/15 border border-[#F87171]/35 px-3.5 py-2 text-xs font-semibold text-[#F87171] hover:bg-[#F87171]/25 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(expense)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#22396F] px-4 py-2 text-xs font-semibold text-[#FCF1D0] hover:bg-[#2c498e] transition-colors cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5 text-[#34D399]" />
                <span>Edit Expense</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
