// Share images (1200×630 JPEG) for social posts and link previews (WhatsApp, LinkedIn, X, Reddit…),
// drawn at build time with Satori (layout → SVG), resvg (SVG → PNG) and sharp (PNG → JPEG).
// A piece with a cover photo gets the photo with its title on top, like a video thumbnail; others
// get the site's squared-paper card. JPEG keeps the file well under WhatsApp's ~300 KB limit for
// the large preview.
import fs from 'node:fs';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';

const font = (pkg: string, file: string) => fs.readFileSync(path.join(process.cwd(), 'node_modules', pkg, 'files', file));

let fonts: Parameters<typeof satori>[1]['fonts'] | undefined;
const loadFonts = () =>
  (fonts ??= [
    { name: 'Serif', data: font('@fontsource/source-serif-4', 'source-serif-4-latin-600-normal.woff'), weight: 600 },
    { name: 'Serif Deva', data: font('@fontsource/noto-serif-devanagari', 'noto-serif-devanagari-devanagari-600-normal.woff'), weight: 600 },
    { name: 'Sans', data: font('@fontsource/inter', 'inter-latin-400-normal.woff'), weight: 400 },
    { name: 'Sans', data: font('@fontsource/inter', 'inter-latin-600-normal.woff'), weight: 600 },
    { name: 'Hand', data: font('@fontsource/pangolin', 'pangolin-latin-400-normal.woff'), weight: 400 },
    { name: 'Hand Deva', data: font('@fontsource/kalam', 'kalam-devanagari-400-normal.woff'), weight: 400 },
  ]);

const C = { paper: '#faf9f5', grid: '#ece4d6', ink: '#2a2320', ink2: '#4a403a', mute: '#7d7166', clay: '#d97757', clayD: '#b35a3c' };

// Tiny element helper, so the layout reads like markup without React.
type El = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, ...children: (El | string | null | false)[]): El => ({
  type,
  props: { style: { display: 'flex', ...style }, children: children.filter(Boolean) },
});

export interface OgCard {
  title: string;
  kicker?: string; // e.g. "Case study · Geopolitics"
  footer?: string; // e.g. "Your Name · 12 Mar 2026"
  accent?: string; // topic colour
  photo?: string; // cover photo address: drawn behind the title when set
  credit?: string; // "Photo: … · licence", printed on the photo
}

const underline = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 12" preserveAspectRatio="none"><path d="M3 8 C 80 2, 190 12, 297 4" fill="none" stroke="${C.clay}" stroke-width="5" stroke-linecap="round"/></svg>`,
)}`;

const stamp = (kicker: string, extra: Record<string, unknown> = {}) =>
  h(
    'div',
    {
      fontFamily: 'Hand, Hand Deva',
      fontSize: 28,
      color: C.clayD,
      border: `3px solid ${C.clayD}`,
      borderRadius: 8,
      padding: '6px 18px',
      marginTop: 12,
      flexShrink: 0,
      transform: 'rotate(-4deg)',
      backgroundColor: '#fffdf8',
      ...extra,
    },
    kicker,
  );

// The cover photo, cropped to 1200×630 around its most interesting part, as a data URI for Satori.
// Undefined when it can't be fetched or read: the piece then gets the paper card.
async function coverPhoto(url: string): Promise<string | undefined> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const jpg = await sharp(Buffer.from(await res.arrayBuffer()))
      .rotate()
      .resize(1200, 630, { fit: 'cover', position: sharp.strategy.attention })
      .jpeg({ quality: 88 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpg.toString('base64')}`;
  } catch (err) {
    console.warn(`[og] Cover photo skipped, using the paper card (${url}): ${(err as Error).message}`);
    return undefined;
  }
}

function photoTree(photo: string, { title, kicker, footer, accent = C.clay, credit }: OgCard): El {
  const size = title.length > 90 ? 48 : title.length > 60 ? 56 : 66;
  const white = '#fffdf8';
  const shadow = '0 2px 12px rgba(0,0,0,0.55)';
  const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);
  return h(
    'div',
    { width: 1200, height: 630, position: 'relative', backgroundColor: C.ink, fontFamily: 'Sans', color: white },
    { type: 'img', props: { src: photo, width: 1200, height: 630, style: { position: 'absolute', top: 0, left: 0 } } },
    // Darkens the top (brand) and, more, the bottom (title), so white text reads on any photo.
    h('div', {
      position: 'absolute',
      top: 0,
      left: 0,
      width: 1200,
      height: 630,
      backgroundImage:
        'linear-gradient(180deg, rgba(20,16,14,0.62) 0%, rgba(20,16,14,0.08) 30%, rgba(20,16,14,0.25) 48%, rgba(20,16,14,0.92) 100%)',
    }),
    h(
      'div',
      {
        position: 'absolute',
        top: 0,
        left: 0,
        width: 1200,
        height: 630,
        boxSizing: 'border-box',
        padding: '48px 64px 40px',
        flexDirection: 'column',
        justifyContent: 'space-between',
      },
      h(
        'div',
        { width: '100%', justifyContent: 'space-between', alignItems: 'flex-start', gap: 40 },
        h(
          'div',
          { flexDirection: 'column' },
          h('div', { fontFamily: 'Hand', fontSize: 38, textShadow: shadow }, 'The Global Ledger'),
          { type: 'img', props: { src: underline, width: 275, height: 12, style: { marginTop: -2 } } },
        ),
        kicker ? stamp(kicker, { boxShadow: '0 4px 14px rgba(0,0,0,0.35)' }) : null,
      ),
      h(
        'div',
        { flexDirection: 'column' },
        h('div', { width: 90, height: 10, borderRadius: 6, backgroundColor: accent, marginBottom: 22 }),
        h(
          'div',
          { fontFamily: 'Serif, Serif Deva', fontWeight: 600, fontSize: size, lineHeight: 1.12, letterSpacing: -1, textShadow: shadow, paddingRight: 30 },
          title,
        ),
        h(
          'div',
          { marginTop: 22, width: '100%', justifyContent: 'space-between', alignItems: 'flex-end', gap: 30 },
          h('div', { fontSize: 24, fontFamily: 'Sans, Hand Deva', color: 'rgba(255,253,248,0.88)', flexShrink: 0 }, footer ?? ' '),
          // Up to two lines, so the licence at the end of a long credit is not cut off.
          credit ? h('div', { maxWidth: 600, fontSize: 15, lineHeight: 1.3, color: 'rgba(255,253,248,0.75)', textAlign: 'right', justifyContent: 'flex-end' }, clip(credit, 150)) : null,
        ),
      ),
    ),
  );
}

// Characters the share fonts lack (non-breaking hyphens and spaces, soft hyphens) would print as
// empty boxes: swap them for plain ones.
const plain = (s?: string) => s?.replace(/[\u2010\u2011]/g, '-').replace(/[\u00a0\u202f]/g, ' ').replace(/\u00ad/g, '');

export async function ogJpg(raw: OgCard): Promise<Buffer> {
  const card = { ...raw, title: plain(raw.title)!, kicker: plain(raw.kicker), footer: plain(raw.footer), credit: plain(raw.credit) };
  const photo = card.photo ? await coverPhoto(card.photo) : undefined;
  const tree = photo ? photoTree(photo, card) : paperTree(card);
  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], { width: 1200, height: 630, fonts: loadFonts() });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
  return sharp(png).flatten({ background: C.paper }).jpeg({ quality: photo ? 80 : 90, mozjpeg: true }).toBuffer();
}

function paperTree({ title, kicker, footer, accent = C.clay }: OgCard): El {
  const size = title.length > 90 ? 52 : title.length > 60 ? 62 : 74;
  return h(
    'div',
    {
      width: 1200,
      height: 630,
      boxSizing: 'border-box',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '64px 72px',
      backgroundColor: C.paper,
      backgroundImage: `linear-gradient(${C.grid} 1.5px, transparent 1.5px), linear-gradient(90deg, ${C.grid} 1.5px, transparent 1.5px)`,
      backgroundSize: '40px 40px',
      fontFamily: 'Sans',
      color: C.ink,
    },
    h(
      'div',
      { width: '100%', justifyContent: 'space-between', alignItems: 'flex-start', gap: 40 },
      h(
        'div',
        { flexDirection: 'column' },
        h('div', { fontFamily: 'Hand', fontSize: 40 }, 'The Global Ledger'),
        { type: 'img', props: { src: underline, width: 290, height: 12, style: { marginTop: -2 } } },
      ),
      kicker ? stamp(kicker) : null,
    ),
    h(
      'div',
      { flexDirection: 'column', paddingRight: 40 },
      h('div', { width: 90, height: 10, borderRadius: 6, backgroundColor: accent, marginBottom: 28 }),
      h('div', { fontFamily: 'Serif, Serif Deva', fontWeight: 600, fontSize: size, lineHeight: 1.12, letterSpacing: -1 }, title),
    ),
    h('div', { fontSize: 26, color: C.mute, fontFamily: 'Sans, Hand Deva', minHeight: 32 }, footer ?? ' '),
  );
}
