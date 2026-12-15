import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, History } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { ApiError } from '../api/client';
import { dashboardApi } from '../api/dashboardApi';
import { settlementApi } from '../api/settlementApi';
import type { AppOutletContext } from '../components/app/AppLayout';
import { useAuth } from '../context/AuthContext';
import type { DashboardDto, SettlementDto, SuggestedTransferDto } from '../types/api';
import { formatINR, formatShortDate } from '../utils/currency';
import { GROUP_CATEGORY_LABELS } from '../utils/labels';

export function SettlementsPage() {
  const { user } = useAuth();
  const { refreshKey, triggerRefresh } = useOutletContext<AppOutletContext>();

  const [suggested, setSuggested] = useState<SuggestedTransferDto[]>([]);
  const [settlements, setSettlements] = useState<SettlementDto[]>([]);
  const [dashboard, setDashboard] = useState<DashboardDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sugs, hist, dash] = await Promise.all([
        settlementApi.getSuggestedTransfers(),
        settlementApi.getMySettlements(),
        dashboardApi.getDashboard(),
      ]);
      setSuggested(sugs);
      setSettlements(hist);
      setDashboard(dash);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load settlements.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll, refreshKey]);

  const handleCreateSettlement = async (
    tx: SuggestedTransferDto,
    completeImmediately: boolean
  ) => {
    const key = `${tx.groupId}-${tx.fromUserId}-${tx.toUserId}`;
    setBusyKey(key);
    setError(null);
    setFeedback(null);
    try {
      await settlementApi.createSettlement({
        groupId: tx.groupId,
        paidById: tx.fromUserId,
        paidToId: tx.toUserId,
        amount: tx.amount,
        completeImmediately,
      });
      setFeedback(
        completeImmediately
          ? `Settled ${formatINR(tx.amount)} in ${tx.groupName}.`
          : `Recorded pending settlement of ${formatINR(tx.amount)}.`
      );
      await loadAll();
      triggerRefresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to record settlement.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleCompletePending = async (settlementId: string) => {
    setBusyKey(settlementId);
    setError(null);
    setFeedback(null);
    try {
      await settlementApi.completeSettlement(settlementId);
      setFeedback('Settlement marked as completed.');
      await loadAll();
      triggerRefresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to complete settlement.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-black/10">
        <p className="font-mono-label text-[11px] uppercase text-black/45">
          Debt Simplification &amp; Payouts
        </p>
        <h1 className="text-3xl md:text-4xl font-light tracking-[-0.03em] mt-1">
          Settlements
        </h1>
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

      {loading ? (
        <div className="h-56 rounded-2xl border border-black/10 bg-white animate-pulse" />
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 p-6 rounded-2xl border border-black/10 bg-white space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[16px] font-medium">
                    Suggested Transfers (Who Owes Whom)
                  </h2>
                  <p className="text-[12.5px] text-black/50">
                    Minimum transfers required to clear open group balances
                  </p>
                </div>
                <span className="font-mono-label text-[11px] text-black/50">
                  {suggested.length} OPEN
                </span>
              </div>

              {suggested.length === 0 ? (
                <div className="p-8 rounded-xl border border-black/10 bg-[#FAF9F6] text-center space-y-1">
                  <p className="text-[15px] font-medium text-[#059669]">All accounts settled</p>
                  <p className="text-[13px] text-black/55">
                    Every shared expense across your groups is currently balanced.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {suggested.map((tx, idx) => {
                    const key = `${tx.groupId}-${tx.fromUserId}-${tx.toUserId}`;
                    const involvesYou =
                      tx.fromUserId === user?.id || tx.toUserId === user?.id;

                    return (
                      <div
                        key={`${key}-${idx}`}
                        className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4 ${
                          involvesYou
                            ? 'border-black/15 bg-[#FAF9F6]'
                            : 'border-black/10 bg-white'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-[14.5px]">
                            <span className="font-medium">
                              {tx.fromUserId === user?.id ? 'You' : tx.fromUserName}
                            </span>
                            <ArrowRight className="w-4 h-4 text-[#059669]" />
                            <span className="font-medium">
                              {tx.toUserId === user?.id ? 'You' : tx.toUserName}
                            </span>
                          </div>
                          <p className="text-[12px] text-black/50">{tx.groupName}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono-label tabular text-[15px] font-medium mr-2">
                            {formatINR(tx.amount)}
                          </span>
                          {involvesYou && (
                            <>
                              <button
                                type="button"
                                disabled={busyKey === key}
                                onClick={() => handleCreateSettlement(tx, false)}
                                className="inline-flex items-center gap-1 rounded-full border border-black/15 px-3 py-1.5 text-[12px] hover:bg-black/5 cursor-pointer disabled:opacity-50"
                              >
                                <Clock className="w-3.5 h-3.5" />
                                Record Pending
                              </button>
                              <button
                                type="button"
                                disabled={busyKey === key}
                                onClick={() => handleCreateSettlement(tx, true)}
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#141312] text-[#F6F4EF] px-4 py-1.5 text-[12.5px] font-medium hover:bg-black/85 cursor-pointer disabled:opacity-50"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Mark as Paid
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="lg:col-span-5 p-6 rounded-2xl border border-black/10 bg-white space-y-4">
              <h2 className="text-[16px] font-medium">Your Group Balances</h2>
              {(dashboard?.activeGroups.length ?? 0) === 0 ? (
                <p className="text-[13.5px] text-black/50">No active group balances yet.</p>
              ) : (
                <div className="divide-y divide-black/8">
                  {dashboard?.activeGroups.map((g) => (
                    <div key={g.id} className="py-3 flex items-center justify-between">
                      <div>
                        <p className="text-[13.5px] font-medium">{g.name}</p>
                        <p className="text-[11.5px] text-black/50">
                          {GROUP_CATEGORY_LABELS[g.category]} · {g.memberCount} members
                        </p>
                      </div>
                      <span
                        className={`font-mono-label tabular text-[13.5px] font-medium ${
                          g.yourNetBalance > 0.01
                            ? 'text-[#059669]'
                            : g.yourNetBalance < -0.01
                              ? 'text-[#E05A47]'
                              : 'text-black/45'
                        }`}
                      >
                        {Math.abs(g.yourNetBalance) < 0.01
                          ? 'Settled'
                          : formatINR(g.yourNetBalance, true)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="p-6 rounded-2xl border border-black/10 bg-white space-y-4">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-black/55" />
              <h2 className="text-[16px] font-medium">Settlement History</h2>
            </div>

            {settlements.length === 0 ? (
              <p className="text-[13.5px] text-black/55">No settlement records yet.</p>
            ) : (
              <div className="divide-y divide-black/8">
                {settlements.map((record) => (
                  <div
                    key={record.id}
                    className="py-3.5 flex flex-wrap items-center justify-between gap-4 text-[13.5px]"
                  >
                    <div>
                      <p className="font-medium">
                        {record.paidById === user?.id ? 'You' : record.paidByName} paid{' '}
                        {record.paidToId === user?.id ? 'You' : record.paidToName}
                      </p>
                      <p className="text-[12px] text-black/50">
                        {record.groupName} · Recorded {formatShortDate(record.createdAt.slice(0, 10))}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`font-mono-label text-[11px] uppercase px-2.5 py-0.5 rounded-full ${
                          record.status === 'COMPLETED'
                            ? 'bg-[#059669]/12 text-[#059669]'
                            : 'bg-amber-500/15 text-amber-800'
                        }`}
                      >
                        {record.status}
                      </span>
                      <span className="font-mono-label tabular font-medium">
                        {formatINR(record.amount)}
                      </span>
                      {record.status === 'PENDING' && (
                        <button
                          type="button"
                          disabled={busyKey === record.id}
                          onClick={() => handleCompletePending(record.id)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#141312] text-[#F6F4EF] px-3 py-1 text-[11.5px] hover:bg-black/85 cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Complete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
