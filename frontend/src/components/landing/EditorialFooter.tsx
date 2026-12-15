import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export function EditorialFooter() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#090A0D] text-[#F3F0EA] border-t border-white/12">
      <div
        className="mx-auto py-16 md:py-24"
        style={{ paddingInline: 'var(--gutter)', maxWidth: '1320px' }}
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-14 border-b border-white/12 items-end">
          <div className="md:col-span-7 space-y-4">
            <p className="font-mono-label text-[11px] uppercase text-white/60 inline-flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#10B981] shadow-[0_0_10px_#10B981]" />
              Full-Stack Expense Ledger · Built for clarity
            </p>
            <h2 className="text-4xl md:text-6xl font-light tracking-[-0.03em] leading-[1.02]">
              Shared life. <span className="font-editorial-italic text-white/75">Clear math.</span>
            </h2>
          </div>

          <div className="md:col-span-5 md:text-right space-y-5">
            <div className="flex flex-wrap md:justify-end gap-3">
              <Link
                to="/app"
                className="inline-flex items-center gap-2 rounded-full bg-[#F3F0EA] text-[#090A0D] px-6 py-3 text-[13.5px] font-medium hover:bg-white transition-colors"
              >
                Open Workspace
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-[13.5px] text-[#F3F0EA] hover:border-white/50 transition-colors"
              >
                Create Account
              </Link>
            </div>
            <nav
              aria-label="Footer links"
              className="flex flex-wrap md:justify-end gap-6 font-mono-label text-[11.5px] text-white/55"
            >
              <Link to="/app/groups" className="hover:text-white transition-colors">
                Groups
              </Link>
              <Link to="/app/expenses" className="hover:text-white transition-colors">
                Expenses
              </Link>
              <Link to="/app/settlements" className="hover:text-white transition-colors">
                Settlements
              </Link>
              <Link to="/login" className="hover:text-white transition-colors">
                Sign In
              </Link>
            </nav>
          </div>
        </div>

        <div className="pt-8 flex flex-wrap items-center justify-between gap-4 font-mono-label text-[11px] text-white/45">
          <span>© 2026 SplitSmart — Expense Management Platform</span>
          <button
            type="button"
            onClick={scrollToTop}
            className="hover:text-white transition-colors cursor-pointer"
          >
            Begin again ↑
          </button>
        </div>
      </div>
    </footer>
  );
}
