/**
 * Pure Integer-Paise Balance & Debt Simplification Engine.
 * All monetary amounts are strictly integer paise (1 INR = 100 paise)
 * to guarantee zero floating-point drift.
 */

export function computeGroupBalances({ memberIds = [], expenses = [], settlements = [] }) {
  const paidMap = new Map();
  const shareMap = new Map();
  const netMap = new Map();

  for (const userId of memberIds) {
    paidMap.set(userId, 0);
    shareMap.set(userId, 0);
    netMap.set(userId, 0);
  }

  let totalGroupExpensesPaise = 0;

  for (const expense of expenses) {
    const amount = Number(expense.amountPaise) || 0;
    totalGroupExpensesPaise += amount;

    paidMap.set(expense.paidByUserId, (paidMap.get(expense.paidByUserId) ?? 0) + amount);
    netMap.set(expense.paidByUserId, (netMap.get(expense.paidByUserId) ?? 0) + amount);

    for (const split of expense.splits || []) {
      const share = Number(split.amountPaise) || 0;
      shareMap.set(split.userId, (shareMap.get(split.userId) ?? 0) + share);
      netMap.set(split.userId, (netMap.get(split.userId) ?? 0) - share);
    }
  }

  for (const settlement of settlements) {
    const amount = Number(settlement.amountPaise) || 0;
    // Paying a settlement increases payer's net balance (reduces debt)
    // and decreases receiver's net balance (reduces credit).
    netMap.set(settlement.fromUserId, (netMap.get(settlement.fromUserId) ?? 0) + amount);
    netMap.set(settlement.toUserId, (netMap.get(settlement.toUserId) ?? 0) - amount);
  }

  const allUserIds = Array.from(
    new Set([...memberIds, ...paidMap.keys(), ...shareMap.keys(), ...netMap.keys()])
  );

  const memberBalances = allUserIds.map((userId) => ({
    userId,
    totalPaidPaise: paidMap.get(userId) ?? 0,
    totalSharePaise: shareMap.get(userId) ?? 0,
    netBalancePaise: netMap.get(userId) ?? 0,
  }));

  return {
    totalGroupExpensesPaise,
    memberBalances,
  };
}

/**
 * Greedy bilateral netting algorithm.
 * Minimizes the number of direct settlement transfers required to clear all group debts.
 */
export function simplifyGroupDebts(memberBalances) {
  const debtors = memberBalances
    .filter((m) => m.netBalancePaise < 0)
    .map((m) => ({ userId: m.userId, amountPaise: -m.netBalancePaise }))
    .sort((a, b) => b.amountPaise - a.amountPaise || a.userId.localeCompare(b.userId));

  const creditors = memberBalances
    .filter((m) => m.netBalancePaise > 0)
    .map((m) => ({ userId: m.userId, amountPaise: m.netBalancePaise }))
    .sort((a, b) => b.amountPaise - a.amountPaise || a.userId.localeCompare(b.userId));

  const transfers = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transferPaise = Math.min(debtor.amountPaise, creditor.amountPaise);

    if (transferPaise > 0) {
      transfers.push({
        fromUserId: debtor.userId,
        toUserId: creditor.userId,
        amountPaise: transferPaise,
      });
    }

    debtor.amountPaise -= transferPaise;
    creditor.amountPaise -= transferPaise;

    if (debtor.amountPaise === 0) i++;
    if (creditor.amountPaise === 0) j++;
  }

  return transfers;
}
