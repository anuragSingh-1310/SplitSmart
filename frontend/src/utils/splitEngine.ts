import type {
  Expense,
  ExpenseItem,
  ExpenseSplit,
  SettlementRecord,
  SuggestedTransfer,
} from '../types/domain';
import { roundCurrency } from './currency';

/**
 * Splits a total equally across participants, distributing remainder cents
 * cleanly so the sum always matches the exact total.
 */
export function computeEqualSplits(total: number, participantIds: string[]): ExpenseSplit[] {
  if (participantIds.length === 0 || total <= 0) return [];
  const totalCents = Math.round(total * 100);
  const baseCents = Math.floor(totalCents / participantIds.length);
  let remainder = totalCents - baseCents * participantIds.length;

  return participantIds.map((memberId) => {
    const extra = remainder > 0 ? 1 : 0;
    if (remainder > 0) remainder -= 1;
    const amount = (baseCents + extra) / 100;
    return {
      memberId,
      amount,
      percentage: roundCurrency((amount / total) * 100),
    };
  });
}

/**
 * Computes participant shares from percentage allocations.
 */
export function computePercentageSplits(
  total: number,
  percentages: Record<string, number>,
  participantIds: string[]
): ExpenseSplit[] {
  return participantIds.map((memberId) => {
    const pct = percentages[memberId] ?? 0;
    return {
      memberId,
      percentage: roundCurrency(pct),
      amount: roundCurrency((total * pct) / 100),
    };
  });
}

/**
 * Computes participant shares from line items assigned to 1+ members.
 */
export function computeItemizedSplits(
  items: ExpenseItem[],
  participantIds: string[]
): ExpenseSplit[] {
  const totals: Record<string, number> = {};
  for (const id of participantIds) {
    totals[id] = 0;
  }

  for (const item of items) {
    const assignees = item.assignedMemberIds.filter((id) => id in totals);
    if (assignees.length === 0 || item.price <= 0) continue;
    const itemSplits = computeEqualSplits(item.price, assignees);
    for (const s of itemSplits) {
      totals[s.memberId] = roundCurrency((totals[s.memberId] ?? 0) + s.amount);
    }
  }

  return participantIds.map((memberId) => ({
    memberId,
    amount: roundCurrency(totals[memberId] ?? 0),
  }));
}

/**
 * Computes per-member net balance (positive = owed to member, negative = member owes)
 * across a list of expenses and completed settlements.
 */
export function computeNetBalances(
  expenses: Expense[],
  paidSettlements: SettlementRecord[]
): Record<string, number> {
  const net: Record<string, number> = {};

  for (const expense of expenses) {
    if (!expense.groupId && expense.splits.length <= 1) continue;
    net[expense.paidById] = roundCurrency((net[expense.paidById] ?? 0) + expense.amount);
    for (const split of expense.splits) {
      net[split.memberId] = roundCurrency((net[split.memberId] ?? 0) - split.amount);
    }
  }

  for (const settlement of paidSettlements) {
    if (settlement.status !== 'PAID') continue;
    // Debtor paid creditor: debtor's negative balance moves toward 0 (+), creditor's positive balance decreases (-)
    net[settlement.fromMemberId] = roundCurrency(
      (net[settlement.fromMemberId] ?? 0) + settlement.amount
    );
    net[settlement.toMemberId] = roundCurrency(
      (net[settlement.toMemberId] ?? 0) - settlement.amount
    );
  }

  return net;
}

/**
 * Greedy minimum-transfer debt simplification algorithm.
 * Reduces complex circular group debts into the minimum number of transfers.
 */
export function simplifyNetBalances(
  netBalances: Record<string, number>,
  groupId: string | null = null
): SuggestedTransfer[] {
  const debtors: Array<{ memberId: string; amount: number }> = [];
  const creditors: Array<{ memberId: string; amount: number }> = [];

  for (const [memberId, balance] of Object.entries(netBalances)) {
    const rounded = roundCurrency(balance);
    if (rounded < -0.01) {
      debtors.push({ memberId, amount: Math.abs(rounded) });
    } else if (rounded > 0.01) {
      creditors.push({ memberId, amount: rounded });
    }
  }

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transfers: SuggestedTransfer[] = [];
  let i = 0;
  let j = 0;
  let idx = 1;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const settledAmount = roundCurrency(Math.min(debtor.amount, creditor.amount));

    if (settledAmount > 0.01) {
      transfers.push({
        id: `tx-${groupId ?? 'global'}-${idx++}-${debtor.memberId}-${creditor.memberId}`,
        groupId,
        fromMemberId: debtor.memberId,
        toMemberId: creditor.memberId,
        amount: settledAmount,
      });
    }

    debtor.amount = roundCurrency(debtor.amount - settledAmount);
    creditor.amount = roundCurrency(creditor.amount - settledAmount);

    if (debtor.amount <= 0.01) i += 1;
    if (creditor.amount <= 0.01) j += 1;
  }

  return transfers;
}
