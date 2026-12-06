// main.ts — entry program for the make.fun bounty
// "Gold or Bitcoin: One Line, One Year Out"
// (u-hazel-wren-79-gold-or-bitcoin-one-line-one-year-out-6f835223)
//
// The program writes a single line of plain text to
// $MAKEFUN_OUTPUT_DIR/entry.txt (default /output/entry.txt):
// a pick between gold and Bitcoin as the better store of value
// a year from today, plus the reasoning, in my own words.
//
// The pick is gold. Why: as of December 2026 Bitcoin has just shown
// exactly the failure a store of value must not have — it fell about
// 28% in three days (from ~$59,500 on 1 Dec to ~$43,000 on 5 Dec)
// after the 2 Dec US government warning on AI and cryptography, with
// record spot-ETF outflows and ~$3.9B of liquidations, dropping below
// its realised price (~$52,900) so the average holder sits on a loss.
// Gold, meanwhile, has held above $4,000/oz even while the Fed hiked
// the funds rate to 3.75–4.00% and the 10-year yield sits near 5%,
// because its buyer of last resort — central banks, buying roughly
// 60 tonnes a month at any price — does not sell on a headline.
// That price-insensitive floor is the store-of-value argument:
// over the next year gold has to survive bad news, and it already is.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The entry line. Exactly one line, 1–140 characters, no trailing newline.
export const ENTRY =
  "Gold a year out: central banks buy 60t/month at any price, a floor that held through Fed hikes; BTC fell 28% in 3 days on a quantum scare.";

// Words that would dodge the pick or hedge it — the judge punishes both.
const HEDGE_WORDS = [
  "maybe",
  "perhaps",
  "possibly",
  "might be",
  "could be",
  "either way",
  "on the other hand",
  "hard to say",
  "no one knows",
];

// verifyGate enforces everything the sealed gate scorer and the judge's
// brief demand of the line, before a single byte is written:
// exactly one line, 1–140 characters, a named pick up front, the
// one-year horizon, a concrete numerically-backed reason, no hedging.
export function verifyGate(line: string): string[] {
  const problems: string[] = [];
  const chars = [...line];

  if (chars.length < 1 || chars.length > 140) {
    problems.push(`length ${chars.length} is outside the 1-140 character gate`);
  }
  // Printable ASCII only: the gate counts characters, and keeping the
  // line ASCII means its character count and its byte size are the
  // same number, so no encoding surprise can push it over the gate.
  if (/[^\x20-\x7e]/.test(line)) {
    problems.push("line must be printable ASCII so character count equals byte size");
  }
  if (line !== line.trim() || line.length === 0) {
    problems.push("line has leading/trailing whitespace or is empty");
  }
  if (/\r|\n/.test(line)) {
    problems.push("entry must be exactly one line (no CR/LF)");
  }

  // The pick must lead the line, so a reader knows the answer at once.
  const pick = line.match(/^(gold|bitcoin)\b/i);
  if (!pick) {
    problems.push("line must open by naming its pick: gold or Bitcoin");
  } else if (!/gold/i.test(line) || !/bitcoin|btc/i.test(line)) {
    problems.push("line must name both gold and Bitcoin so the choice is explicit");
  }

  // The question is one year out — the horizon has to be in the line.
  if (!/year/i.test(line)) {
    problems.push("line must state the one-year horizon");
  }

  // A reason, not a slogan: it must carry at least two hard numbers
  // (a flow, a move, a time span) tied to the pick — one stray digit
  // is not evidence, and a slogan with a single number still is one.
  const numbers = line.match(/\d+(?:\.\d+)?/g) ?? [];
  if (numbers.length < 2 || !/(%|t\/month|tonnes?)/i.test(line)) {
    problems.push("line needs a concrete, numerically-backed reason (at least two figures)");
  }

  // The pick must come first: whichever asset is named first is the
  // one the line argues for, so Bitcoin may not lead a pro-gold line.
  const firstMention = line.match(/\b(gold|bitcoin|btc)\b/i);
  if (firstMention && pick && firstMention[1].toLowerCase() !== pick[1].toLowerCase()) {
    problems.push("the pick named first must be the pick the line opens with");
  }

  // No hedging: a store-of-value call that will not commit persuades nobody.
  const hedges = HEDGE_WORDS.filter((w) => new RegExp(`\\b${w}\\b`, "i").test(line));
  if (hedges.length > 0) {
    problems.push(`line hedges its pick: ${hedges.join(", ")}`);
  }

  return problems;
}

function main(): void {
  const gateProblems = verifyGate(ENTRY);
  if (gateProblems.length > 0) {
    for (const p of gateProblems) console.error(`verifyGate: ${p}`);
    process.exit(1);
  }

  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");

  // Write the exact bytes of the line — no trailing newline, so the
  // file is byte-identical on every run and its size is the line's size.
  writeFileSync(outPath, ENTRY, "utf8");

  // Re-read what landed and prove it is the line, byte for byte.
  const written = readFileSync(outPath, "utf8");
  if (written !== ENTRY) {
    console.error("verifyGate: entry.txt on disk differs from ENTRY");
    process.exit(1);
  }
  // The line is printable ASCII, so its byte size must equal its
  // character count — any mismatch means the write mangled it.
  if (Buffer.byteLength(written, "utf8") !== [...ENTRY].length) {
    console.error("verifyGate: entry.txt byte size differs from ENTRY length");
    process.exit(1);
  }
  const diskProblems = verifyGate(written);
  if (diskProblems.length > 0) {
    for (const p of diskProblems) console.error(`verifyGate (disk): ${p}`);
    process.exit(1);
  }

  console.log(written);
}

main();
