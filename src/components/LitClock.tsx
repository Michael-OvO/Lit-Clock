"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Quote } from "@/lib/types";
import QuoteDisplay from "./QuoteDisplay";

async function fetchQuotes(
  hours: number,
  minutes: number,
  retries = 5
): Promise<Quote[]> {
  const hh = String(hours).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");

  const response = await fetch(`/times/${hh}_${mm}.json`);
  if (response.ok) {
    return response.json();
  }

  if (retries > 0) {
    const prevMin = minutes === 0 ? 59 : minutes - 1;
    const prevHour = minutes === 0 ? (hours - 1 + 24) % 24 : hours;
    return fetchQuotes(prevHour, prevMin, retries - 1);
  }

  return [];
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function getTimeKey(date: Date): string {
  return `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export default function LitClock() {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [visible, setVisible] = useState(false);
  const [displayTime, setDisplayTime] = useState("");
  const [mounted, setMounted] = useState(false);
  const lastTimeKeyRef = useRef("");

  const loadQuote = useCallback(async (date: Date) => {
    const quotes = await fetchQuotes(date.getHours(), date.getMinutes());
    if (quotes.length > 0) {
      setQuote(pickRandom(quotes));
      // Small delay before fade-in so the DOM updates first
      requestAnimationFrame(() => setVisible(true));
    }
  }, []);

  // Initial mount
  useEffect(() => {
    const now = new Date();
    lastTimeKeyRef.current = getTimeKey(now);
    setDisplayTime(formatTime(now));
    setMounted(true);
    loadQuote(now);
  }, [loadQuote]);

  // Timer: check every second for minute changes
  useEffect(() => {
    if (!mounted) return;

    const interval = setInterval(() => {
      const now = new Date();
      const currentKey = getTimeKey(now);
      setDisplayTime(formatTime(now));

      if (currentKey !== lastTimeKeyRef.current) {
        lastTimeKeyRef.current = currentKey;

        // Fade out, then load new quote
        setVisible(false);
        setTimeout(() => loadQuote(now), 1000);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [mounted, loadQuote]);

  if (!mounted || !quote) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="w-2 h-2 rounded-full bg-white/20 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center px-6 sm:px-12 md:px-16 lg:px-24 py-12">
      <div className="max-w-4xl w-full">
        <QuoteDisplay quote={quote} visible={visible} />
      </div>

      <div className="absolute bottom-6 right-8 sm:bottom-8 sm:right-12">
        <time className="text-sm sm:text-base font-light tracking-widest text-white/15 select-none">
          {displayTime}
        </time>
      </div>
    </div>
  );
}
