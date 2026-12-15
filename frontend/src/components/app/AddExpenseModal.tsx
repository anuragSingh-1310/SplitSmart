import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { ApiError } from '../../api/client';
import { expenseApi } from '../../api/expenseApi';
import { groupApi } from '../../api/groupApi';
import { useAuth } from '../../context/AuthContext';
import type {
  BackendExpenseCategory,
  BackendSplitType,
  GroupDto,
  GroupMemberDto,
} from '../../types/api';
import type { ExpenseItem } from '../../types/domain';
import { formatINR, roundCurrency } from '../../utils/currency';
import { EXPENSE_CATEGORY_LABELS } from '../../utils/labels';
import {
  computeEqualSplits,
  computeItemizedSplits,
  computePercentageSplits,
} from '../../utils/splitEngine';

interface AddExpenseModalProps {
  open: boolean;
  onClose: () => void;
  defaultGroupId?: string | null;
  onCreated?: () => void;
}

const CATEGORIES: BackendExpenseCategory[] = [
  'FOOD_DINING',
  'ACCOMMODATION',
  'FLIGHTS_TRANSIT',
  'GROCERIES',
  'UTILITIES_RENT',
  'OFFICE_CLIENT',
  'ENTERTAINMENT',
  'OTHER',
];

export function AddExpenseModal({
  open,
  onClose,
  defaultGroupId = null,
  onCreated,
}: AddExpenseModalProps) {
  if (!open) return null;
  return (
    <AddExpenseModalContent
      key={defaultGroupId ?? 'default'}
      onClose={onClose}
      defaultGroupId={defaultGroupId}
      onCreated={onCreated}
    />
  );
}

function AddExpenseModalContent({
  onClose,
  defaultGroupId,
  onCreated,
}: {
  onClose: () => void;
  defaultGroupId: string | null;
  onCreated?: () => void;
}) {
  const { user } = useAuth();
  const currentUserId = user?.id ?? '';

  const [groups, setGroups] = useState<GroupDto[]>([]);
  const [groupMembers, setGroupMembers] = useState<GroupMemberDto[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [loadingMembers, setLoadingMembers] = useState(false);

  const [groupId, setGroupId] = useState<string>(defaultGroupId ?? 'PERSONAL');
  const [description, setDescription] = useState('');
  const [amountInput, setAmountInput] = useState('1200.00');
  const [paidById, setPaidById] = useState(currentUserId);
  const [category, setCategory] = useState<BackendExpenseCategory>('FOOD_DINING');
  const [splitType, setSplitType] = useState<BackendSplitType>('EQUAL');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [participantIds, setParticipantIds] = useState<string[]>(
    currentUserId ? [currentUserId] : []
  );
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
  const [percentages, setPercentages] = useState<Record<string, string>>({});
  const [items, setItems] = useState<ExpenseItem[]>([
    {
      id: 'item-1',
      name: 'Main course',
      price: 600,
      assignedMemberIds: currentUserId ? [currentUserId] : [],
    },
    {
      id: 'item-2',
      name: 'Beverages',
      price: 300,
      assignedMemberIds: currentUserId ? [currentUserId] : [],
    },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isPersonal = groupId === 'PERSONAL';

  const applyMembersDefaults = (memberIds: string[], total: number) => {
    setParticipantIds(memberIds);
    setPaidById((prev) => (memberIds.includes(prev) ? prev : memberIds[0] ?? currentUserId));

    const evenPct = memberIds.length > 0 ? (100 / memberIds.length).toFixed(2) : '100';
    const eq = computeEqualSplits(total, memberIds);
    const pctMap: Record<string, string> = {};
    const amtMap: Record<string, string> = {};
    for (const id of memberIds) {
      pctMap[id] = evenPct;
      amtMap[id] = String(eq.find((s) => s.memberId === id)?.amount ?? 0);
    }
    setPercentages(pctMap);
    setCustomAmounts(amtMap);
    setItems((prev) =>
      prev.map((it) => ({
        ...it,
        assignedMemberIds: memberIds,
      }))
    );
  };

  useEffect(() => {
    let cancelled = false;
    setLoadingGroups(true);
    groupApi
      .getMyGroups()
      .then((list) => {
        if (cancelled) return;
        setGroups(list);
        if (!defaultGroupId && list.length > 0) {
          setGroupId(list[0].id);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load your groups.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingGroups(false);
      });

    return () => {
      cancelled = true;
    };
  }, [defaultGroupId]);

  useEffect(() => {
    if (groupId === 'PERSONAL') {
      setGroupMembers([]);
      applyMembersDefaults(currentUserId ? [currentUserId] : [], Number(amountInput) || 0);
      return;
    }

    let cancelled = false;
    setLoadingMembers(true);
    groupApi
      .getMembers(groupId)
      .then((members) => {
        if (cancelled) return;
        setGroupMembers(members);
        const ids = members.map((m) => m.userId);
        applyMembersDefaults(ids, Number(amountInput) || 0);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load group members.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingMembers(false);
      });

    return () => {
      cancelled = true;
    };
  }, [groupId, currentUserId]);

  const availableMembers = isPersonal
    ? user
      ? [{ userId: user.id, fullName: user.fullName }]
      : []
    : groupMembers.map((m) => ({ userId: m.userId, fullName: m.fullName }));

  const totalAmount =
    splitType === 'ITEMIZED' && !isPersonal
      ? roundCurrency(items.reduce((acc, it) => acc + (Number(it.price) || 0), 0))
      : roundCurrency(Number(amountInput) || 0);

  const toggleParticipant = (id: string) => {
    setParticipantIds((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((p) => p !== id)
          : prev
        : [...prev, id]
    );
  };

  const calculatedSplits = (() => {
    if (isPersonal) {
      return [{ memberId: currentUserId, amount: totalAmount, percentage: 100 }];
    }
    if (splitType === 'EQUAL') {
      return computeEqualSplits(totalAmount, participantIds);
    }
    if (splitType === 'PERCENTAGE') {
      const pctNums: Record<string, number> = {};
      for (const id of participantIds) {
        pctNums[id] = Number(percentages[id]) || 0;
      }
      const raw = computePercentageSplits(totalAmount, pctNums, participantIds);
      // Adjust rounding drift on last participant if percentages sum to 100
      const rawSum = roundCurrency(raw.reduce((a, b) => a + b.amount, 0));
      const diff = roundCurrency(totalAmount - rawSum);
      if (raw.length > 0 && Math.abs(diff) > 0 && Math.abs(diff) <= 0.05) {
        raw[raw.length - 1] = {
          ...raw[raw.length - 1],
          amount: roundCurrency(raw[raw.length - 1].amount + diff),
        };
      }
      return raw;
    }
    if (splitType === 'ITEMIZED') {
      return computeItemizedSplits(items, participantIds);
    }
    return participantIds.map((id) => ({
      memberId: id,
      amount: roundCurrency(Number(customAmounts[id]) || 0),
    }));
  })();

  const customSum = roundCurrency(calculatedSplits.reduce((acc, s) => acc + s.amount, 0));
  const pctSum = roundCurrency(
    participantIds.reduce((acc, id) => acc + (Number(percentages[id]) || 0), 0)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!description.trim()) {
      setError('Please enter an expense description.');
      return;
    }
    if (totalAmount <= 0) {
      setError('Expense amount must be greater than ₹0.00.');
      return;
    }

    if (!isPersonal) {
      if (splitType === 'PERCENTAGE' && Math.abs(pctSum - 100) > 0.1) {
        setError(`Percentages must total 100% (currently ${pctSum.toFixed(1)}%).`);
        return;
      }
      if (splitType === 'CUSTOM_AMOUNT' && Math.abs(customSum - totalAmount) > 0.01) {
        setError(
          `Custom split amounts (${formatINR(customSum)}) must equal ${formatINR(totalAmount)}.`
        );
        return;
      }
      if (splitType === 'ITEMIZED') {
        const unassigned = items.some((it) => it.assignedMemberIds.length === 0);
        if (items.length === 0 || unassigned) {
          setError('Every line item must be assigned to at least one participant.');
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      await expenseApi.createExpense({
        description: description.trim(),
        amount: totalAmount,
        category: isPersonal ? 'OTHER' : category,
        paidById: isPersonal ? currentUserId : paidById,
        groupId: isPersonal ? null : groupId,
        splitType: isPersonal ? 'EQUAL' : splitType,
        expenseDate: date,
        splits: calculatedSplits.map((s) => ({
          userId: s.memberId,
          owedAmount: s.amount,
        })),
      });
      onCreated?.();
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to save expense right now.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-expense-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FAF9F6] text-[#141312] border border-black/15 rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/10 sticky top-0 bg-[#FAF9F6] z-10">
          <div>
            <p className="font-mono-label text-[10.5px] uppercase text-black/45">
              New Ledger Entry
            </p>
            <h2 id="add-expense-title" className="text-xl font-medium tracking-[-0.02em]">
              Add Expense
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full border border-black/12 grid place-items-center hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg border border-[#E05A47]/40 bg-[#E05A47]/10 text-[13px] text-[#B83B2A]"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="exp-group" className="block text-[12.5px] font-medium">
                Group or Personal
              </label>
              <select
                id="exp-group"
                value={groupId}
                disabled={loadingGroups}
                onChange={(e) => setGroupId(e.target.value)}
                className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-[13.5px]"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
                <option value="PERSONAL">Personal Expense (Unshared)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="exp-date" className="block text-[12.5px] font-medium">
                Date
              </label>
              <input
                id="exp-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-[13.5px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-7 space-y-1.5">
              <label htmlFor="exp-desc" className="block text-[12.5px] font-medium">
                Description
              </label>
              <input
                id="exp-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Plantation Villa Stay or Team Dinner"
                className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-[13.5px]"
              />
            </div>

            <div className="sm:col-span-5 space-y-1.5">
              <label htmlFor="exp-amount" className="block text-[12.5px] font-medium">
                Total Amount (INR ₹)
              </label>
              <input
                id="exp-amount"
                type="number"
                step="0.01"
                min="0"
                disabled={splitType === 'ITEMIZED' && !isPersonal}
                value={
                  splitType === 'ITEMIZED' && !isPersonal
                    ? totalAmount.toFixed(2)
                    : amountInput
                }
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-[13.5px] font-mono-label tabular disabled:bg-black/5"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="exp-category" className="block text-[12.5px] font-medium">
                Category
              </label>
              <select
                id="exp-category"
                value={isPersonal ? 'OTHER' : category}
                disabled={isPersonal}
                onChange={(e) => setCategory(e.target.value as BackendExpenseCategory)}
                className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-[13.5px] disabled:bg-black/5"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {EXPENSE_CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>

            {!isPersonal && (
              <div className="space-y-1.5">
                <label htmlFor="exp-payer" className="block text-[12.5px] font-medium">
                  Paid by
                </label>
                <select
                  id="exp-payer"
                  value={paidById}
                  disabled={loadingMembers}
                  onChange={(e) => setPaidById(e.target.value)}
                  className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-[13.5px]"
                >
                  {availableMembers.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.fullName}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {!isPersonal && (
            <div className="space-y-4 pt-2 border-t border-black/10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[12.5px] font-medium">Split Strategy</span>
                <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-black/[0.05]">
                  {(
                    [
                      { id: 'EQUAL', label: 'Equal' },
                      { id: 'CUSTOM_AMOUNT', label: 'Custom ₹' },
                      { id: 'PERCENTAGE', label: 'Percent %' },
                      { id: 'ITEMIZED', label: 'Item-wise' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setSplitType(mode.id)}
                      className={`px-2.5 py-1 rounded-md text-[12px] cursor-pointer transition-colors ${
                        splitType === mode.id
                          ? 'bg-[#141312] text-[#F6F4EF] font-medium'
                          : 'text-black/60 hover:text-black'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="font-mono-label text-[10.5px] uppercase text-black/50">
                  Participants {loadingMembers ? '(Loading…)' : ''}
                </span>
                <div className="flex flex-wrap gap-2">
                  {availableMembers.map((m) => {
                    const selected = participantIds.includes(m.userId);
                    return (
                      <button
                        key={m.userId}
                        type="button"
                        onClick={() => toggleParticipant(m.userId)}
                        className={`px-3 py-1.5 rounded-full text-[12.5px] border cursor-pointer transition-colors ${
                          selected
                            ? 'border-[#141312] bg-[#141312] text-[#F6F4EF]'
                            : 'border-black/15 bg-white text-black/65'
                        }`}
                      >
                        {m.fullName.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {splitType === 'ITEMIZED' && (
                <div className="space-y-3 p-4 rounded-xl border border-black/10 bg-white">
                  <div className="flex items-center justify-between">
                    <span className="text-[12.5px] font-medium">Receipt Line Items</span>
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) => [
                          ...prev,
                          {
                            id: `it-${Date.now()}`,
                            name: `Item ${prev.length + 1}`,
                            price: 200,
                            assignedMemberIds: participantIds,
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 text-[12px] text-[#059669] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add item
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-lg border border-black/10 bg-[#FAF9F6] space-y-2"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) =>
                              setItems((prev) =>
                                prev.map((x) =>
                                  x.id === item.id ? { ...x, name: e.target.value } : x
                                )
                              )
                            }
                            placeholder="Item name"
                            className="flex-1 rounded border border-black/15 bg-white px-2.5 py-1 text-[13px]"
                          />
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={item.price}
                            onChange={(e) =>
                              setItems((prev) =>
                                prev.map((x) =>
                                  x.id === item.id ? { ...x, price: Number(e.target.value) } : x
                                )
                              )
                            }
                            className="w-24 rounded border border-black/15 bg-white px-2.5 py-1 text-right font-mono-label text-[13px] tabular"
                          />
                          {items.length > 1 && (
                            <button
                              type="button"
                              aria-label="Remove item"
                              onClick={() =>
                                setItems((prev) => prev.filter((x) => x.id !== item.id))
                              }
                              className="p-1 text-black/45 hover:text-[#E05A47] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {availableMembers
                            .filter((m) => participantIds.includes(m.userId))
                            .map((m) => {
                              const assigned = item.assignedMemberIds.includes(m.userId);
                              return (
                                <button
                                  key={m.userId}
                                  type="button"
                                  onClick={() =>
                                    setItems((prev) =>
                                      prev.map((x) => {
                                        if (x.id !== item.id) return x;
                                        const next = assigned
                                          ? x.assignedMemberIds.filter((id) => id !== m.userId)
                                          : [...x.assignedMemberIds, m.userId];
                                        return { ...x, assignedMemberIds: next };
                                      })
                                    )
                                  }
                                  className={`px-2 py-0.5 rounded text-[11px] border cursor-pointer ${
                                    assigned
                                      ? 'border-[#059669] bg-[#059669]/12 text-[#059669] font-medium'
                                      : 'border-black/12 text-black/50'
                                  }`}
                                >
                                  {m.fullName.split(' ')[0]}
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-black/10 bg-white divide-y divide-black/8">
                {participantIds.map((id) => {
                  const member = availableMembers.find((m) => m.userId === id);
                  const split = calculatedSplits.find((s) => s.memberId === id);
                  return (
                    <div key={id} className="flex items-center justify-between px-4 py-2.5 text-[13px]">
                      <span>{member?.fullName}</span>
                      <div className="flex items-center gap-3">
                        {splitType === 'CUSTOM_AMOUNT' && (
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            aria-label={`${member?.fullName ?? 'Member'} custom amount`}
                            value={customAmounts[id] ?? ''}
                            onChange={(e) =>
                              setCustomAmounts((prev) => ({ ...prev, [id]: e.target.value }))
                            }
                            className="w-24 rounded border border-black/15 px-2 py-1 text-right font-mono-label tabular"
                          />
                        )}
                        {splitType === 'PERCENTAGE' && (
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              max="100"
                              aria-label={`${member?.fullName ?? 'Member'} percentage`}
                              value={percentages[id] ?? ''}
                              onChange={(e) =>
                                setPercentages((prev) => ({ ...prev, [id]: e.target.value }))
                              }
                              className="w-20 rounded border border-black/15 px-2 py-1 text-right font-mono-label tabular"
                            />
                            <span className="text-black/45 text-[12px]">%</span>
                          </div>
                        )}
                        <span className="font-mono-label tabular font-medium w-24 text-right">
                          {formatINR(split?.amount ?? 0)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[12px] font-mono-label text-black/55">
                <span>
                  {splitType === 'PERCENTAGE'
                    ? `Percentage sum: ${pctSum.toFixed(1)}% / 100%`
                    : `Allocated: ${formatINR(customSum)} / ${formatINR(totalAmount)}`}
                </span>
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-black/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-black/15 text-[13px] hover:bg-black/5 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-full bg-[#141312] text-[#F6F4EF] text-[13px] font-medium hover:bg-black/85 cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Saving…' : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
