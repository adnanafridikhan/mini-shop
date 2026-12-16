// Look and feel per category. The server sends plain data; colors are a screen matter.
// The class names are written out in full so Tailwind can find them.
export const CATEGORIES = ["Electronics", "Fashion", "Home", "Beauty"] as const;

const TINTS: Record<string, string> = {
  Electronics: "bg-sky-100 text-sky-600",
  Fashion: "bg-rose-100 text-rose-600",
  Home: "bg-emerald-100 text-emerald-600",
  Beauty: "bg-pink-100 text-pink-600",
};

export function tintFor(category: string): string {
  return TINTS[category] ?? "bg-slate-100 text-slate-600";
}
