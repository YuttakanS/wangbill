// Initial-letter avatar with a stable colour per name. No brand logos.

const PALETTE = [
  "bg-emerald-100 text-emerald-800",
  "bg-sky-100 text-sky-800",
  "bg-violet-100 text-violet-800",
  "bg-rose-100 text-rose-800",
  "bg-amber-100 text-amber-900",
  "bg-teal-100 text-teal-800",
  "bg-indigo-100 text-indigo-800",
  "bg-slate-200 text-slate-800",
];

// Thai leading vowels are written before the consonant; skip them for the initial.
const THAI_LEADING_VOWEL = /^[เ-ไ]$/;

const segmenter = new Intl.Segmenter("th", { granularity: "grapheme" });

export function initialOf(name: string): string {
  for (const { segment } of segmenter.segment(name.trim())) {
    if (/\s/.test(segment) || THAI_LEADING_VOWEL.test(segment)) continue;
    return segment.toLocaleUpperCase("th");
  }
  return "?";
}

function colourOf(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export function ServiceAvatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  const dims = size === "lg" ? "size-12 text-xl" : "size-10 text-base";
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full font-bold ${dims} ${colourOf(name)}`}
    >
      {initialOf(name)}
    </span>
  );
}
