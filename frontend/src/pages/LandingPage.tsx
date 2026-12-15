import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Compass, Briefcase, Utensils, Wallet } from 'lucide-react';
import { EditorialReveal, StaggeredHeadline } from '../components/common/EditorialReveal';
import { ChapterRail, type ChapterMeta } from '../components/landing/ChapterRail';
import { EditorialFooter } from '../components/landing/EditorialFooter';
import { InteractiveSplitDemo } from '../components/landing/InteractiveSplitDemo';
import { LandingNav } from '../components/landing/LandingNav';
import { ProductPreviewShowcase } from '../components/landing/ProductPreviewShowcase';

const CHAPTERS: ChapterMeta[] = [
  { id: 'hero', num: '00', label: 'Overview' },
  { id: 'trips', num: '01', label: 'Trips' },
  { id: 'work', num: '02', label: 'Work' },
  { id: 'food', num: '03', label: 'Food & Outings' },
  { id: 'personal', num: '04', label: 'Home & Personal' },
  { id: 'how-it-works', num: '05', label: 'How It Works' },
  { id: 'preview', num: '06', label: 'Preview' },
];

const HOW_STEPS = [
  {
    step: '01',
    title: 'Capture in seconds',
    detail:
      'Log who paid, pick the group or keep it personal, and attach line items or categories without breaking conversation.',
    ledger: [
      { label: 'Hotel — Aarav paid', value: '₹12,000.00' },
      { label: 'Train — Elena paid', value: '₹4,200.00' },
      { label: 'Dinner — Marcus paid', value: '₹2,700.00' },
    ],
  },
  {
    step: '02',
    title: 'Split by exact reality',
    detail:
      'Choose Equal, Exact Amount, Percentage, or Item-wise assignment. SplitSmart guarantees paise reconcile cleanly.',
    ledger: [
      { label: 'Equal 3-way stay', value: '₹4,000.00 / ea' },
      { label: 'Itemized dinner shares', value: '₹720 / ₹980 / ₹1,000' },
      { label: 'Rounding variance', value: '₹0.00' },
    ],
  },
  {
    step: '03',
    title: 'Settle in fewest transfers',
    detail:
      'Our debt-simplification engine nets out circular balances so a 12-expense weekend settles in 2 crisp payments.',
    ledger: [
      { label: 'Marcus → Aarav', value: '₹3,600.00' },
      { label: 'Elena → Aarav', value: '₹2,100.00' },
      { label: 'Transfers eliminated', value: '67% fewer' },
    ],
  },
];

export function LandingPage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [howStep, setHowStep] = useState(0);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    const handleScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? window.scrollY / docHeight : 0;
      setScrollProgress(ratio);

      const mid = window.innerHeight * 0.42;
      let current = 0;
      CHAPTERS.forEach((ch, idx) => {
        const el = sectionRefs.current[ch.id];
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.top <= mid) {
          current = idx;
        }
      });
      setActiveIndex(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const lightSurface = activeIndex >= 6;

  return (
    <div className="bg-[#090A0D] text-[#F3F0EA] min-h-screen">
      <LandingNav
        activeChapterIndex={activeIndex}
        totalChapters={CHAPTERS.length - 1}
        lightSurface={lightSurface}
      />

      <ChapterRail
        chapters={CHAPTERS}
        activeIndex={activeIndex}
        progress={scrollProgress}
        lightSurface={lightSurface}
        hiddenOnFooter={scrollProgress > 0.92}
      />

      <main>
        {/* CHAPTER 00 — HERO */}
        <section
          id="hero"
          ref={(el) => {
            sectionRefs.current.hero = el;
          }}
          className="relative pt-28 pb-20 md:pt-36 md:pb-28 border-b border-white/10"
          style={{ paddingInline: 'var(--gutter)' }}
        >
          <div className="mx-auto max-w-[1140px] lg:pr-12 space-y-14">
            <EditorialReveal className="reveal-on space-y-7 max-w-4xl">
              <div className="flex items-center gap-3.5 font-mono-label text-[11px] uppercase text-white/60">
                <span className="text-[#34D399]">00</span>
                <span className="ch-rule" />
                <span>Shared & Personal Ledger</span>
              </div>

              <h1 className="text-[clamp(2.5rem,5.4vw,5.25rem)] font-light tracking-[-0.04em] leading-[0.96] text-[#F3F0EA]">
                Good times. Shared expenses.{' '}
                <span className="font-editorial-italic text-white/80">Zero awkward math.</span>
              </h1>

              <p className="text-[clamp(1rem,1.3vw,1.25rem)] text-white/68 max-w-2xl leading-relaxed font-light">
                SplitSmart turns group trips, client dinners, shared apartments, and personal
                spending into a calm, auditable ledger—so everyone knows what’s fair in seconds.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-2 rounded-full bg-[#F3F0EA] text-[#090A0D] px-6 py-3 text-[13.5px] font-medium hover:bg-white transition-colors"
                >
                  Create Free Account
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/app"
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-[13.5px] text-[#F3F0EA] hover:border-white/50 transition-colors"
                >
                  Open Workspace
                </Link>
              </div>
            </EditorialReveal>

            {/* Visually grounded interactive split demonstration */}
            <div className="pt-2">
              <InteractiveSplitDemo />
            </div>

            <div className="hidden md:flex flex-col items-center gap-2.5 pt-4 text-white/45">
              <span className="font-mono-label text-[10px] uppercase tracking-widest">Scroll</span>
              <div className="scroll-cue-track" />
            </div>
          </div>
        </section>

        {/* CHAPTER 01 — TRIPS */}
        <section
          id="trips"
          ref={(el) => {
            sectionRefs.current.trips = el;
          }}
          className="py-24 md:py-32 border-b border-white/10"
          style={{ paddingInline: 'var(--gutter)' }}
        >
          <EditorialReveal className="mx-auto max-w-[1140px] lg:pr-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-6 space-y-6">
              <div className="flex items-center gap-3.5 font-mono-label text-[11px] uppercase text-white/55">
                <span className="text-[#34D399]">01</span>
                <span className="ch-rule" />
                <span>Chapter · Trips & Vacations</span>
              </div>

              <StaggeredHeadline
                text="Travel together without spreadsheet diplomacy."
                italicWord="diplomacy"
                className="text-[clamp(2rem,4vw,3.75rem)] font-light tracking-[-0.035em] leading-[1.02]"
              />

              <p className="reveal-line text-[16px] md:text-[17px] text-white/65 leading-relaxed max-w-xl">
                Flights, rail passes, shared stays, and spontaneous street food—one member pays at
                the counter while SplitSmart keeps every traveler’s running net balance honest.
              </p>

              <dl className="grid grid-cols-2 gap-8 pt-6 border-t border-white/12">
                <div className="reveal-line" style={{ '--delay': '260ms' } as React.CSSProperties}>
                  <dt className="text-3xl md:text-4xl font-light tracking-[-0.03em] tabular">
                    1 tap
                  </dt>
                  <dd className="text-[13px] text-white/55 mt-1.5">
                    To simplify multi-person trip debts into minimal transfers
                  </dd>
                </div>
                <div className="reveal-line" style={{ '--delay': '360ms' } as React.CSSProperties}>
                  <dt className="text-3xl md:text-4xl font-light tracking-[-0.03em] tabular">
                    4 modes
                  </dt>
                  <dd className="text-[13px] text-white/55 mt-1.5">
                    Equal, exact, percentage, or itemized lodging & transit shares
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-6">
              <div className="border border-white/15 bg-[#111318] rounded-xl p-6 space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full border border-white/15 grid place-items-center text-[#34D399]">
                      <Compass className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-[15px] font-medium">Kyoto Autumn Escape</p>
                      <p className="font-mono-label text-[11px] text-white/45">
                        4 travelers · 7 days
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-label text-[11px] px-2.5 py-1 rounded-full border border-[#10B981]/30 text-[#34D399]">
                    TRIP
                  </span>
                </div>

                <div className="divide-y divide-white/8 text-[13.5px]">
                  <div className="py-3 flex justify-between">
                    <span className="text-white/75">Coorg Plantation Villa</span>
                    <span className="font-mono-label tabular">₹16,000.00</span>
                  </div>
                  <div className="py-3 flex justify-between">
                    <span className="text-white/75">Intercity Train &amp; Cab</span>
                    <span className="font-mono-label tabular">₹4,800.00</span>
                  </div>
                  <div className="py-3 flex justify-between">
                    <span className="text-white/75">Estate Coffee &amp; Snacks</span>
                    <span className="font-mono-label tabular">₹1,600.00</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[12.5px]">
                  <span className="text-white/55">Your net position</span>
                  <span className="font-mono-label tabular text-[#34D399]">Owed +₹9,500.00</span>
                </div>
              </div>
            </div>
          </EditorialReveal>
        </section>

        {/* CHAPTER 02 — WORK */}
        <section
          id="work"
          ref={(el) => {
            sectionRefs.current.work = el;
          }}
          className="py-24 md:py-32 border-b border-white/10"
          style={{ paddingInline: 'var(--gutter)' }}
        >
          <EditorialReveal className="mx-auto max-w-[1140px] lg:pr-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div className="border border-white/15 bg-[#111318] rounded-xl p-6 space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full border border-white/15 grid place-items-center text-white/80">
                      <Briefcase className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-[15px] font-medium">Q4 Design Offsite — NYC</p>
                      <p className="font-mono-label text-[11px] text-white/45">
                        Cost-center percentage split
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-label text-[11px] px-2.5 py-1 rounded-full border border-white/15 text-white/70">
                    WORK
                  </span>
                </div>

                <div className="space-y-3 text-[13px]">
                  {[
                    { name: 'Product Design', pct: '30%', share: '₹1,920.00' },
                    { name: 'Platform Engineering', pct: '25%', share: '₹1,600.00' },
                    { name: 'Core Infrastructure', pct: '25%', share: '₹1,600.00' },
                    { name: 'Operations', pct: '20%', share: '₹1,280.00' },
                  ].map((row) => (
                    <div
                      key={row.name}
                      className="flex items-center justify-between py-2 border-b border-white/8 last:border-0"
                    >
                      <span className="text-white/80">{row.name}</span>
                      <div className="flex items-center gap-4 font-mono-label tabular">
                        <span className="text-white/45">{row.pct}</span>
                        <span className="text-[#F3F0EA]">{row.share}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-6">
              <div className="flex items-center gap-3.5 font-mono-label text-[11px] uppercase text-white/55">
                <span className="text-[#34D399]">02</span>
                <span className="ch-rule" />
                <span>Chapter · Work & Office</span>
              </div>

              <StaggeredHeadline
                text="Clean audit trails for team offsites and client tabs."
                italicWord="audit"
                className="text-[clamp(2rem,4vw,3.75rem)] font-light tracking-[-0.035em] leading-[1.02]"
              />

              <p className="reveal-line text-[16px] md:text-[17px] text-white/65 leading-relaxed max-w-xl">
                Separate reimbursable client lunches from shared coworking tabs. Allocate costs by
                exact dollar amounts or departmental percentages with dated activity logs.
              </p>
            </div>
          </EditorialReveal>
        </section>

        {/* CHAPTER 03 — FOOD & OUTINGS */}
        <section
          id="food"
          ref={(el) => {
            sectionRefs.current.food = el;
          }}
          className="py-24 md:py-32 border-b border-white/10"
          style={{ paddingInline: 'var(--gutter)' }}
        >
          <EditorialReveal className="mx-auto max-w-[1140px] lg:pr-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-6 space-y-6">
              <div className="flex items-center gap-3.5 font-mono-label text-[11px] uppercase text-white/55">
                <span className="text-[#34D399]">03</span>
                <span className="ch-rule" />
                <span>Chapter · Food & Outings</span>
              </div>

              <StaggeredHeadline
                text="Split the bottle, skip the side dish, settle at the table."
                italicWord="table"
                className="text-[clamp(2rem,4vw,3.75rem)] font-light tracking-[-0.035em] leading-[1.02]"
              />

              <p className="reveal-line text-[16px] md:text-[17px] text-white/65 leading-relaxed max-w-xl">
                Ordered sparkling water while the table shared a tasting flight? Item-wise
                assignment puts every dish onto the exact people who ordered it—never forcing
                unfair even splits.
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="border border-white/15 bg-[#111318] rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full border border-white/15 grid place-items-center text-[#34D399]">
                      <Utensils className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-[15px] font-medium">Indiranagar Bistro Tasting</p>
                      <p className="font-mono-label text-[11px] text-white/45">Itemized receipt</p>
                    </div>
                  </div>
                  <span className="font-mono-label tabular text-[14px]">₹4,800.00</span>
                </div>

                <div className="space-y-3 text-[13px]">
                  {[
                    { item: 'Shared Mezze & Bread', who: 'All 4', price: '₹880.00' },
                    { item: 'Signature Mains x2', who: 'Aarav, Marcus', price: '₹2,120.00' },
                    { item: 'Truffle Risotto & Salad', who: 'Elena, Priya', price: '₹1,080.00' },
                    { item: 'Artisanal Beverages', who: 'Elena, Marcus', price: '₹720.00' },
                  ].map((line) => (
                    <div
                      key={line.item}
                      className="flex items-center justify-between py-2 border-b border-white/8 last:border-0"
                    >
                      <div>
                        <p className="text-[#F3F0EA]">{line.item}</p>
                        <p className="font-mono-label text-[10.5px] text-white/45">{line.who}</p>
                      </div>
                      <span className="font-mono-label tabular text-white/85">{line.price}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </EditorialReveal>
        </section>

        {/* CHAPTER 04 — HOME & PERSONAL */}
        <section
          id="personal"
          ref={(el) => {
            sectionRefs.current.personal = el;
          }}
          className="py-24 md:py-32 border-b border-white/10"
          style={{ paddingInline: 'var(--gutter)' }}
        >
          <EditorialReveal className="mx-auto max-w-[1140px] lg:pr-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div className="border border-white/15 bg-[#111318] rounded-xl p-6 space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full border border-white/15 grid place-items-center text-white/80">
                      <Wallet className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-[15px] font-medium">Shared Home + Personal Ledger</p>
                      <p className="font-mono-label text-[11px] text-white/45">
                        Mercer St. Apt 4B & Private Spend
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg border border-white/10 bg-[#090A0D]">
                    <p className="font-mono-label text-[10.5px] uppercase text-white/45">
                      Roommate Split
                    </p>
                    <p className="text-2xl font-light tabular mt-1">₹14,500.00</p>
                    <p className="text-[12px] text-[#34D399] mt-1">Utilities &amp; Groceries</p>
                  </div>
                  <div className="p-4 rounded-lg border border-white/10 bg-[#090A0D]">
                    <p className="font-mono-label text-[10.5px] uppercase text-white/45">
                      Personal Only
                    </p>
                    <p className="text-2xl font-light tabular mt-1">₹6,250.00</p>
                    <p className="text-[12px] text-white/55 mt-1">Private monthly view</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-6">
              <div className="flex items-center gap-3.5 font-mono-label text-[11px] uppercase text-white/55">
                <span className="text-[#34D399]">04</span>
                <span className="ch-rule" />
                <span>Chapter · Home & Personal</span>
              </div>

              <StaggeredHeadline
                text="Roommate bills and personal spending under one quiet roof."
                italicWord="quiet"
                className="text-[clamp(2rem,4vw,3.75rem)] font-light tracking-[-0.035em] leading-[1.02]"
              />

              <p className="reveal-line text-[16px] md:text-[17px] text-white/65 leading-relaxed max-w-xl">
                Track rent, utilities, and household groceries with roommates while keeping your own
                unshared expenses private—giving you one complete monthly cash-flow picture.
              </p>
            </div>
          </EditorialReveal>
        </section>

        {/* CHAPTER 05 — HOW SPLITTING WORKS */}
        <section
          id="how-it-works"
          ref={(el) => {
            sectionRefs.current['how-it-works'] = el;
          }}
          className="py-24 md:py-32 border-b border-white/10"
          style={{ paddingInline: 'var(--gutter)' }}
        >
          <EditorialReveal className="mx-auto max-w-[1140px] lg:pr-12 space-y-12">
            <div className="max-w-2xl space-y-5">
              <div className="flex items-center gap-3.5 font-mono-label text-[11px] uppercase text-white/55">
                <span className="text-[#34D399]">05</span>
                <span className="ch-rule" />
                <span>How Splitting Works</span>
              </div>
              <StaggeredHeadline
                text="Three steps from receipt to zero balance."
                italicWord="zero"
                className="text-[clamp(2rem,4vw,3.75rem)] font-light tracking-[-0.035em] leading-[1.02]"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 divide-y divide-white/12 border-t border-b border-white/12">
                {HOW_STEPS.map((item, idx) => {
                  const active = idx === howStep;
                  return (
                    <button
                      key={item.step}
                      type="button"
                      onClick={() => setHowStep(idx)}
                      className="w-full text-left py-6 flex items-start gap-5 group cursor-pointer"
                    >
                      <span
                        className={`font-mono-label text-[12px] pt-1 transition-colors ${
                          active ? 'text-[#34D399]' : 'text-white/35 group-hover:text-white/65'
                        }`}
                      >
                        {item.step}
                      </span>
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center justify-between">
                          <h3
                            className={`text-xl md:text-2xl font-light tracking-[-0.02em] transition-colors ${
                              active ? 'text-[#F3F0EA]' : 'text-white/55 group-hover:text-white/85'
                            }`}
                          >
                            {item.title}
                          </h3>
                          <ArrowRight
                            className={`w-4 h-4 transition-transform duration-300 ${
                              active ? 'text-[#34D399] translate-x-0' : 'text-white/25 -translate-x-1'
                            }`}
                          />
                        </div>
                        <p className="text-[14.5px] text-white/55 leading-relaxed max-w-xl">
                          {item.detail}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-5 border border-white/15 bg-[#111318] rounded-xl p-6 space-y-5">
                <p className="font-mono-label text-[11px] uppercase text-[#34D399]">
                  Step {HOW_STEPS[howStep].step} · State Snapshot
                </p>
                <div className="divide-y divide-white/10">
                  {HOW_STEPS[howStep].ledger.map((row) => (
                    <div key={row.label} className="py-3.5 flex items-center justify-between text-[14px]">
                      <span className="text-white/75">{row.label}</span>
                      <span className="font-mono-label tabular text-[#F3F0EA]">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </EditorialReveal>
        </section>

        {/* CHAPTER 06 — PRODUCT PREVIEW (LIGHT ARCHIVAL PAPER TRANSITION) */}
        <section
          id="preview"
          ref={(el) => {
            sectionRefs.current.preview = el;
          }}
          className="bg-[#F6F4EF] text-[#141312] py-24 md:py-32 transition-colors duration-700"
          style={{ paddingInline: 'var(--gutter)' }}
        >
          <EditorialReveal className="mx-auto max-w-[1140px] lg:pr-12 space-y-12">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="space-y-4 max-w-2xl">
                <div className="flex items-center gap-3.5 font-mono-label text-[11px] uppercase text-black/55">
                  <span className="text-[#059669]">06</span>
                  <span className="ch-rule ch-rule-light" />
                  <span>Product Preview</span>
                </div>
                <StaggeredHeadline
                  text="Designed for everyday financial calm."
                  italicWord="calm"
                  className="text-[clamp(2rem,4vw,3.5rem)] font-light tracking-[-0.035em] leading-[1.03]"
                />
              </div>

              <Link
                to="/app"
                className="inline-flex items-center gap-2 rounded-full bg-[#141312] text-[#F6F4EF] px-6 py-3 text-[13.5px] font-medium hover:bg-black/85 transition-colors"
              >
                Enter Interactive Workspace
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>

            <ProductPreviewShowcase />
          </EditorialReveal>
        </section>
      </main>

      <EditorialFooter />
    </div>
  );
}
