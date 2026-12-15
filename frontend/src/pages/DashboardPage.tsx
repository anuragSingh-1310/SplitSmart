import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, ArrowUpRight, Plus, Users } from 'lucide-react';
import { ApiError } from '../api/client';
import { dashboardApi } from '../api/dashboardApi';
import type { AppOutletContext } from '../components/app/AppLayout';
import { useAuth } from '../context/AuthContext';
import type { DashboardDto } from '../types/api';
import { formatINR, formatShortDate } from '../utils/currency';
import {
  EXPENSE_CATEGORY_LABELS,
  GROUP_CATEGORY_LABELS,
  SPLIT_TYPE_LABELS,
} from '../utils/labels';

const CATEGORY_COLORS = [
  '#141312',
  '#059669',
  '#D97706',
  '#4F46E5',
  '#E05A47',
  '#6B7280',
];

export function DashboardPage() {
  const { openAddExpense, refreshKey } = useOutletContext<AppOutletContext>();
  const { user } = useAuth();

  const [data, setData] = useState<DashboardDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    dashboardApi
      .getDashboard()
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Failed to load dashboard data.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const categoryChartData =
    data?.categorySpending.map((c) => ({
      name: EXPENSE_CATEGORY_LABELS[c.category] ?? c.category,
      value: Number(c.amount),
    })) ?? [];

  const monthlyChartData =
    data?.monthlySpending.map((m) => ({
      month: m.month,
      shared: Number(m.shared),
      personal: Number(m.personal),
    })) ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-black/10">
        <div>
          <p className="font-mono-label text-[11px] uppercase text-black/45">
            Financial Overview · {user?.fullName}
          </p>
          <h1 className="text-3xl md:text-4xl font-light tracking-[-0.03em] mt-1">
            Dashboard
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/app/settlements"
            className="px-4 py-2 rounded-full border border-black/15 text-[13px] hover:bg-black/5 transition-colors"
          >
            View Settlements
          </Link>
          <button
            type="button"
            onClick={openAddExpense}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#141312] text-[#F6F4EF] px-4 py-2 text-[13px] font-medium hover:bg-black/85 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Quick Add Expense
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-[#E05A47]/40 bg-[#E05A47]/10 text-[13.5px] text-[#B83B2A]"
        >
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl border border-black/10 bg-white animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          <section
            aria-label="Summary metrics"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <div className="p-5 rounded-2xl border border-black/10 bg-white">
              <p className="font-mono-label text-[10.5px] uppercase text-black/50">
                Total Expenses
              </p>
              <p className="text-3xl font-light tracking-[-0.03em] mt-2 tabular">
                {formatINR(data?.totalExpenses ?? 0)}
              </p>
              <p className="text-[12px] text-black/50 mt-1.5">
                {data?.totalExpensesCount ?? 0} recorded entries
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-black/10 bg-white">
              <p className="font-mono-label text-[10.5px] uppercase text-black/50">
                Amount You Owe
              </p>
              <p className="text-3xl font-light tracking-[-0.03em] mt-2 tabular text-[#E05A47]">
                {formatINR(data?.amountYouOwe ?? 0)}
              </p>
              <p className="text-[12px] text-black/50 mt-1.5">Across open group tabs</p>
            </div>

            <div className="p-5 rounded-2xl border border-black/10 bg-white">
              <p className="font-mono-label text-[10.5px] uppercase text-black/50">
                Others Owe You
              </p>
              <p className="text-3xl font-light tracking-[-0.03em] mt-2 tabular text-[#059669]">
                {formatINR(data?.amountOwedToYou ?? 0)}
              </p>
              <p className="text-[12px] text-black/50 mt-1.5">Pending group receivables</p>
            </div>

            <div className="p-5 rounded-2xl border border-black/10 bg-[#141312] text-[#F6F4EF]">
              <p className="font-mono-label text-[10.5px] uppercase text-white/55">Net Position</p>
              <p className="text-3xl font-light tracking-[-0.03em] mt-2 tabular text-[#34D399]">
                {formatINR(data?.netPosition ?? 0, true)}
              </p>
              <p className="text-[12px] text-white/60 mt-1.5">
                {(data?.netPosition ?? 0) >= 0
                  ? 'Overall positive balance'
                  : 'Overall net payable'}
              </p>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-2xl border border-black/10 bg-white space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[16px] font-medium">Monthly Spending Overview</h2>
                  <p className="text-[12.5px] text-black/50">
                    Shared group activity vs. personal expenses (INR)
                  </p>
                </div>
                <div className="flex items-center gap-4 font-mono-label text-[11px] text-black/60">
                  <span className="inline-flex items-center gap-1.5">
                    <i className="w-2.5 h-2.5 rounded-full bg-[#141312] inline-block" /> Shared
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="w-2.5 h-2.5 rounded-full bg-[#059669] inline-block" /> Personal
                  </span>
                </div>
              </div>

              {monthlyChartData.length === 0 ? (
                <div className="h-64 grid place-items-center text-[13.5px] text-black/50 border border-dashed border-black/12 rounded-xl">
                  Record an expense to see monthly cash flow trends.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={monthlyChartData}
                      margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="sharedFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#141312" stopOpacity={0.14} />
                          <stop offset="95%" stopColor="#141312" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="personalFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#059669" stopOpacity={0.18} />
                          <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(20,19,18,0.08)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 11, fill: 'rgba(20,19,18,0.55)' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: 'rgba(20,19,18,0.55)' }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => `₹${v}`}
                      />
                      <Tooltip
                        formatter={(v) => formatINR(Number(v))}
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid rgba(20,19,18,0.12)',
                          backgroundColor: '#FAF9F6',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="shared"
                        name="Shared"
                        stroke="#141312"
                        strokeWidth={2}
                        fill="url(#sharedFill)"
                      />
                      <Area
                        type="monotone"
                        dataKey="personal"
                        name="Personal"
                        stroke="#059669"
                        strokeWidth={2}
                        fill="url(#personalFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 p-6 rounded-2xl border border-black/10 bg-white space-y-5">
              <div>
                <h2 className="text-[16px] font-medium">Category Breakdown</h2>
                <p className="text-[12.5px] text-black/50">Distribution across expense types</p>
              </div>

              {categoryChartData.length === 0 ? (
                <div className="h-48 grid place-items-center text-[13.5px] text-black/50 border border-dashed border-black/12 rounded-xl">
                  No category spending recorded yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 items-center gap-4">
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryChartData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={48}
                          outerRadius={76}
                          paddingAngle={2}
                          isAnimationActive={false}
                        >
                          {categoryChartData.map((entry, idx) => (
                            <Cell
                              key={entry.name}
                              fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(val) => formatINR(Number(val))}
                          contentStyle={{
                            borderRadius: '10px',
                            border: '1px solid rgba(20,19,18,0.12)',
                            fontSize: '12px',
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-2.5 text-[12.5px]">
                    {categoryChartData.slice(0, 5).map((cat, idx) => (
                      <div key={cat.name} className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{
                              backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
                            }}
                          />
                          <span className="truncate text-black/75">{cat.name}</span>
                        </div>
                        <span className="font-mono-label tabular text-[#141312]">
                          {formatINR(cat.value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-2xl border border-black/10 bg-white space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-medium">Recent Transactions</h2>
                <Link
                  to="/app/expenses"
                  className="inline-flex items-center gap-1 text-[12.5px] text-black/60 hover:text-black"
                >
                  All expenses <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {(data?.recentExpenses.length ?? 0) === 0 ? (
                <div className="py-8 text-center text-[13.5px] text-black/50">
                  No expenses recorded yet. Click Quick Add Expense to log your first entry.
                </div>
              ) : (
                <div className="divide-y divide-black/8">
                  {data?.recentExpenses.map((exp) => (
                    <div key={exp.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[14px] font-medium truncate">{exp.description}</p>
                        <p className="text-[12px] text-black/50">
                          {exp.groupName ?? 'Personal Ledger'} · Paid by{' '}
                          {exp.paidById === user?.id ? 'You' : exp.paidByName.split(' ')[0]} ·{' '}
                          {formatShortDate(exp.expenseDate)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono-label text-[14px] tabular font-medium">
                          {formatINR(exp.amount)}
                        </p>
                        <p className="font-mono-label text-[10.5px] uppercase text-black/45">
                          {SPLIT_TYPE_LABELS[exp.splitType]}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 p-6 rounded-2xl border border-black/10 bg-white space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-medium">Active Groups</h2>
                <Link
                  to="/app/groups"
                  className="inline-flex items-center gap-1 text-[12.5px] text-black/60 hover:text-black"
                >
                  Manage <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {(data?.activeGroups.length ?? 0) === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <p className="text-[13.5px] text-black/50">You haven’t joined any groups yet.</p>
                  <Link
                    to="/app/groups"
                    className="inline-block text-[13px] font-medium text-[#059669] hover:underline"
                  >
                    Create your first group →
                  </Link>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {data?.activeGroups.slice(0, 4).map((group) => (
                    <Link
                      key={group.id}
                      to={`/app/groups/${group.id}`}
                      className="flex items-center justify-between p-3.5 rounded-xl border border-black/10 bg-[#FAF9F6] hover:border-black/25 transition-colors group"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[14px] font-medium truncate">{group.name}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-black/30 group-hover:text-black transition-colors shrink-0" />
                        </div>
                        <p className="text-[12px] text-black/50 flex items-center gap-1.5 mt-0.5">
                          <Users className="w-3 h-3" /> {group.memberCount}{' '}
                          {group.memberCount === 1 ? 'member' : 'members'} ·{' '}
                          {GROUP_CATEGORY_LABELS[group.category]}
                        </p>
                      </div>

                      <span
                        className={`font-mono-label text-[13px] tabular font-medium shrink-0 ${
                          group.yourNetBalance > 0.01
                            ? 'text-[#059669]'
                            : group.yourNetBalance < -0.01
                              ? 'text-[#E05A47]'
                              : 'text-black/50'
                        }`}
                      >
                        {Math.abs(group.yourNetBalance) < 0.01
                          ? 'Settled'
                          : formatINR(group.yourNetBalance, true)}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
