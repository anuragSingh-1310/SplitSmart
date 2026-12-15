import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, Plus, Search } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { ApiError } from '../api/client';
import { expenseApi } from '../api/expenseApi';
import type { AppOutletContext } from '../components/app/AppLayout';
import { useAuth } from '../context/AuthContext';
import type { BackendSplitType, ExpenseDto } from '../types/api';
import { formatINR, formatShortDate } from '../utils/currency';
import { EXPENSE_CATEGORY_LABELS, SPLIT_TYPE_LABELS } from '../utils/labels';

export function ExpensesPage() {
  const { openAddExpense, refreshKey } = useOutletContext<AppOutletContext>();
  const { user } = useAuth();

  const [expenses, setExpenses] = useState<ExpenseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [splitFilter, setSplitFilter] = useState<'ALL' | BackendSplitType>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadExpenses = useCallback(() => {
    setLoading(true);
    setError(null);
    expenseApi
      .getMyExpenses()
      .then((res) => {
        setExpenses(res);
        setExpandedId((prev) => prev ?? res[0]?.id ?? null);
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'Unable to load expenses.');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses, refreshKey]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return expenses.filter((e) => {
      const matchesSplit = splitFilter === 'ALL' || e.splitType === splitFilter;
      const groupName = e.groupName ?? 'Personal';
      const catLabel = EXPENSE_CATEGORY_LABELS[e.category] ?? e.category;
      const matchesQ =
        e.description.toLowerCase().includes(q) ||
        catLabel.toLowerCase().includes(q) ||
        groupName.toLowerCase().includes(q);
      return matchesSplit && matchesQ;
    });
  }, [expenses, splitFilter, query]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-black/10">
        <div>
          <p className="font-mono-label text-[11px] uppercase text-black/45">
            Shared &amp; Personal Ledger
          </p>
          <h1 className="text-3xl md:text-4xl font-light tracking-[-0.03em] mt-1">
            Expenses
          </h1>
        </div>

        <button
          type="button"
          onClick={openAddExpense}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#141312] text-[#F6F4EF] px-5 py-2.5 text-[13px] font-medium hover:bg-black/85 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Expense
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-[#E05A47]/40 bg-[#E05A47]/10 text-[13.5px] text-[#B83B2A]"
        >
          {error}
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'EQUAL', 'CUSTOM_AMOUNT', 'PERCENTAGE', 'ITEMIZED'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setSplitFilter(type)}
              className={`px-3.5 py-1.5 rounded-full text-[12px] border cursor-pointer transition-colors ${
                splitFilter === type
                  ? 'border-[#141312] bg-[#141312] text-[#F6F4EF] font-medium'
                  : 'border-black/12 bg-white text-black/65 hover:border-black/30'
              }`}
            >
              {type === 'ALL' ? 'All Splits' : SPLIT_TYPE_LABELS[type]}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-black/40 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search description, group, category..."
            aria-label="Search expenses"
            className="w-full rounded-full border border-black/15 bg-white pl-9 pr-4 py-1.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-[#141312]/15"
          />
        </div>
      </div>

      {loading ? (
        <div className="h-48 rounded-2xl border border-black/10 bg-white animate-pulse" />
      ) : filtered.length === 0 ? (
        <div className="p-12 rounded-2xl border border-black/10 bg-white text-center space-y-2">
          <p className="text-[16px] font-medium">No expenses found</p>
          <p className="text-[13.5px] text-black/55">
            Add your first shared or personal expense to start tracking splits.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-black/10 bg-white divide-y divide-black/8 overflow-hidden">
          {filtered.map((exp) => {
            const expanded = expandedId === exp.id;
            return (
              <div key={exp.id}>
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : exp.id)}
                  className="w-full px-5 md:px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-left hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[14.5px] font-medium">{exp.description}</p>
                      <span className="font-mono-label text-[10px] uppercase px-2 py-0.5 rounded-full border border-black/12 text-black/60">
                        {SPLIT_TYPE_LABELS[exp.splitType]}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-black/50 mt-0.5">
                      {exp.groupName ?? 'Personal Expense'} ·{' '}
                      {EXPENSE_CATEGORY_LABELS[exp.category]} · Paid by{' '}
                      {exp.paidById === user?.id ? 'You' : exp.paidByName} ·{' '}
                      {formatShortDate(exp.expenseDate)}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="font-mono-label tabular text-[15px] font-medium">
                      {formatINR(exp.amount)}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-black/45 transition-transform ${
                        expanded ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                </button>

                {expanded && (
                  <div className="px-5 md:px-6 pb-5 pt-2 bg-[#FAF9F6] border-t border-black/8 space-y-3">
                    <p className="font-mono-label text-[10.5px] uppercase text-black/50">
                      Participant Share Breakdown
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                      {exp.splits.map((s) => (
                        <div
                          key={s.id}
                          className="p-3 rounded-xl border border-black/10 bg-white flex items-center justify-between text-[13px]"
                        >
                          <span className="text-black/75">
                            {s.userId === user?.id ? 'You' : s.userName.split(' ')[0]}
                          </span>
                          <span className="font-mono-label tabular font-medium">
                            {formatINR(s.owedAmount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
