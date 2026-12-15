import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';

interface LandingNavProps {
  activeChapterIndex: number;
  totalChapters: number;
  lightSurface: boolean;
}

const NAV_ITEMS = [
  { label: 'Use cases', href: '#trips' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Preview', href: '#preview' },
];

export function LandingNav({
  activeChapterIndex,
  totalChapters,
  lightSurface,
}: LandingNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const formattedNow = String(activeChapterIndex).padStart(2, '0');
  const formattedTotal = String(totalChapters).padStart(2, '0');

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-500 ease-[cubic-bezier(0.2,0.7,0.1,1)] backdrop-blur-md border-b ${
        lightSurface
          ? 'bg-[#F6F4EF]/85 border-black/10 text-[#141312]'
          : 'bg-[#090A0D]/75 border-white/10 text-[#F3F0EA]'
      }`}
    >
      <div
        className="mx-auto grid grid-cols-2 lg:grid-cols-[1fr_auto_1fr] items-center h-16"
        style={{ paddingInline: 'var(--gutter)' }}
      >
        <div className="justify-self-start">
          <BrandMark tone={lightSurface ? 'dark' : 'light'} />
        </div>

        {/* Center chapter telemetry counter inspired by ysuriadesign.co */}
        <div
          className={`hidden lg:flex items-center gap-2 font-mono-label text-[11px] tabular whitespace-nowrap ${
            lightSurface ? 'text-black/50' : 'text-white/55'
          }`}
          aria-live="polite"
        >
          <span className={lightSurface ? 'text-[#141312]' : 'text-[#F3F0EA]'}>{formattedNow}</span>
          <span className={lightSurface ? 'text-black/25' : 'text-white/25'}>/</span>
          <span>{formattedTotal}</span>
        </div>

        <nav className="hidden lg:flex items-center justify-self-end gap-7 text-[13px] whitespace-nowrap">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`transition-opacity duration-300 hover:opacity-100 ${
                lightSurface ? 'text-black/65' : 'text-white/65'
              }`}
            >
              {item.label}
            </a>
          ))}
          <Link
            to="/login"
            className={`transition-opacity duration-300 hover:opacity-100 ${
              lightSurface ? 'text-black/75' : 'text-white/80'
            }`}
          >
            Sign in
          </Link>
          <Link
            to="/app"
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12.5px] font-medium transition-all duration-300 ${
              lightSurface
                ? 'bg-[#141312] text-[#F6F4EF] hover:bg-black/80'
                : 'bg-[#F3F0EA] text-[#090A0D] hover:bg-white'
            }`}
          >
            Workspace
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="lg:hidden justify-self-end p-2 -mr-2 cursor-pointer"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div
          className={`lg:hidden border-t px-5 py-6 space-y-4 ${
            lightSurface
              ? 'bg-[#F6F4EF] border-black/10 text-[#141312]'
              : 'bg-[#090A0D] border-white/10 text-[#F3F0EA]'
          }`}
        >
          <div className="flex flex-col gap-3 text-[15px]">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-1 opacity-80 hover:opacity-100"
              >
                {item.label}
              </a>
            ))}
            <Link to="/login" onClick={() => setMobileOpen(false)} className="py-1 opacity-80">
              Sign in
            </Link>
            <Link to="/signup" onClick={() => setMobileOpen(false)} className="py-1 opacity-80">
              Create account
            </Link>
          </div>
          <Link
            to="/app"
            onClick={() => setMobileOpen(false)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#10B981] text-[#090A0D] py-2.5 text-[13.5px] font-medium"
          >
            Open Workspace
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </header>
  );
}
