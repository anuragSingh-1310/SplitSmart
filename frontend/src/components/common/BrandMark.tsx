import { Link } from 'react-router-dom';

interface BrandMarkProps {
  tone?: 'light' | 'dark';
  to?: string;
}

export function BrandMark({ tone = 'light', to = '/' }: BrandMarkProps) {
  const isLightInk = tone === 'light';

  return (
    <Link
      to={to}
      className="inline-flex items-center gap-3 group focus:outline-none"
      aria-label="SplitSmart home"
    >
      <span
        className={`relative grid place-items-center w-8 h-8 rounded-full border transition-transform duration-500 ease-[cubic-bezier(0.2,0.7,0.1,1)] group-hover:scale-105 ${
          isLightInk
            ? 'border-white/20 bg-white/5 text-[#F3F0EA]'
            : 'border-black/15 bg-black/[0.03] text-[#141312]'
        }`}
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" aria-hidden="true">
          <path
            d="M7 7.5C7 6.12 8.34 5 10 5h4c1.66 0 3 1.12 3 2.5S15.66 10 14 10h-4C8.34 10 7 11.12 7 12.5S8.34 15 10 15h4c1.66 0 3 1.12 3 2.5S15.66 20 14 20h-4c-1.66 0-3-1.12-3-2.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M12 2.5v19"
            stroke="#10B981"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span
        className={`text-[13px] font-medium tracking-[-0.01em] ${
          isLightInk ? 'text-[#F3F0EA]' : 'text-[#141312]'
        }`}
      >
        SplitSmart
      </span>
    </Link>
  );
}
