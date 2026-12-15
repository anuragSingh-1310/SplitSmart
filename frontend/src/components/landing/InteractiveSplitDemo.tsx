import { useMemo, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import type { SplitType } from '../../types/domain';
import { formatINR, roundCurrency } from '../../utils/currency';
import { computeEqualSplits, simplifyNetBalances } from '../../utils/splitEngine';

interface DemoPreset {
  id: string;
  label: string;
  context: string;
  total: number;
  paidById: string;
  defaultMode: SplitType;
  items: Array<{ id: string; name: string; price: number; assignedIds: string[] }>;
}

const DEMO_PEOPLE = [
  { id: 'p1', name: 'Aarav', initials: 'AM' },
  { id: 'p2', name: 'Elena', initials: 'EV' },
  { id: 'p3', name: 'Marcus', initials: 'MC' },
  { id: 'p4', name: 'Priya', initials: 'PN' },
];

const PRESETS: DemoPreset[] = [
  {
    id: 'bistro',
    label: 'Bistro Dinner',
    context: 'Food & Outing',
    total: 4800.0,
    paidById: 'p1',
    defaultMode: 'ITEMIZED',
    items: [
      { id: 'i1', name: 'Shared Mezze & Bread', price: 880, assignedIds: ['p1', 'p2', 'p3', 'p4'] },
      { id: 'i2', name: 'Signature Mains x2', price: 2120, assignedIds: ['p1', 'p3'] },
      { id: 'i3', name: 'Truffle Risotto & Salad', price: 1080, assignedIds: ['p2', 'p4'] },
      { id: 'i4', name: 'Artisanal Beverages', price: 720, assignedIds: ['p2', 'p3'] },
    ],
  },
  {
    id: 'cabin',
    label: 'Coorg Villa',
    context: 'Trip',
    total: 16000.0,
    paidById: 'p2',
    defaultMode: 'EQUAL',
    items: [
      { id: 'i5', name: '2-Night Plantation Stay', price: 13200, assignedIds: ['p1', 'p2', 'p3', 'p4'] },
      { id: 'i6', name: 'Estate Supplies & Coffee', price: 2800, assignedIds: ['p1', 'p2', 'p3', 'p4'] },
    ],
  },
  {
    id: 'offsite',
    label: 'Client Lunch',
    context: 'Work',
    total: 6400.0,
    paidById: 'p3',
    defaultMode: 'PERCENTAGE',
    items: [
      { id: 'i7', name: 'Working Lunch & Espresso', price: 6400, assignedIds: ['p1', 'p2', 'p3', 'p4'] },
    ],
  },
];

export function InteractiveSplitDemo() {
  const [presetId, setPresetId] = useState<string>('bistro');
  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];

  const [mode, setMode] = useState<SplitType>(preset.defaultMode);
  const [total, setTotal] = useState<number>(preset.total);
  const [paidById, setPaidById] = useState<string>(preset.paidById);
  const [activeMemberIds, setActiveMemberIds] = useState<string[]>(['p1', 'p2', 'p3', 'p4']);
  const [percentages, setPercentages] = useState<Record<string, number>>({
    p1: 35,
    p2: 25,
    p3: 25,
    p4: 15,
  });

  const handleSelectPreset = (next: DemoPreset) => {
    setPresetId(next.id);
    setMode(next.defaultMode);
    setTotal(next.total);
    setPaidById(next.paidById);
    setActiveMemberIds(['p1', 'p2', 'p3', 'p4']);
  };

  const toggleMember = (id: string) => {
    setActiveMemberIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 2 ? prev.filter((m) => m !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const { shares, transfers } = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of DEMO_PEOPLE) map[p.id] = 0;

    if (mode === 'EQUAL') {
      for (const s of computeEqualSplits(total, activeMemberIds)) {
        map[s.memberId] = s.amount;
      }
    } else if (mode === 'PERCENTAGE') {
      const activeSum = activeMemberIds.reduce((acc, id) => acc + (percentages[id] ?? 0), 0) || 1;
      for (const id of activeMemberIds) {
        const normalized = ((percentages[id] ?? 0) / activeSum) * 100;
        map[id] = roundCurrency((total * normalized) / 100);
      }
    } else if (mode === 'ITEMIZED') {
      const scale = preset.total > 0 ? total / preset.total : 1;
      for (const item of preset.items) {
        const validAssignees = item.assignedIds.filter((id) => activeMemberIds.includes(id));
        const targets = validAssignees.length > 0 ? validAssignees : activeMemberIds;
        const splits = computeEqualSplits(roundCurrency(item.price * scale), targets);
        for (const s of splits) {
          map[s.memberId] = roundCurrency((map[s.memberId] ?? 0) + s.amount);
        }
      }
    } else {
      const weights: Record<string, number> = { p1: 0.32, p2: 0.28, p3: 0.22, p4: 0.18 };
      const activeWeight = activeMemberIds.reduce((a, id) => a + (weights[id] ?? 0.25), 0) || 1;
      for (const id of activeMemberIds) {
        map[id] = roundCurrency((total * (weights[id] ?? 0.25)) / activeWeight);
      }
    }

    const net: Record<string, number> = {};
    for (const p of DEMO_PEOPLE) {
      const paid = p.id === paidById ? total : 0;
      net[p.id] = roundCurrency(paid - (map[p.id] ?? 0));
    }

    return {
      shares: map,
      transfers: simplifyNetBalances(net, preset.id),
    };
  }, [mode, total, paidById, activeMemberIds, percentages, preset]);

  const payerName = DEMO_PEOPLE.find((p) => p.id === paidById)?.name ?? 'Aarav';

  return (
    <div className="border border-white/15 bg-[#111318] rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#10B981]" />
          <span className="font-mono-label text-[11px] uppercase tracking-wider text-white/70">
            Live Split Engine
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectPreset(p)}
              className={`px-3 py-1 rounded-full text-[12px] transition-colors cursor-pointer ${
                presetId === p.id
                  ? 'bg-[#F3F0EA] text-[#090A0D] font-medium'
                  : 'text-white/60 hover:text-white border border-white/10'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
        <div className="lg:col-span-7 p-5 md:p-6 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono-label text-[10.5px] uppercase text-white/45 mb-1">
                {preset.context} · Paid by {payerName}
              </p>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl md:text-4xl font-light tracking-[-0.03em] text-[#F3F0EA] tabular">
                  {formatINR(total)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="demo-total-range" className="sr-only">
                Adjust demo bill amount
              </label>
              <input
                id="demo-total-range"
                type="range"
                min={1000}
                max={20000}
                step={200}
                value={total}
                onChange={(e) => setTotal(Number(e.target.value))}
                className="w-28 accent-[#10B981] cursor-pointer"
              />
              <select
                aria-label="Select who paid"
                value={paidById}
                onChange={(e) => setPaidById(e.target.value)}
                className="bg-[#090A0D] border border-white/15 rounded-md px-2.5 py-1.5 text-[12px] text-[#F3F0EA]"
              >
                {DEMO_PEOPLE.map((p) => (
                  <option key={p.id} value={p.id}>
                    Paid by {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5 p-1 rounded-lg bg-[#090A0D] border border-white/10">
            {(
              [
                { id: 'EQUAL', label: 'Equal' },
                { id: 'ITEMIZED', label: 'Item-wise' },
                { id: 'PERCENTAGE', label: 'Percent' },
                { id: 'CUSTOM', label: 'Custom' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`py-1.5 rounded-md text-[12px] transition-colors cursor-pointer ${
                  mode === tab.id
                    ? 'bg-white/12 text-[#F3F0EA] font-medium'
                    : 'text-white/50 hover:text-white/80'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono-label text-white/45 uppercase">
              <span>Participants ({activeMemberIds.length}/4)</span>
              <span>Calculated share</span>
            </div>

            <div className="divide-y divide-white/8 border-t border-b border-white/10">
              {DEMO_PEOPLE.map((person) => {
                const active = activeMemberIds.includes(person.id);
                const share = shares[person.id] ?? 0;
                return (
                  <div
                    key={person.id}
                    className={`flex items-center justify-between py-2.5 transition-opacity ${
                      active ? 'opacity-100' : 'opacity-40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleMember(person.id)}
                      className="flex items-center gap-3 text-left cursor-pointer"
                    >
                      <span
                        className={`w-5 h-5 rounded-full grid place-items-center border text-[10px] ${
                          active
                            ? 'border-[#10B981] bg-[#10B981]/20 text-[#34D399]'
                            : 'border-white/20 text-transparent'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </span>
                      <span className="text-[13.5px] text-[#F3F0EA]">{person.name}</span>
                      {person.id === paidById && (
                        <span className="font-mono-label text-[10px] px-2 py-0.5 rounded-full border border-[#10B981]/40 text-[#34D399]">
                          Payer
                        </span>
                      )}
                    </button>

                    <div className="flex items-center gap-3">
                      {mode === 'PERCENTAGE' && active && (
                        <input
                          type="number"
                          min={0}
                          max={100}
                          aria-label={`${person.name} percentage`}
                          value={percentages[person.id] ?? 0}
                          onChange={(e) =>
                            setPercentages((prev) => ({
                              ...prev,
                              [person.id]: Math.max(0, Number(e.target.value)),
                            }))
                          }
                          className="w-14 bg-[#090A0D] border border-white/15 rounded px-2 py-0.5 text-right text-[12px] tabular text-white/85"
                        />
                      )}
                      <span className="font-mono-label text-[13px] tabular text-[#F3F0EA]">
                        {formatINR(share)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 p-5 md:p-6 bg-[#090A0D]/55 flex flex-col justify-between gap-5">
          <div>
            <p className="font-mono-label text-[10.5px] uppercase text-[#34D399] mb-2">
              Simplified Settlement
            </p>
            <p className="text-[13px] text-white/60 leading-relaxed mb-4">
              SplitSmart resolves circular IOUs into the fewest possible transfers.
            </p>

            <div className="space-y-2.5">
              {transfers.length === 0 ? (
                <p className="text-[13px] text-white/50 py-4 border-t border-white/10">
                  Everyone is settled up.
                </p>
              ) : (
                transfers.map((tx) => {
                  const from = DEMO_PEOPLE.find((p) => p.id === tx.fromMemberId)?.name ?? '';
                  const to = DEMO_PEOPLE.find((p) => p.id === tx.toMemberId)?.name ?? '';
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between py-2.5 px-3 rounded-lg border border-white/10 bg-[#111318]"
                    >
                      <div className="flex items-center gap-2 text-[13px] text-[#F3F0EA]">
                        <span>{from}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#10B981]" />
                        <span>{to}</span>
                      </div>
                      <span className="font-mono-label text-[13px] tabular text-[#34D399]">
                        {formatINR(tx.amount)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] font-mono-label text-white/45">
            <span>{transfers.length} transfers total</span>
            <span>Zero rounding drift</span>
          </div>
        </div>
      </div>
    </div>
  );
}
