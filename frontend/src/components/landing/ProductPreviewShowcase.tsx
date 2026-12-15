import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { formatINR } from '../../utils/currency';

type PreviewTab = 'overview' | 'groups' | 'settlements';

export function ProductPreviewShowcase() {
  const [tab, setTab] = useState<PreviewTab>('overview');

  return (
    <div className="border border-black/12 bg-white rounded-2xl overflow-hidden shadow-[0_24px_70px_-30px_rgba(20,19,18,0.18)]">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 md:px-7 py-4 border-b border-black/10 bg-[#FAF9F6]">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-black/15" />
            <span className="w-2.5 h-2.5 rounded-full bg-black/15" />
            <span className="w-2.5 h-2.5 rounded-full bg-black/15" />
          </div>
          <span className="font-mono-label text-[11px] text-black/45">
            app.splitsmart.in / workspace
          </span>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-full bg-black/[0.04] border border-black/8">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'groups', label: 'Groups' },
              { id: 'settlements', label: 'Settlements' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1 rounded-full text-[12px] transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-[#141312] text-[#F6F4EF] font-medium'
                  : 'text-black/60 hover:text-black'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 md:p-8">
        {tab === 'overview' && (
          <div className="space-y-7">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-xl border border-black/10 bg-[#FAF9F6]">
                <p className="font-mono-label text-[11px] uppercase text-black/50">
                  Total Tracked (Dec)
                </p>
                <p className="text-3xl font-light tracking-[-0.03em] mt-2 tabular text-[#141312]">
                  {formatINR(48250.0)}
                </p>
                <p className="text-[12px] text-black/50 mt-1">Across active groups &amp; personal</p>
              </div>
              <div className="p-5 rounded-xl border border-black/10 bg-[#FAF9F6]">
                <p className="font-mono-label text-[11px] uppercase text-black/50">
                  You Are Owed
                </p>
                <p className="text-3xl font-light tracking-[-0.03em] mt-2 tabular text-[#059669]">
                  {formatINR(11400.0)}
                </p>
                <p className="text-[12px] text-black/50 mt-1">From simplified transfers</p>
              </div>
              <div className="p-5 rounded-xl border border-black/10 bg-[#FAF9F6]">
                <p className="font-mono-label text-[11px] uppercase text-black/50">You Owe</p>
                <p className="text-3xl font-light tracking-[-0.03em] mt-2 tabular text-[#E05A47]">
                  {formatINR(2750.0)}
                </p>
                <p className="text-[12px] text-black/50 mt-1">Across open group tabs</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-7 border border-black/10 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-[14px] font-medium text-[#141312]">Recent Activity</h4>
                  <span className="font-mono-label text-[11px] text-black/45">LIVE LEDGER</span>
                </div>
                <div className="divide-y divide-black/8 text-[13.5px]">
                  {[
                    {
                      title: 'Coorg Estate Villa Stay',
                      meta: 'Coorg Coffee Retreat · Custom Split',
                      amount: formatINR(16000),
                    },
                    {
                      title: 'Indiranagar Bistro Dinner',
                      meta: 'Friday Bistro · Itemized (4)',
                      amount: formatINR(4800),
                    },
                    {
                      title: 'Client Strategy Lunch',
                      meta: 'Q4 Design Offsite · Percentage',
                      amount: formatINR(6400),
                    },
                  ].map((row) => (
                    <div key={row.title} className="flex items-center justify-between py-3">
                      <div>
                        <p className="font-medium text-[#141312]">{row.title}</p>
                        <p className="text-[12px] text-black/50">{row.meta}</p>
                      </div>
                      <span className="font-mono-label tabular text-[#141312]">{row.amount}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="md:col-span-5 border border-black/10 rounded-xl p-5 flex flex-col justify-between bg-[#FAF9F6]">
                <div>
                  <h4 className="text-[14px] font-medium text-[#141312] mb-3">
                    Category Allocation
                  </h4>
                  <div className="space-y-3 text-[12.5px]">
                    {[
                      { label: 'Accommodation & Trips', pct: 42, color: 'bg-[#141312]' },
                      { label: 'Food & Dining', pct: 26, color: 'bg-[#059669]' },
                      { label: 'Work & Client', pct: 18, color: 'bg-[#D97706]' },
                      { label: 'Home & Utilities', pct: 14, color: 'bg-black/40' },
                    ].map((cat) => (
                      <div key={cat.label}>
                        <div className="flex justify-between mb-1">
                          <span className="text-black/70">{cat.label}</span>
                          <span className="font-mono-label tabular text-black/60">{cat.pct}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-black/8 overflow-hidden">
                          <div className={`h-full ${cat.color}`} style={{ width: `${cat.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <Link
                  to="/signup"
                  className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#141312] text-[#F6F4EF] py-2.5 px-4 text-[13px] font-medium hover:bg-black/85 transition-colors"
                >
                  Create Account &amp; Start
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {tab === 'groups' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                name: 'Coorg Coffee Retreat',
                cat: 'Trip',
                members: 4,
                total: formatINR(22400),
                net: `+${formatINR(9500)}`,
                positive: true,
              },
              {
                name: 'Q4 Design Offsite — BLR',
                cat: 'Work',
                members: 4,
                total: formatINR(6400),
                net: `-${formatINR(1600)}`,
                positive: false,
              },
              {
                name: 'Indiranagar Apt 4B',
                cat: 'Home & Roommates',
                members: 3,
                total: formatINR(14500),
                net: `+${formatINR(3200)}`,
                positive: true,
              },
            ].map((g) => (
              <div
                key={g.name}
                className="p-5 rounded-xl border border-black/10 bg-[#FAF9F6] flex flex-col justify-between gap-6"
              >
                <div>
                  <span className="font-mono-label text-[10.5px] uppercase px-2.5 py-1 rounded-full border border-black/12 text-black/65">
                    {g.cat}
                  </span>
                  <h4 className="text-[17px] font-medium text-[#141312] mt-3">{g.name}</h4>
                  <p className="text-[12.5px] text-black/50 mt-1">
                    {g.members} members · {g.total} logged
                  </p>
                </div>
                <div className="pt-3 border-t border-black/10 flex items-center justify-between">
                  <span className="text-[12px] text-black/50">Your net</span>
                  <span
                    className={`font-mono-label tabular text-[13.5px] font-medium ${
                      g.positive ? 'text-[#059669]' : 'text-[#E05A47]'
                    }`}
                  >
                    {g.net}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'settlements' && (
          <div className="space-y-3">
            {[
              {
                from: 'Elena Vance',
                to: 'Aarav Mehta',
                group: 'Coorg Coffee Retreat',
                amount: formatINR(5300),
              },
              {
                from: 'Marcus Chen',
                to: 'Aarav Mehta',
                group: 'Coorg Coffee Retreat',
                amount: formatINR(4200),
              },
              {
                from: 'Aarav Mehta',
                to: 'Marcus Chen',
                group: 'Q4 Design Offsite',
                amount: formatINR(1600),
              },
            ].map((s) => (
              <div
                key={`${s.from}-${s.to}-${s.group}`}
                className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-black/10 bg-[#FAF9F6]"
              >
                <div>
                  <p className="text-[14px] font-medium text-[#141312]">
                    {s.from} pays {s.to}
                  </p>
                  <p className="text-[12px] text-black/50">{s.group}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-mono-label tabular text-[14px] text-[#141312]">
                    {s.amount}
                  </span>
                  <Link
                    to="/app/settlements"
                    className="inline-flex items-center gap-1.5 text-[12px] px-3 py-1.5 rounded-full border border-black/15 hover:bg-[#141312] hover:text-white transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Settle in App
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
