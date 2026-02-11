import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";

const CSV_URL =
  "https://raw.githubusercontent.com/JohannesNE/literature-clock/master/litclock_annotated.csv";

interface ProcessedQuote {
  time: string;
  quote_first: string;
  quote_time_case: string;
  quote_last: string;
  title: string;
  author: string;
}

async function main() {
  console.log("Fetching literature clock quotes...");
  const response = await fetch(CSV_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch CSV: ${response.status}`);
  }
  const csv = await response.text();

  const lines = csv.split("\n").filter((line) => line.trim().length > 0);
  console.log(`Parsed ${lines.length} lines from CSV`);

  // CSV format: time|time_phrase|full_quote|title|author|sfw
  const quotesByTime = new Map<string, ProcessedQuote[]>();
  let skipped = 0;

  for (const line of lines) {
    const parts = line.split("|");
    if (parts.length < 5) {
      skipped++;
      continue;
    }

    const [time, timePhrase, fullQuote, title, author, sfw] = parts;

    // Skip non-SFW quotes
    if (sfw && sfw.trim() === "nsfw") continue;

    // Validate time format
    if (!/^\d{1,2}:\d{2}$/.test(time.trim())) continue;

    const cleanedQuote = cleanHtml(fullQuote);
    const cleanedPhrase = cleanHtml(timePhrase);

    // Split the full quote around the time phrase
    const { before, match, after } = splitAroundPhrase(
      cleanedQuote,
      cleanedPhrase
    );

    const quote: ProcessedQuote = {
      time: time.trim(),
      quote_first: before,
      quote_time_case: match,
      quote_last: after,
      title: cleanHtml(title),
      author: cleanHtml(author),
    };

    const key = normalizeTime(time.trim());
    if (!quotesByTime.has(key)) {
      quotesByTime.set(key, []);
    }
    quotesByTime.get(key)!.push(quote);
  }

  // Write JSON files
  const outDir = join(process.cwd(), "public", "times");
  mkdirSync(outDir, { recursive: true });

  let totalQuotes = 0;
  for (const [timeKey, quotes] of quotesByTime) {
    const filename = `${timeKey}.json`;
    writeFileSync(join(outDir, filename), JSON.stringify(quotes));
    totalQuotes += quotes.length;
  }

  console.log(`\nDone!`);
  console.log(`  Total quotes: ${totalQuotes}`);
  console.log(`  Minutes covered: ${quotesByTime.size} / 1440`);
  console.log(`  Missing minutes: ${1440 - quotesByTime.size}`);
  console.log(`  Skipped lines: ${skipped}`);
  console.log(`  Output: public/times/`);
}

function splitAroundPhrase(
  text: string,
  phrase: string
): { before: string; match: string; after: string } {
  if (!phrase) return { before: text, match: "", after: "" };
  const idx = text.toLowerCase().indexOf(phrase.toLowerCase());
  if (idx === -1) {
    return { before: text, match: "", after: "" };
  }
  return {
    before: text.slice(0, idx),
    match: text.slice(idx, idx + phrase.length),
    after: text.slice(idx + phrase.length),
  };
}

function cleanHtml(str: string): string {
  if (!str) return "";
  return str
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .trim();
}

function normalizeTime(time: string): string {
  const [h, m] = time.split(":");
  return `${h.padStart(2, "0")}_${m.padStart(2, "0")}`;
}

main().catch(console.error);
