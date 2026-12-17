// Keep in sync with TOPICS and TYPES in ../../src/lib/site.ts (the Astro site).

export const TYPE_OPTIONS = [
  { label: 'Research', value: 'research' },
  { label: 'Case study', value: 'case-study' },
  { label: 'Financial report', value: 'report' },
]

export const TOPIC_OPTIONS = [
  { label: 'Geopolitics', value: 'geopolitics' },
  { label: 'Finance & markets', value: 'finance' },
  { label: 'War & military', value: 'war-military' },
  { label: 'Sports', value: 'sports' },
  { label: 'Tech news', value: 'tech' },
]

// Lowercase ASCII words of a title or slug. "India's" becomes "india", not "india-s".
const words = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]s\b/g, '')
    .replace(/['’]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)

// Joins words with hyphens up to `max` characters, ending on a whole word.
const join = (list: string[], max: number) => {
  let out = ''
  for (const w of list) {
    const next = out ? `${out}-${w}` : w
    if (next.length > max) break
    out = next
  }
  return out || list.join('-').slice(0, max)
}

// A slug typed by hand: cleaned up, otherwise kept as written. Slugs already live pass through
// unchanged, so their URLs stay the same.
export const slugify = (s: string) => join(words(s), 80)

// Words a search result reads fine without.
const FILLER = new Set(
  'a an and are as at be by for from how in into is it its of on or over that the this to vs was were what when which who why with'.split(' '),
)

// A slug made from a title: its first six meaningful words, at most 60 characters.
// "India's forex reserves in 2025: a deep drawdown…" → "india-forex-reserves-2025-deep-drawdown".
export const slugFromTitle = (title: string) => {
  const all = words(title)
  const kept = all.filter((w) => !FILLER.has(w))
  return join((kept.length >= 2 ? kept : all).slice(0, 6), 60)
}
