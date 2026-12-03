import type { SplitType } from '../types';
import { formatPaise } from './format.ts';

export interface SplitPreviewItem {
  userId: string;
  amountPaise: number;
  percentage?: number;
}

export interface SplitPreviewResult {
  valid: boolean;
  error?: string;
  splits: SplitPreviewItem[];
}

export function rupeesInputToPaise(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100);
}

/**
 * Pure integer-paise preview matching backend computeValidatedSplits exactly.
 */
export function previewExpenseSplits(params: {
  amountPaise: number;
  splitType: SplitType;
  participantIds: string[];
  unequalInputs?: Record<string, string>;
  percentInputs?: Record<string, string>;
}): SplitPreviewResult {
  const {
    amountPaise,
    splitType,
    participantIds,
    unequalInputs = {},
    percentInputs = {},
  } = params;

  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    return { valid: false, error: 'Enter an amount greater than ₹0.00.', splits: [] };
  }

  const uniqueIds = Array.from(new Set(participantIds));
  if (uniqueIds.length === 0) {
    return { valid: false, error: 'Select at least one group member.', splits: [] };
  }

  if (splitType === 'EQUAL') {
    const count = uniqueIds.length;
    const base = Math.floor(amountPaise / count);
    const extra = amountPaise - base * count;
    const splits = uniqueIds.map((userId, idx) => ({
      userId,
      amountPaise: base + (idx < extra ? 1 : 0),
    }));
    return { valid: true, splits };
  }

  if (splitType === 'UNEQUAL') {
    let sumPaise = 0;
    const splits: SplitPreviewItem[] = [];
    for (const userId of uniqueIds) {
      const raw = (unequalInputs[userId] ?? '').trim();
      const val = raw === '' ? 0 : Number(raw);
      if (!Number.isFinite(val) || val < 0) {
        return { valid: false, error: 'Amounts must be zero or positive numbers.', splits: [] };
      }
      const memberPaise = Math.round(val * 100);
      sumPaise += memberPaise;
      splits.push({ userId, amountPaise: memberPaise });
    }

    const diff = amountPaise - sumPaise;
    if (diff !== 0) {
      return {
        valid: false,
        error:
          diff > 0
            ? `Remaining to assign: ${formatPaise(diff)}`
            : `Exceeds total by ${formatPaise(Math.abs(diff))}`,
        splits,
      };
    }

    return { valid: true, splits };
  }

  // PERCENTAGE
  let totalBps = 0;
  const entries: Array<{ userId: string; rawPct: number; bps: number; index: number }> = [];
  for (let i = 0; i < uniqueIds.length; i++) {
    const userId = uniqueIds[i];
    const raw = (percentInputs[userId] ?? '').trim();
    const pct = raw === '' ? 0 : Number(raw);
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
      return { valid: false, error: 'Percentages must be between 0% and 100%.', splits: [] };
    }
    const bps = Math.round(pct * 100);
    totalBps += bps;
    entries.push({ userId, rawPct: Math.round(pct * 100) / 100, bps, index: i });
  }

  const allocated = entries.map((e) => {
    const num = amountPaise * e.bps;
    return {
      ...e,
      amountPaise: Math.floor(num / 10000),
      remainder: num % 10000,
    };
  });

  const allocatedSum = allocated.reduce((acc, x) => acc + x.amountPaise, 0);
  const leftover = amountPaise - allocatedSum;

  if (totalBps === 10000 && leftover > 0) {
    const sorted = [...allocated].sort((a, b) => b.remainder - a.remainder || a.index - b.index);
    for (let k = 0; k < leftover; k++) {
      sorted[k].amountPaise += 1;
    }
  }

  const splits = allocated
    .sort((a, b) => a.index - b.index)
    .map((x) => ({
      userId: x.userId,
      amountPaise: x.amountPaise,
      percentage: x.rawPct,
    }));

  if (totalBps !== 10000) {
    const diffPct = Math.abs(10000 - totalBps) / 100;
    return {
      valid: false,
      error:
        totalBps < 10000
          ? `${diffPct.toFixed(2)}% remaining to reach 100%`
          : `Exceeds 100% by ${diffPct.toFixed(2)}%`,
      splits,
    };
  }

  return { valid: true, splits };
}
