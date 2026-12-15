import React, { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Plus, UserPlus } from 'lucide-react';
import { ApiError } from '../api/client';
import { expenseApi } from '../api/expenseApi';
import { groupApi } from '../api/groupApi';
import { settlementApi } from '../api/settlementApi';
import { AddExpenseModal } from '../components/app/AddExpenseModal';
import type { AppOutletContext } from '../components/app/AppLayout';
import { useAuth } from '../context/AuthContext';
import type {
  BackendGroupRole,
  ExpenseDto,
  GroupBalanceDto,
  GroupDto,
  GroupMemberDto,
  SettlementDto,
  SuggestedTransferDto,
} from '../types/api';
import { formatINR, formatShortDate, roundCurrency } from '../utils/currency';
import {
  EXPENSE_CATEGORY_LABELS,
  GROUP_CATEGORY_LABELS,
  SPLIT_TYPE_LABELS,
  getInitials,
} from '../utils/labels';

export function GroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { refreshKey, triggerRefresh } = useOutletContext<AppOutletContext>();

  const [group, setGroup] = useState<GroupDto | null>(null);
  const [members, setMembers] = useState<GroupMemberDto[]>([]);
  const [expenses, setExpenses] = useState<ExpenseDto[]>([]);
  const [balances, setBalances] = useState<GroupBalanceDto[]>([]);
  const [transfers, setTransfers] = useState<SuggestedTransferDto[]>([]);
  const [settlements, setSettlements] = useState<SettlementDto[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [addExpenseOpen, setAddExpenseOpen] = useState(false);
  const [memberEmail, setMemberEmail] = useState('');
  const [addingMember, setAddingMember] = useState(false);
  const [memberError, setMemberError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [grp, mems, exps, bals, sugs, setts] = await Promise.all([
        groupApi.getGroup(id),
        groupApi.getMembers(id),
        expenseApi.getGroupExpenses(id),
        settlementApi.getGroupBalances(id),
        settlementApi.getGroupSuggestedTransfers(id),
        settlementApi.getGroupSettlements(id),
      ]);
      setGroup(grp);
      setMembers(mems);
      setExpenses(exps);
      setBalances(bals);
      setTransfers(sugs);
      setSettlements(setts);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load group details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAll();
  }, [loadAll, refreshKey]);

  const currentMember = members.find((m) => m.userId === user?.id);
  const canAdmin = currentMember?.role === 'OWNER' || currentMember?.role === 'ADMIN';

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !memberEmail.trim()) return;
    setMemberError(null);
    setFeedback(null);
    setAddingMember(true);
    try {
      await groupApi.addMember(id, { email: memberEmail.trim(), role: 'MEMBER' });
      setMemberEmail('');
      setFeedback('Member added to group.');
      await loadAll();
      triggerRefresh();
    } catch (err) {
      setMemberError(err instanceof ApiError ? err.message : 'Unable to add member.');
    } finally {
      setAddingMember(false);
    }
  };

  const handleRoleChange = async (userId: string, role: BackendGroupRole) => {
    if (!id) return;
    setMemberError(null);
    setFeedback(null);
    try {
      await groupApi.updateMemberRole(id, userId, role);
      setFeedback('Member role updated.');
      await loadAll();
    } catch (err) {
      setMemberError(err instanceof ApiError ? err.message : 'Unable to update role.');
    }
  };

  const handleSettleTransfer = async (tx: SuggestedTransferDto) => {
    setError(null);
    setFeedback(null);
    try {
      await settlementApi.createSettlement({
        groupId: tx.groupId,
        paidById: tx.fromUserId,
        paidToId: tx.toUserId,
        amount: tx.amount,
        completeImmediately: true,
      });
      setFeedback(`Recorded completed settlement of ${formatINR(tx.amount)}.`);
      await loadAll();
      triggerRefresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to record settlement.');
    }
  };

  if (loading && !group) {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-2xl border border-black/10 bg-white animate-pulse" />
        <div className="h-64 rounded-2xl border border-black/10 bg-white animate-pulse" />
      </div>
    );
  }

  if (error && !group) {
    return (
      <div className="p-10 rounded-2xl border border-black/10 bg-white space-y-4">
        <p className="text-[15px] text-[#B83B2A]">{error}</p>
        <Link to="/app/groups" className="inline-flex items-center gap-2 text-[13px] underline">
          <ArrowLeft className="w-4 h-4" /> Back to groups
        </Link>
      </div>
    );
  }

  if (!group) return null;

  const balanceMap = Object.fromEntries(balances.map((b) => [b.userId, b.netBalance]));
  const totalSpent = roundCurrency(expenses.reduce((acc, e) => acc + Number(e.amount), 0));

  return (
    <div className="space-y-8">
      <div className="space-y-4 pb-6 border-b border-black/10">
        <Link
          to="/app/groups"
          className="inline-flex items-center gap-1.5 text-[12.5px] text-black/55 hover:text-black"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Groups
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono-label text-[10.5px] uppercase px-2.5 py-1 rounded-full border border-black/15 text-black/65">
              {GROUP_CATEGORY_LABELS[group.category]}
            </span>
            <h1 className="text-3xl md:text-4xl font-light tracking-[-0.03em] mt-2">
              {group.name}
            </h1>
            {group.description && (
              <p className="text-[14px] text-black/60 mt-1">{group.description}</p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setAddExpenseOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#141312] text-[#F6F4EF] px-5 py-2.5 text-[13px] font-medium hover:bg-black/85 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Group Expense
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-xl border border-[#E05A47]/40 bg-[#E05A47]/10 text-[13px] text-[#B83B2A]"
        >
          {error}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="p-3.5 rounded-xl border border-[#059669]/30 bg-[#059669]/10 text-[13px] text-[#065F46]"
        >
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Members & Balances */}
        <div className="lg:col-span-5 p-6 rounded-2xl border border-black/10 bg-white space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-medium">Members &amp; Net Balances</h2>
            <span className="font-mono-label text-[12px] text-black/50 tabular">
              Total {formatINR(totalSpent)}
            </span>
          </div>

          <div className="divide-y divide-black/8">
            {members.map((member) => {
              const net = Number(balanceMap[member.userId] ?? 0);
              const isSelf = member.userId === user?.id;
              return (
                <div key={member.id} className="py-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-black/[0.06] text-[11px] font-medium grid place-items-center shrink-0">
                      {getInitials(member.fullName)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-medium truncate">
                        {member.fullName} {isSelf ? '(You)' : ''}
                      </p>
                      <p className="text-[11.5px] text-black/50 truncate">
                        {member.email} · {member.role}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {canAdmin && !isSelf && member.role !== 'OWNER' && (
                      <select
                        aria-label={`Role for ${member.fullName}`}
                        value={member.role}
                        onChange={(e) =>
                          handleRoleChange(member.userId, e.target.value as BackendGroupRole)
                        }
                        className="rounded border border-black/15 bg-[#FAF9F6] px-2 py-1 text-[11px]"
                      >
                        <option value="MEMBER">MEMBER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    )}
                    <span
                      className={`font-mono-label tabular text-[13.5px] font-medium ${
                        net > 0.01
                          ? 'text-[#059669]'
                          : net < -0.01
                            ? 'text-[#E05A47]'
                            : 'text-black/45'
                      }`}
                    >
                      {Math.abs(net) < 0.01 ? 'Settled' : formatINR(net, true)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {canAdmin && (
            <form onSubmit={handleAddMember} className="pt-4 border-t border-black/10 space-y-2.5">
              <label htmlFor="add-member-email" className="block text-[12px] font-medium">
                Add registered member by email
              </label>
              <div className="flex gap-2">
                <input
                  id="add-member-email"
                  type="email"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="friend@splitsmart.in"
                  className="flex-1 rounded-lg border border-black/15 bg-[#FAF9F6] px-3 py-1.5 text-[13px]"
                />
                <button
                  type="submit"
                  disabled={addingMember}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#141312] text-[#F6F4EF] px-3.5 py-1.5 text-[12.5px] font-medium hover:bg-black/85 cursor-pointer disabled:opacity-60"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  {addingMember ? 'Adding…' : 'Add'}
                </button>
              </div>
              {memberError && <p className="text-[12px] text-[#E05A47]">{memberError}</p>}
            </form>
          )}
        </div>

        {/* Suggested Settlements */}
        <div className="lg:col-span-7 p-6 rounded-2xl border border-black/10 bg-white space-y-4">
          <h2 className="text-[16px] font-medium">Suggested Group Settlements</h2>
          {transfers.length === 0 ? (
            <p className="text-[13.5px] text-black/55 py-6 border-t border-black/8">
              All balances inside {group.name} are settled.
            </p>
          ) : (
            <div className="space-y-3">
              {transfers.map((tx, idx) => {
                const canSettle =
                  tx.fromUserId === user?.id || tx.toUserId === user?.id;
                return (
                  <div
                    key={`${tx.fromUserId}-${tx.toUserId}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-black/10 bg-[#FAF9F6]"
                  >
                    <div className="flex items-center gap-2 text-[14px]">
                      <span className="font-medium">
                        {tx.fromUserId === user?.id ? 'You' : tx.fromUserName}
                      </span>
                      <ArrowRight className="w-4 h-4 text-[#059669]" />
                      <span className="font-medium">
                        {tx.toUserId === user?.id ? 'You' : tx.toUserName}
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-mono-label tabular text-[14px] font-medium">
                        {formatINR(tx.amount)}
                      </span>
                      {canSettle && (
                        <button
                          type="button"
                          onClick={() => handleSettleTransfer(tx)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#141312] text-[#F6F4EF] px-3.5 py-1.5 text-[12px] hover:bg-black/85 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Settle Now
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Group Expenses + Settlement History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-2xl border border-black/10 bg-white space-y-4">
          <h2 className="text-[16px] font-medium">Group Expenses ({expenses.length})</h2>
          {expenses.length === 0 ? (
            <p className="text-[13px] text-black/55">No expenses recorded in this group yet.</p>
          ) : (
            <div className="divide-y divide-black/8">
              {expenses.map((exp) => (
                <div key={exp.id} className="py-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[14px] font-medium">{exp.description}</p>
                      <p className="text-[12px] text-black/50">
                        Paid by {exp.paidById === user?.id ? 'You' : exp.paidByName} ·{' '}
                        {EXPENSE_CATEGORY_LABELS[exp.category]} · {formatShortDate(exp.expenseDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono-label tabular text-[14px] font-medium">
                        {formatINR(exp.amount)}
                      </p>
                      <p className="font-mono-label text-[10.5px] uppercase text-black/45">
                        {SPLIT_TYPE_LABELS[exp.splitType]}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {exp.splits.map((s) => (
                      <span
                        key={s.id}
                        className="font-mono-label text-[11px] px-2.5 py-0.5 rounded-full bg-[#FAF9F6] border border-black/10 text-black/70"
                      >
                        {s.userName.split(' ')[0]}: {formatINR(s.owedAmount)}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 p-6 rounded-2xl border border-black/10 bg-white space-y-4">
          <h2 className="text-[16px] font-medium">Group Settlement History</h2>
          {settlements.length === 0 ? (
            <p className="text-[13px] text-black/55">No settlements recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {settlements.map((s) => (
                <div
                  key={s.id}
                  className="p-3.5 rounded-xl border border-black/8 bg-[#FAF9F6] flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-[13.5px] font-medium">
                      {s.paidByName} → {s.paidToName}
                    </p>
                    <p className="font-mono-label text-[11px] text-black/50">{s.status}</p>
                  </div>
                  <span className="font-mono-label tabular text-[13.5px] font-medium">
                    {formatINR(s.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <AddExpenseModal
        open={addExpenseOpen}
        onClose={() => setAddExpenseOpen(false)}
        defaultGroupId={group.id}
        onCreated={() => {
          loadAll();
          triggerRefresh();
        }}
      />
    </div>
  );
}
