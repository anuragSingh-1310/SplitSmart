import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';

interface AuthLayoutProps {
  kicker: string;
  title: string;
  italicWord?: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthLayout({
  kicker,
  title,
  italicWord,
  subtitle,
  children,
}: AuthLayoutProps) {
  const words = title.split(' ');

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F6F4EF] text-[#141312]">
      <aside className="lg:col-span-5 bg-[#090A0D] text-[#F3F0EA] p-7 md:p-12 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/10">
        <div className="flex items-center justify-between">
          <BrandMark tone="light" />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-mono-label text-[11px] text-white/60 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Landing
          </Link>
        </div>

        <div className="py-12 lg:py-0 space-y-5 max-w-md">
          <p className="font-mono-label text-[11px] uppercase text-[#34D399]">{kicker}</p>
          <h1 className="text-4xl md:text-5xl font-light tracking-[-0.035em] leading-[1.02]">
            {words.map((word, i) => {
              const clean = word.replace(/[.,]/g, '').toLowerCase();
              const isItalic = italicWord && clean === italicWord.toLowerCase();
              return (
                <span key={`${word}-${i}`} className="mr-[0.24em] inline-block">
                  {isItalic ? <span className="font-editorial-italic">{word}</span> : word}
                </span>
              );
            })}
          </h1>
          <p className="text-[15px] text-white/65 leading-relaxed">{subtitle}</p>
        </div>

        <div className="pt-6 border-t border-white/12 flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono-label text-[11px] text-white/45">
            SplitSmart · Encrypted JWT Session
          </span>
          <span className="font-mono-label text-[11px] text-[#34D399]">INR (₹)</span>
        </div>
      </aside>

      <main className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10 md:p-14">
        <div className="w-full max-w-md space-y-6">{children}</div>
      </main>
    </div>
  );
}
