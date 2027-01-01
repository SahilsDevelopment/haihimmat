export type Period = "all" | "week" | "month" | "year";

export type Entry = {
  id: string;
  name: string;
  handle: string;
  message: string;
  link: string;
  avatar: string;
  amount: number;
  weekAmount: number;
  monthAmount: number;
  yearAmount: number;
  timestamp: string;
};

export type RankedEntry = Entry & { rank: number; displayAmount: number };

export function amountFor(entry: Entry, period: Period): number {
  if (period === "week") return entry.weekAmount;
  if (period === "month") return entry.monthAmount;
  if (period === "year") return entry.yearAmount;
  return entry.amount;
}

export function rankEntries(entries: Entry[], period: Period = "all"): RankedEntry[] {
  return [...entries]
    .sort((a, b) => {
      const diff = amountFor(b, period) - amountFor(a, period);
      if (diff !== 0) return diff;
      return a.timestamp.localeCompare(b.timestamp);
    })
    .map((entry, index) => ({
      ...entry,
      rank: index + 1,
      displayAmount: amountFor(entry, period),
    }));
}

export function topPage(ranked: RankedEntry[], page: number, pageSize = 10, cap = 20): RankedEntry[] {
  const top = ranked.slice(0, cap);
  const start = (page - 1) * pageSize;
  return top.slice(start, start + pageSize);
}

export function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? parts[0]?.[1] ?? ""}`.toUpperCase() || "?";
}

export { formatMoney as formatInr } from "./config";

export function projectedRank(
  entries: Entry[],
  amount: number,
  timestamp: string,
  excludeId?: string,
): number {
  const ahead = entries.filter((entry) => {
    if (excludeId && entry.id === excludeId) return false;
    if (entry.amount !== amount) return entry.amount > amount;
    return entry.timestamp.localeCompare(timestamp) < 0;
  });
  return ahead.length + 1;
}
