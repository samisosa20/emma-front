"use client";
import React, { useRef, useState } from "react";

interface MobileCardSliderProps {
  children: React.ReactNode;
  gridClassName: string;
  dotsHideClassName?: string;
  wrapperClassName?: string;
}

export default function MobileCardSlider({
  children,
  gridClassName,
  dotsHideClassName = "md:hidden",
  wrapperClassName = "",
}: MobileCardSliderProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const items = React.Children.toArray(children);

  const handleScroll = () => {
    const container = scrollRef.current;
    if (!container) return;
    const childNodes = Array.from(container.children) as HTMLElement[];
    if (childNodes.length === 0) return;

    const viewportCenter = container.scrollLeft + container.clientWidth / 2;
    let closestIdx = 0;
    let minDistance = Number.POSITIVE_INFINITY;

    for (let i = 0; i < childNodes.length; i++) {
      const child = childNodes[i];
      const childCenter = child.offsetLeft + child.offsetWidth / 2;
      const dist = Math.abs(childCenter - viewportCenter);
      if (dist < minDistance) {
        minDistance = dist;
        closestIdx = i;
      }
    }

    if (closestIdx !== activeIndex) {
      setActiveIndex(closestIdx);
    }
  };

  const scrollToIndex = (idx: number) => {
    const container = scrollRef.current;
    if (!container) return;
    const target = container.children[idx] as HTMLElement | undefined;
    if (!target) return;

    const targetLeft =
      target.offsetLeft - (container.clientWidth - target.offsetWidth) / 2;
    container.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
    setActiveIndex(idx);
  };

  return (
    <div className={wrapperClassName}>
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className={`flex overflow-x-auto snap-x snap-mandatory gap-3 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${gridClassName}`}
      >
        {children}
      </div>

      {items.length > 1 && (
        <div
          className={`flex items-center justify-center gap-1.5 mt-2 ${dotsHideClassName}`}
          aria-label="Indicador de tarjetas"
        >
          {items.map((_, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => scrollToIndex(idx)}
                aria-label={`Ir a tarjeta ${idx + 1}`}
                aria-current={isActive ? "true" : undefined}
                className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "w-5 bg-emerald-400"
                    : "w-1.5 bg-slate-600/80 hover:bg-slate-400"
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
