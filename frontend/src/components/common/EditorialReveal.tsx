import React, { useEffect, useRef, useState } from 'react';

interface EditorialRevealProps {
  children: React.ReactNode;
  className?: string;
  threshold?: number;
}

export function EditorialReveal({
  children,
  className = '',
  threshold = 0.18,
}: EditorialRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return (
    <div ref={ref} className={`${visible ? 'reveal-on' : ''} ${className}`}>
      {children}
    </div>
  );
}

interface StaggeredHeadlineProps {
  text: string;
  italicWord?: string;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
}

export function StaggeredHeadline({
  text,
  italicWord,
  as: Tag = 'h2',
  className = '',
}: StaggeredHeadlineProps) {
  const words = text.split(' ');

  return (
    <Tag className={className}>
      {words.map((word, index) => {
        const clean = word.replace(/[.,]/g, '');
        const isItalic = italicWord && clean.toLowerCase() === italicWord.toLowerCase();
        return (
          <span
            key={`${word}-${index}`}
            className="reveal-word mr-[0.26em] last:mr-0"
            style={{ '--i': index } as React.CSSProperties}
          >
            {isItalic ? <span className="font-editorial-italic">{word}</span> : word}
          </span>
        );
      })}
    </Tag>
  );
}
