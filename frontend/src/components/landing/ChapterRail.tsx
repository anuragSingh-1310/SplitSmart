export interface ChapterMeta {
  id: string;
  num: string;
  label: string;
}

interface ChapterRailProps {
  chapters: ChapterMeta[];
  activeIndex: number;
  progress: number;
  lightSurface: boolean;
  hiddenOnFooter?: boolean;
}

export function ChapterRail({
  chapters,
  activeIndex,
  progress,
  lightSurface,
  hiddenOnFooter = false,
}: ChapterRailProps) {
  return (
    <nav
      aria-label="Story chapters"
      aria-hidden={hiddenOnFooter}
      className={`hidden lg:block fixed right-4 top-1/2 -translate-y-1/2 z-40 w-6 h-[min(44vh,340px)] transition-opacity duration-300 ${
        hiddenOnFooter ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        className={`absolute top-0 bottom-0 right-[10px] w-px ${
          lightSurface ? 'bg-black/15' : 'bg-white/15'
        }`}
      />
      <div
        className="absolute top-0 right-[10px] w-px h-full bg-[#10B981] origin-top transition-transform duration-200"
        style={{ transform: `scaleY(${Math.min(1, Math.max(0.04, progress))})` }}
      />

      {chapters.map((ch, idx) => {
        const topPercent = chapters.length > 1 ? (idx / (chapters.length - 1)) * 100 : 0;
        const isActive = idx === activeIndex;
        return (
          <a
            key={ch.id}
            href={`#${ch.id}`}
            data-active={isActive}
            className="rail-tick group absolute right-0 w-6 h-4 -translate-y-1/2 block"
            style={{ top: `${topPercent}%` }}
            aria-label={`Jump to ${ch.label}`}
          >
            <span
              className={`rail-tick-label pointer-events-none whitespace-nowrap font-mono-label text-[10px] absolute top-1/2 right-7 ${
                lightSurface ? 'text-black/65' : 'text-white/70'
              }`}
            >
              {ch.num} · {ch.label}
            </span>
          </a>
        );
      })}
    </nav>
  );
}
