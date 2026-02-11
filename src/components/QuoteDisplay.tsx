"use client";

import { Quote } from "@/lib/types";

interface QuoteDisplayProps {
  quote: Quote;
  visible: boolean;
}

function getTextSizeClass(quote: Quote): string {
  const total =
    quote.quote_first.length +
    quote.quote_time_case.length +
    quote.quote_last.length;

  if (total < 150) return "text-2xl sm:text-3xl md:text-4xl lg:text-5xl";
  if (total < 350) return "text-xl sm:text-2xl md:text-3xl lg:text-4xl";
  if (total < 600) return "text-lg sm:text-xl md:text-2xl lg:text-3xl";
  return "text-base sm:text-lg md:text-xl lg:text-2xl";
}

export default function QuoteDisplay({ quote, visible }: QuoteDisplayProps) {
  const sizeClass = getTextSizeClass(quote);

  return (
    <div
      className={`transition-opacity duration-1000 ease-in-out ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <blockquote
        className={`${sizeClass} font-normal leading-relaxed tracking-wide whitespace-pre-line`}
      >
        <span className="text-white/80">{quote.quote_first}</span>
        <span className="font-bold text-white">{quote.quote_time_case}</span>
        <span className="text-white/80">{quote.quote_last}</span>
      </blockquote>

      <div className="mt-8 md:mt-12">
        <p className="text-sm sm:text-base md:text-lg tracking-widest text-white/40 font-light">
          <span className="italic">{quote.title}</span>
          <span className="mx-3">&mdash;</span>
          <span>{quote.author}</span>
        </p>
      </div>
    </div>
  );
}
