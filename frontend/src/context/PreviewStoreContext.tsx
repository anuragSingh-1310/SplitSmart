import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  CURRENT_USER_ID,
  INITIAL_ACTIVITIES,
  INITIAL_EXPENSES,
  INITIAL_GROUPS,
  INITIAL_MEMBERS,
  INITIAL_SETTLEMENTS,
} from '../data/previewData';
import type {
  ActivityEvent,
  Expense,
  ExpenseGroup,
  GroupCategory,
  Member,
  SettlementRecord,
  SuggestedTransfer,
} from '../types/domain';
import { roundCurrency } from '../utils/currency';
import { computeNetBalances, simplifyNetBalances } from '../utils/splitEngine';

interface NewExpenseInput {
  groupId: string | null;
  description: string;
  amount: number;
  paidById: string;
  category: Expense['category'];
  splitType: Expense['splitType'];
  date: string;
  splits: Expense['splits'];
  items?: Expense['items'];
}

interface NewGroupInput {
  name: string;
  description: string;
  category: GroupCategory;
  memberIds: string[];
}

interface PreviewStoreValue {
  currentUserId: string;
  members: Member[];
  groups: ExpenseGroup[];
  expenses: Expense[];
  settlements: SettlementRecord[];
  activities: ActivityEvent[];
  suggestedTransfers: SuggestedTransfer[];
  netBalances: Record<string, number>;
  totalExpensesAmount: number;
  amountYouOwe: number;
  amountOwedToYou: number;
  getMember: (id: string) => Member | undefined;
  getGroup: (id: string) => ExpenseGroup | undefined;
  getGroupTransfers: (groupId: string) => SuggestedTransfer[];
  getGroupMemberBalances: (groupId: string) => Record<string, number>;
  addExpense: (input: NewExpenseInput) => void;
  createGroup: (input: NewGroupInput) => ExpenseGroup;
  markTransferAsPaid: (transfer: SuggestedTransfer) => void;
  resetPreviewData: () => void;
}

const PreviewStoreContext = createContext<PreviewStoreValue | null>(null);

export function PreviewStoreProvider({ children }: { children: React.ReactNode }) {
  const [members] = useState<Member[]>(INITIAL_MEMBERS);
  const [groups, setGroups] = useState<ExpenseGroup[]>(INITIAL_GROUPS);
  const [expenses, setExpenses] = useState<Expense[]>(INITIAL_EXPENSES);
  const [settlements, setSettlements] = useState<SettlementRecord[]>(INITIAL_SETTLEMENTS);
  const [activities, setActivities] = useState<ActivityEvent[]>(INITIAL_ACTIVITIES);

  const memberMap = useMemo(
    () => Object.fromEntries(members.map((m) => [m.id, m])),
    [members]
  );

  const groupMap = useMemo(
    () => Object.fromEntries(groups.map((g) => [g.id, g])),
    [groups]
  );

  // Compute group-by-group simplified transfers so each settlement maps cleanly to a group context
  const suggestedTransfers = useMemo(() => {
    const allTransfers: SuggestedTransfer[] = [];
    for (const group of groups) {
      const groupExpenses = expenses.filter((e) => e.groupId === group.id);
      const groupSettlements = settlements.filter((s) => s.groupId === group.id);
      const net = computeNetBalances(groupExpenses, groupSettlements);
      allTransfers.push(...simplifyNetBalances(net, group.id));
    }
    return allTransfers;
  }, [groups, expenses, settlements]);

  const netBalances = useMemo(
    () => computeNetBalances(expenses, settlements),
    [expenses, settlements]
  );

  const { totalExpensesAmount, amountYouOwe, amountOwedToYou } = useMemo(() => {
    const total = roundCurrency(expenses.reduce((acc, e) => acc + e.amount, 0));
    let owe = 0;
    let owed = 0;
    for (const tx of suggestedTransfers) {
      if (tx.fromMemberId === CURRENT_USER_ID) {
        owe = roundCurrency(owe + tx.amount);
      }
      if (tx.toMemberId === CURRENT_USER_ID) {
        owed = roundCurrency(owed + tx.amount);
      }
    }
    return {
      totalExpensesAmount: total,
      amountYouOwe: owe,
      amountOwedToYou: owed,
    };
  }, [expenses, suggestedTransfers]);

  const getMember = (id: string) => memberMap[id];
  const getGroup = (id: string) => groupMap[id];

  const getGroupTransfers = (groupId: string) =>
    suggestedTransfers.filter((tx) => tx.groupId === groupId);

  const getGroupMemberBalances = (groupId: string) => {
    const groupExpenses = expenses.filter((e) => e.groupId === groupId);
    const groupSettlements = settlements.filter((s) => s.groupId === groupId);
    return computeNetBalances(groupExpenses, groupSettlements);
  };

  const addExpense = (input: NewExpenseInput) => {
    const id = `e-${Date.now()}`;
    const next: Expense = { id, ...input };
    setExpenses((prev) => [next, ...prev]);
    const payer = memberMap[input.paidById]?.name.split(' ')[0] ?? 'Member';
    setActivities((prev) => [
      {
        id: `a-${Date.now()}`,
        groupId: input.groupId,
        type: 'EXPENSE_ADDED',
        title: input.description,
        detail: `${payer} recorded a ${input.splitType.toLowerCase()} split`,
        amount: input.amount,
        timestamp: input.date,
      },
      ...prev,
    ]);
  };

  const createGroup = (input: NewGroupInput) => {
    const uniqueMembers = Array.from(new Set([CURRENT_USER_ID, ...input.memberIds]));
    const newGroup: ExpenseGroup = {
      id: `g-${Date.now()}`,
      name: input.name,
      description: input.description,
      category: input.category,
      memberIds: uniqueMembers,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setGroups((prev) => [newGroup, ...prev]);
    setActivities((prev) => [
      {
        id: `a-${Date.now()}`,
        groupId: newGroup.id,
        type: 'GROUP_CREATED',
        title: newGroup.name,
        detail: `Created ${newGroup.category} group with ${uniqueMembers.length} members`,
        timestamp: newGroup.createdAt,
      },
      ...prev,
    ]);
    return newGroup;
  };

  const markTransferAsPaid = (transfer: SuggestedTransfer) => {
    const today = new Date().toISOString().slice(0, 10);
    const fromName = memberMap[transfer.fromMemberId]?.name.split(' ')[0] ?? 'Member';
    const toName = memberMap[transfer.toMemberId]?.name.split(' ')[0] ?? 'Member';
    const groupName = transfer.groupId ? groupMap[transfer.groupId]?.name : 'Shared';

    const record: SettlementRecord = {
      id: `s-${Date.now()}`,
      groupId: transfer.groupId,
      fromMemberId: transfer.fromMemberId,
      toMemberId: transfer.toMemberId,
      amount: transfer.amount,
      status: 'PAID',
      paidAt: today,
      note: `${groupName ?? 'Group'} settlement`,
    };
    setSettlements((prev) => [record, ...prev]);
    setActivities((prev) => [
      {
        id: `a-${Date.now()}`,
        groupId: transfer.groupId,
        type: 'SETTLEMENT_PAID',
        title: `${fromName} settled with ${toName}`,
        detail: `Marked as paid in ${groupName ?? 'SplitSmart'}`,
        amount: transfer.amount,
        timestamp: today,
      },
      ...prev,
    ]);
  };

  const resetPreviewData = () => {
    setGroups(INITIAL_GROUPS);
    setExpenses(INITIAL_EXPENSES);
    setSettlements(INITIAL_SETTLEMENTS);
    setActivities(INITIAL_ACTIVITIES);
  };

  const value: PreviewStoreValue = {
    currentUserId: CURRENT_USER_ID,
    members,
    groups,
    expenses,
    settlements,
    activities,
    suggestedTransfers,
    netBalances,
    totalExpensesAmount,
    amountYouOwe,
    amountOwedToYou,
    getMember,
    getGroup,
    getGroupTransfers,
    getGroupMemberBalances,
    addExpense,
    createGroup,
    markTransferAsPaid,
    resetPreviewData,
  };

  return <PreviewStoreContext.Provider value={value}>{children}</PreviewStoreContext.Provider>;
}

export function usePreviewStore() {
  const ctx = useContext(PreviewStoreContext);
  if (!ctx) {
    throw new Error('usePreviewStore must be used inside PreviewStoreProvider');
  }
  return ctx;
}
