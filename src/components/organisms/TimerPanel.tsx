import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import dayjs from 'dayjs';

export const TimerPanel: React.FC<{ state: { status: 'idle'|'running'|'paused'; category?: string; seconds: number } }>
  = ({ state }) => {
  const fmt = (s: number) => {
    const h = Math.floor(s/3600).toString().padStart(2,'0');
    const m = Math.floor((s%3600)/60).toString().padStart(2,'0');
    const sec = Math.floor(s%60).toString().padStart(2,'0');
    return `${h}:${m}:${sec}`;
  };

  const isRunning = state.status === 'running';

  // Fit-to-width scale for timer text (never show ellipsis; always show full value)
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [scale, setScale] = useState(1);

  const recalcScale = () => {
    const container = containerRef.current;
    const text = textRef.current;
    if (!container || !text) return;
    // Reset scale to measure natural width
    text.style.transform = 'scale(1)';
    text.style.transformOrigin = 'left center';
    const cw = container.clientWidth;
    const tw = text.scrollWidth; // natural width with nowrap
    if (cw <= 0 || tw <= 0) {
      setScale(1);
      return;
    }
    const s = Math.min(1, cw / tw);
    setScale(s);
  };

  useLayoutEffect(() => { recalcScale(); /* first mount */ }, []);
  useEffect(() => { recalcScale(); }, [state.seconds]);
  useEffect(() => {
    let ro: ResizeObserver | undefined;
    if (typeof (window as any).ResizeObserver === 'function') {
      ro = new (window as any).ResizeObserver(() => recalcScale());
      if (containerRef.current) ro?.observe(containerRef.current);
    }
    const onResize = () => recalcScale();
    window.addEventListener('resize', onResize);
    return () => {
      if (containerRef.current && ro) ro.unobserve(containerRef.current);
      window.removeEventListener('resize', onResize);
      if (ro && (ro as any).disconnect) (ro as any).disconnect();
    };
  }, []);

  return (
    <div
      className={
        `rounded-xl border shadow-sm p-3 sm:p-4 text-center transition-all min-w-0 ` +
        (isRunning
          ? 'border-blue-500/50 ring-2 ring-blue-500/30 bg-blue-50/40 dark:bg-blue-900/20'
          : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:shadow-md')
      }
      aria-live={isRunning ? 'polite' : undefined}
    >
      <div className="flex items-start justify-between">
        <div className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200 mx-auto">
          {state.category || 'No category'}
        </div>
        {isRunning && (
          <span className="ml-2 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-600 text-white shadow">
            ● Active
          </span>
        )}
      </div>
      <div className="mt-2 w-full" ref={containerRef}>
        <span
          ref={textRef}
          className={`font-mono leading-none tracking-tight whitespace-nowrap inline-block ${isRunning ? 'text-2xl sm:text-3xl xl:text-4xl' : 'text-1xl sm:text-2xl xl:text-3xl'}`}
          style={{ transform: `scale(${scale})`, transformOrigin: 'left center' }}
        >
          {fmt(state.seconds)}
        </span>
      </div>
      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">{dayjs().format('ddd, MMM D')}</div>
    </div>
  );
};
