import { AppError } from "../middleware/errorHandler.js";

/**
 * Pure Integer-Paise Split Allocation Engine.
 * Independently computes and validates EQUAL, UNEQUAL, and PERCENTAGE splits
 * so the backend never trusts client-submitted totals or floating-point arithmetic.
 */
export function computeValidatedSplits({
  amountPaise,
  splitType,
  participantIds,
  unequalPaiseMap = {},
  percentageMap = {},
}) {
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    throw new AppError("Expense amount must be greater than ₹0.00.", 400);
  }

  const uniqueParticipants = Array.from(new Set(participantIds));
  if (uniqueParticipants.length === 0) {
    throw new AppError("Select at least one group member to split with.", 400);
  }

  if (splitType === "EQUAL") {
    const count = uniqueParticipants.length;
    const basePaise = Math.floor(amountPaise / count);
    const extraPaise = amountPaise - basePaise * count;

    return uniqueParticipants.map((userId, index) => ({
      userId,
      amountPaise: basePaise + (index < extraPaise ? 1 : 0),
      percentage: null,
    }));
  }

  if (splitType === "UNEQUAL") {
    let sumPaise = 0;
    const splits = uniqueParticipants.map((userId) => {
      const share = unequalPaiseMap[userId];
      if (!Number.isInteger(share) || share < 0) {
        throw new AppError("All unequal split amounts must be zero or positive integer paise.", 400);
      }
      sumPaise += share;
      return {
        userId,
        amountPaise: share,
        percentage: null,
      };
    });

    if (sumPaise !== amountPaise) {
      const diffRupees = (Math.abs(amountPaise - sumPaise) / 100).toFixed(2);
      throw new AppError(
        sumPaise < amountPaise
          ? `Unequal splits are short by ₹${diffRupees}.`
          : `Unequal splits exceed total amount by ₹${diffRupees}.`,
        400
      );
    }

    return splits;
  }

  if (splitType === "PERCENTAGE") {
    // Convert percentages to integer basis points (100.00% = 10000 bps)
    let totalBps = 0;
    const entries = uniqueParticipants.map((userId, index) => {
      const rawPct = Number(percentageMap[userId] ?? 0);
      if (!Number.isFinite(rawPct) || rawPct < 0 || rawPct > 100) {
        throw new AppError("Percentages must be between 0% and 100%.", 400);
      }
      const bps = Math.round(rawPct * 100);
      totalBps += bps;
      return { userId, rawPct: Math.round(rawPct * 100) / 100, bps, index };
    });

    if (totalBps !== 10000) {
      const totalPctFormatted = (totalBps / 100).toFixed(2);
      throw new AppError(`Percentages must total exactly 100% (currently ${totalPctFormatted}%).`, 400);
    }

    // Hamilton / Largest Remainder integer allocation
    const allocated = entries.map((e) => {
      const numerator = amountPaise * e.bps;
      const base = Math.floor(numerator / 10000);
      const remainder = numerator % 10000;
      return { ...e, amountPaise: base, remainder };
    });

    const allocatedSum = allocated.reduce((acc, item) => acc + item.amountPaise, 0);
    const leftover = amountPaise - allocatedSum;

    // Distribute remaining paise deterministically by largest remainder
    const byRemainder = [...allocated].sort(
      (a, b) => b.remainder - a.remainder || a.index - b.index
    );
    for (let k = 0; k < leftover; k++) {
      byRemainder[k].amountPaise += 1;
    }

    return allocated
      .sort((a, b) => a.index - b.index)
      .map((item) => ({
        userId: item.userId,
        amountPaise: item.amountPaise,
        percentage: item.rawPct,
      }));
  }

  throw new AppError("Unsupported split type.", 400);
}
