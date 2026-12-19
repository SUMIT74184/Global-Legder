import crypto from 'crypto'
import dns from 'dns/promises'
import net from 'net'
import type { CollectionConfig, PayloadRequest, RichTextField, Where } from 'payload'
import { mcpPlugin, type MCPPluginConfig } from '@payloadcms/plugin-mcp'
import { convertLexicalToMarkdown, convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { z } from 'zod'

import { isAdmin, isAdminField } from './access'
import { BLOCK_GUIDE, blockFields, blockNode, checkBlocks, csvToolParameters, csvUpload, extractBlocks, type ParsedBlock } from './mcpBlocks'
import { TOPIC_OPTIONS, TYPE_OPTIONS } from './taxonomy'

// Claude (Claude Code, Claude Desktop, claude.ai) or Codex connects here over MCP at /cms-api/mcp with an API
// key that an admin creates under MCP → API Keys. A key acts as the account it is bound to, with that
// account's normal permissions. The tools below only ever save drafts: a person publishes from the
// admin panel. Pieces by an author account also go through the review in src/review.ts.

const RULES = `You write for The Global Ledger, a site of research articles, case studies and financial reports. The site owner set these rules; they always apply.

Sources
1. Write only what the user asks for, built on the instructions, data and sources they give you. Their material comes first: do not contradict it, and do not go beyond it without saying so.
2. Where the user gives no sources, or theirs do not cover a point, use only open, publicly available sources: official statistics, central banks, governments and international bodies (IMF, World Bank, BIS, UN, OECD), company filings, reputable news outlets, published research. No paywalled, leaked or private material.
3. Every figure, quote and factual claim needs a source. Cite it in the text with a footnote and list it under references. Never invent numbers, quotes, sources or URLs. If you cannot find a source for a claim, leave the claim out and tell the user.

Images
4. Use only images the user supplies or openly licensed ones (Wikimedia Commons, public domain, government works, Unsplash, Pexels). Record the credit and licence when uploading, and add a reference for any licence that requires attribution. Never use news-agency or stock photos you have no licence for.

Format
5. The body is Markdown. Use ## and ### headings (the title is a separate field), short paragraphs, lists and links. Footnotes: put [^1] after the claim and a line "[^1]: What the source says. https://source.url" anywhere in the Markdown.
6. When editing a piece, keep every {{keep …}} line where it should stay: each stands for a chart, map, image or other block already in the piece (get_piece lists what each one holds under "blocks"). Delete the line only to remove that block; to change a chart, timeline, map or note, replace its line with a new fenced block. Add an uploaded image to the body with a line {{image <media id>}}.
7. Add charts, timelines and maps where they help the reader. A chart's data must come from the piece's cited sources: upload it with upload_csv, then put the block in the body as described below.

Publishing
8. You save drafts only; you cannot publish. When a draft is ready, give the user its admin link so they can review and publish it.

${BLOCK_GUIDE}`

type Tool = NonNullable<NonNullable<MCPPluginConfig['mcp']>['tools']>[number]
type Node = { type: string; children?: Node[]; text?: string; [key: string]: unknown }
type Body = { root: Node }

const reply = (data: unknown) => ({
  content: [{ type: 'text' as const, text: typeof data === 'string' ? data : JSON.stringify(data, null, 2) }],
})

const siteURL = () => (process.env.PAYLOAD_PUBLIC_URL || 'http://localhost:4321').replace(/\/$/, '')
const adminLink = (id: number | string) => `${siteURL()}/admin/collections/articles/${id}`
const today = () => new Date().toISOString().slice(0, 10)
const newId = () => crypto.randomBytes(12).toString('hex')

// The account behind the key must be able to write pieces.
const writer = (req: PayloadRequest) => {
  const role = (req.user as { role?: string } | null)?.role
  if (role !== 'admin' && role !== 'editor' && role !== 'author') {
    throw new Error('The account this API key belongs to cannot write pieces. Bind the key to an admin, editor or author account.')
  }
  return req.user!
}

const editorConfig = (req: PayloadRequest) => {
  const field = req.payload.collections.articles.config.flattenedFields.find((f) => f.name === 'body')
  return editorConfigFactory.fromField({ field: field as RichTextField })
}

const visit = (node: Node, fn: (children: Node[]) => Node[]) => {
  if (!Array.isArray(node.children)) return
  node.children = fn(node.children)
  node.children.forEach((child) => visit(child, fn))
}

// --- Lexical body → Markdown, for reading and editing a piece ------------------------------------

// Footnotes become [^n] markers with definitions at the end. Blocks and images, which Markdown can't
// hold, become {{keep <id> …}} lines that markdownToBody puts back.
export function bodyToMarkdown(req: PayloadRequest, body: Body | null | undefined): string {
  if (!body?.root) return ''
  const data = structuredClone(body)
  const notes: string[] = []
  // Same note and link → same [^n], so a source cited several times gets one definition.
  const noteNumber = new Map<string, number>()
  const label = (n: Node) => {
    const f = (n.fields ?? {}) as Record<string, unknown>
    if (n.type === 'upload') return `image${typeof n.value === 'object' && n.value ? ` "${(n.value as { alt?: string }).alt ?? ''}"` : ''}`
    const title = f.title || f.caption || f.blockName
    return `${String(f.blockType ?? 'block')}${title ? ` "${String(title)}"` : ''}`
  }
  visit(data.root, (children) =>
    children.map((n) => {
      if (n.type === 'inlineBlock' && (n.fields as { blockType?: string })?.blockType === 'footnote') {
        const f = n.fields as { note?: string; url?: string }
        const def = `${(f.note ?? '').replace(/\s+/g, ' ').trim()}${f.url ? ` ${f.url.trim()}` : ''}`
        let num = noteNumber.get(def)
        if (!num) {
          num = notes.length + 1
          noteNumber.set(def, num)
          notes.push(`[^${num}]: ${def}`)
        }
        return { type: 'text', text: `[^${num}]`, format: 0, detail: 0, mode: 'normal', style: '', version: 1 }
      }
      if (n.type === 'block' || n.type === 'upload' || n.type === 'inlineBlock') {
        const key = keepKey(n)
        return paragraph(`{{keep ${key} ${label(n)}}}`)
      }
      return n
    }),
  )
  const markdown = convertLexicalToMarkdown({ data: data as never, editorConfig: editorConfig(req) })
  return notes.length ? `${markdown.trim()}\n\n${notes.join('\n')}\n` : markdown
}

const keepKey = (n: Node) => String((n.fields as { id?: string } | undefined)?.id ?? n.id ?? '')

// What each {{keep}} block holds, in the fenced-block shape, so a chart can be rewritten with changes.
function listBlocks(body: Body | null | undefined) {
  const out: { keep: string; blockType: string; fields: Record<string, unknown> }[] = []
  const walk = (n: Node) => {
    if (n.type === 'block') {
      const f = (n.fields ?? {}) as Record<string, unknown>
      const { blockType, ...rest } = blockFields(f)
      out.push({ keep: keepKey(n), blockType: String(blockType ?? ''), fields: rest })
    }
    n.children?.forEach(walk)
  }
  if (body?.root) walk(body.root)
  return out
}

const paragraph = (text: string): Node => ({
  type: 'paragraph',
  format: '',
  indent: 0,
  version: 1,
  direction: 'ltr',
  textFormat: 0,
  children: [{ type: 'text', text, format: 0, detail: 0, mode: 'normal', style: '', version: 1 }],
})

// --- Markdown → Lexical body, for writing a piece -------------------------------------------------

const FOOTNOTE_DEF = /^\[\^([^\]\s]+)\]:[ \t]*(.+)$/gm
const FOOTNOTE_REF = /\[\^([^\]\s]+)\]/g
const URL_AT_END = /\s*<?(https?:\/\/[^\s>]+)>?\s*$/
const PLACEHOLDER = /^\{\{\s*(keep|image|block)\s+([\w-]+)[^}]*\}\}$/

export function markdownToBody(req: PayloadRequest, markdown: string, previous?: Body | null) {
  const warnings: string[] = []

  // Fenced chart, timeline, map and note blocks (src/mcpBlocks.ts) become {{block n}} lines first.
  const fenced = extractBlocks(markdown)
  if (fenced.errors.length) throw new Error(`Nothing was saved. Fix these blocks:\n${fenced.errors.join('\n')}`)

  // Footnote definitions: "[^key]: note text https://url"
  const notes = new Map<string, { note: string; url?: string }>()
  const md = fenced.markdown.replace(FOOTNOTE_DEF, (_, key: string, rest: string) => {
    const m = rest.match(URL_AT_END)
    const url = m?.[1]
    const note = (m ? rest.slice(0, m.index) : rest).trim() || url || ''
    notes.set(key, { note, url })
    return ''
  })

  const body = convertMarkdownToLexical({ editorConfig: editorConfig(req), markdown: md.trim() }) as unknown as Body

  // Blocks and images kept from the earlier version, by id.
  const kept = new Map<string, Node>()
  if (previous?.root) {
    const collect = (n: Node) => {
      if (n.type === 'block' || n.type === 'upload' || n.type === 'inlineBlock') {
        const key = keepKey(n)
        if (key) kept.set(key, n)
      }
      n.children?.forEach(collect)
    }
    collect(previous.root)
  }

  const used = new Set<string>()
  const images: number[] = []
  const blocks: ParsedBlock[] = []
  visit(body.root, (children) =>
    children.flatMap((n): Node[] => {
      // A paragraph that is only a {{keep id}}, {{image id}} or {{block n}} line.
      if (n.type === 'paragraph' && n.children?.length === 1 && n.children[0].type === 'text') {
        const m = n.children[0].text?.trim().match(PLACEHOLDER)
        if (m?.[1] === 'block') {
          const block = fenced.blocks.get(m[2])
          if (!block) {
            warnings.push(`{{block ${m[2]}}} is not a block written in this Markdown; the line was dropped. Write blocks as fenced \`\`\`barChart (etc.) blocks.`)
            return []
          }
          blocks.push(block)
          return [blockNode(block) as unknown as Node]
        }
        if (m?.[1] === 'keep') {
          const node = kept.get(m[2])
          if (node) return [node]
          warnings.push(`{{keep ${m[2]}}} does not match a block in this piece; the line was dropped.`)
          return []
        }
        if (m?.[1] === 'image') {
          if (!/^\d+$/.test(m[2])) {
            warnings.push(`{{image ${m[2]}}} needs a numeric media id; the line was dropped.`)
            return []
          }
          images.push(Number(m[2]))
          return [{ type: 'upload', version: 3, format: '', id: newId(), fields: null, relationTo: 'media', value: Number(m[2]) }]
        }
      }
      // Footnote markers inside text.
      if (n.type === 'text' && typeof n.text === 'string' && FOOTNOTE_REF.test(n.text)) {
        FOOTNOTE_REF.lastIndex = 0
        const out: Node[] = []
        let last = 0
        for (const m of n.text.matchAll(FOOTNOTE_REF)) {
          const def = notes.get(m[1])
          if (!def) {
            warnings.push(`Footnote [^${m[1]}] has no definition; it was left as text.`)
            continue
          }
          used.add(m[1])
          if (m.index! > last) out.push({ ...n, text: n.text.slice(last, m.index) })
          out.push({ type: 'inlineBlock', version: 1, fields: { id: newId(), blockName: '', blockType: 'footnote', note: def.note, ...(def.url ? { url: def.url } : {}) } })
          last = m.index! + m[0].length
        }
        if (last < n.text.length) out.push({ ...n, text: n.text.slice(last) })
        return out
      }
      return [n]
    }),
  )
  for (const key of notes.keys()) if (!used.has(key)) warnings.push(`Footnote [^${key}] is defined but never cited in the text.`)
  if (blocks.length < fenced.blocks.size) warnings.push('A fenced block sat inside a list, quote or table and was dropped. Put each block on its own, between paragraphs.')
  return { body, warnings, images, blocks }
}

// Chart blocks must name an uploaded CSV and real columns; a mistake stops the save.
async function checkChartBlocks(req: PayloadRequest, blocks: ParsedBlock[]) {
  const { errors, warnings } = await checkBlocks(req, blocks)
  if (errors.length) throw new Error(`Nothing was saved. Fix these charts:\n${errors.join('\n')}`)
  return warnings
}

// Image ids must exist: a draft skips validation, so a wrong id would otherwise fail in the database.
async function checkImages(req: PayloadRequest, ids: (number | undefined)[]) {
  const wanted = [...new Set(ids.filter((id): id is number => typeof id === 'number'))]
  if (!wanted.length) return
  const { docs } = await req.payload.find({ collection: 'media', where: { id: { in: wanted } }, limit: wanted.length, depth: 0, pagination: false, req, select: {} })
  const missing = wanted.filter((id) => !docs.some((d) => d.id === id))
  if (missing.length) throw new Error(`No image with id ${missing.join(', ')}. Upload it first with upload_image.`)
}

// --- Shared input shapes ----------------------------------------------------------------------------

const topic = z.enum(TOPIC_OPTIONS.map((o) => o.value) as [string, ...string[]])
const type = z.enum(TYPE_OPTIONS.map((o) => o.value) as [string, ...string[]])
const locale = z.enum(['en', 'hi']).default('en').describe('Language version to write: en (English, the default) or hi (Hindi).')

const reference = z.object({
  title: z.string().min(1).describe('Title of the source document or page'),
  url: z.string().url(),
  publisher: z.string().optional().describe('e.g. "IMF", "Reserve Bank of India", "Reuters"'),
  accessed: z.string().optional().describe('YYYY-MM-DD the source was read; defaults to today'),
  archived: z.string().url().optional().describe('Archived copy, e.g. a web.archive.org link'),
})
type Reference = z.infer<typeof reference>
const references = (refs: Reference[]) => refs.map((r) => ({ ...r, accessed: r.accessed || today() }))

const pieceFields = {
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(400).describe('One or two sentences on what the piece finds. Shown on cards and in search results.'),
  markdown: z
    .string()
    .min(1)
    .describe('The body in Markdown, with [^n] footnotes and fenced ```barChart, ```lineChart, ```timeline, ```map or ```note blocks (fields as JSON). Do not repeat the title as a heading.'),
  topic,
  type: type.default('research'),
  tags: z.array(z.string()).max(12).optional(),
  references: z.array(reference).min(1).describe('Every source the piece relies on.'),
  heroImageId: z.number().int().optional().describe('Media id from upload_image, shown at the top of the piece.'),
}

const pieceSummary = (doc: Record<string, unknown>) => ({
  id: doc.id,
  title: doc.title,
  slug: doc.slug,
  status: doc._status,
  review: (doc.review as { state?: string } | undefined)?.state ?? null,
  topic: doc.topic,
  type: doc.type,
  pubDate: doc.pubDate,
  admin: adminLink(doc.id as number),
})

// --- Tools ------------------------------------------------------------------------------------------

const listPieces: Tool = {
  name: 'list_pieces',
  description: 'List pieces on The Global Ledger (newest first), including drafts this account can see. Use it to check what is already covered before writing.',
  parameters: {
    search: z.string().optional().describe('Words to look for in the title'),
    topic: topic.optional(),
    status: z.enum(['draft', 'published']).optional(),
    limit: z.number().int().min(1).max(50).default(20),
  },
  handler: async (args, req) => {
    const user = writer(req)
    const { search, topic, status, limit } = args as { search?: string; topic?: string; status?: string; limit: number }
    const and: Where[] = []
    if (search) and.push({ title: { like: search } })
    if (topic) and.push({ topic: { equals: topic } })
    if (status) and.push({ _status: { equals: status } })
    const { docs, totalDocs } = await req.payload.find({
      collection: 'articles',
      where: and.length ? { and } : undefined,
      sort: '-pubDate',
      limit,
      depth: 0,
      draft: true,
      overrideAccess: false,
      user,
      req,
      select: { title: true, slug: true, _status: true, review: true, topic: true, type: true, pubDate: true },
    })
    return reply({ total: totalDocs, pieces: docs.map((d) => pieceSummary(d as never)) })
  },
}

const getPiece: Tool = {
  name: 'get_piece',
  description: 'Read one piece (its latest draft if it has one) with the body as Markdown, ready to edit and send back with update_draft.',
  parameters: {
    id: z.number().int().optional(),
    slug: z.string().optional(),
    locale,
  },
  handler: async (args, req) => {
    const user = writer(req)
    const { id, slug, locale } = args as { id?: number; slug?: string; locale: 'en' | 'hi' }
    if (!id && !slug) throw new Error('Give an id or a slug.')
    const { docs } = await req.payload.find({
      collection: 'articles',
      where: id ? { id: { equals: id } } : { slug: { equals: slug } },
      limit: 1,
      depth: 1,
      draft: true,
      locale,
      overrideAccess: false,
      user,
      req,
    })
    const doc = docs[0] as unknown as Record<string, unknown> | undefined
    if (!doc) throw new Error('No piece found (or this account cannot see it).')
    const hero = doc.hero as { id?: number; url?: string; alt?: string } | null
    return reply({
      ...pieceSummary(doc),
      description: doc.description,
      tags: doc.tags,
      byline: doc.byline,
      hero: hero ? { id: hero.id, url: hero.url, alt: hero.alt } : null,
      references: doc.references,
      updates: doc.updates,
      reviewFeedback: (({ note, aiSummary, aiIssues }) => (note || aiSummary || aiIssues ? { note, aiSummary, aiIssues } : null))(
        (doc.review ?? {}) as { note?: string; aiSummary?: string; aiIssues?: string },
      ),
      markdown: bodyToMarkdown(req, doc.body as Body),
      blocks: listBlocks(doc.body as Body),
    })
  },
}

const createDraft: Tool = {
  name: 'create_draft',
  description: 'Save a new piece as a draft. It is not published: the site owner reviews and publishes it in the admin panel. Returns the admin link.',
  parameters: { ...pieceFields, locale },
  handler: async (args, req) => {
    const user = writer(req)
    const a = args as z.infer<z.ZodObject<typeof pieceFields>> & { locale: 'en' | 'hi' }
    const { body, warnings, images, blocks } = markdownToBody(req, a.markdown)
    await checkImages(req, [a.heroImageId, ...images])
    warnings.push(...(await checkChartBlocks(req, blocks)))
    const doc = await req.payload.create({
      collection: 'articles',
      locale: a.locale,
      draft: true,
      overrideAccess: false,
      user,
      req,
      data: {
        _status: 'draft',
        title: a.title,
        description: a.description,
        body: body as never,
        topic: a.topic as never,
        type: a.type as never,
        tags: a.tags,
        references: references(a.references),
        hero: a.heroImageId,
      },
    })
    return reply({ saved: 'draft', ...pieceSummary(doc as never), warnings })
  },
}

const updateDraft: Tool = {
  name: 'update_draft',
  description:
    'Change a piece. Saved as a new draft version: if the piece is live, the live version stays as it is until someone publishes the draft. Only the fields you pass change; references, if passed, replace the whole list.',
  parameters: {
    id: z.number().int(),
    locale,
    title: pieceFields.title.optional(),
    description: pieceFields.description.optional(),
    markdown: pieceFields.markdown.optional(),
    topic: topic.optional(),
    type: type.optional(),
    tags: pieceFields.tags,
    references: z.array(reference).min(1).optional(),
    heroImageId: pieceFields.heroImageId,
    addUpdate: z.string().optional().describe('A dated note for readers, e.g. "Added Q3 figures." Dated today.'),
  },
  handler: async (args, req) => {
    const user = writer(req)
    const a = args as Record<string, unknown> & { id: number; locale: 'en' | 'hi' }
    const current = (await req.payload.findByID({
      collection: 'articles',
      id: a.id,
      draft: true,
      locale: a.locale,
      depth: 0,
      overrideAccess: false,
      user,
      req,
    })) as unknown as Record<string, unknown>

    const data: Record<string, unknown> = { _status: 'draft' }
    for (const key of ['title', 'description', 'topic', 'type', 'tags'] as const) if (a[key] !== undefined) data[key] = a[key]
    if (a.heroImageId !== undefined) data.hero = a.heroImageId
    if (a.references) data.references = references(a.references as Reference[])
    if (a.addUpdate) data.updates = [...((current.updates as unknown[]) ?? []), { date: today(), note: a.addUpdate }]
    let warnings: string[] = []
    const images: number[] = []
    let blocks: ParsedBlock[] = []
    if (typeof a.markdown === 'string') {
      const out = markdownToBody(req, a.markdown, current.body as Body)
      data.body = out.body
      warnings = out.warnings
      images.push(...out.images)
      blocks = out.blocks
    }
    await checkImages(req, [a.heroImageId as number | undefined, ...images])
    warnings.push(...(await checkChartBlocks(req, blocks)))
    const doc = await req.payload.update({
      collection: 'articles',
      id: a.id,
      locale: a.locale,
      draft: true,
      overrideAccess: false,
      user,
      req,
      data,
    })
    return reply({ saved: 'draft', ...pieceSummary(doc as never), warnings })
  },
}

// --- Images -----------------------------------------------------------------------------------------

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
const MAX_IMAGE = 15 * 1024 * 1024

// The server fetches the image itself, so refuse addresses inside private networks.
const privateAddress = (ip: string) => {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number)
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224
  }
  const v6 = ip.toLowerCase()
  if (v6.startsWith('::ffff:')) return privateAddress(v6.slice(7))
  return v6 === '::' || v6 === '::1' || v6.startsWith('fc') || v6.startsWith('fd') || v6.startsWith('fe80')
}

async function fetchImage(url: string) {
  let target = new URL(url)
  for (let hop = 0; hop < 4; hop++) {
    if (target.protocol !== 'https:' && target.protocol !== 'http:') throw new Error('Only http and https image links are accepted.')
    const host = target.hostname.replace(/^\[|\]$/g, '')
    const addresses = net.isIP(host) ? [host] : (await dns.lookup(host, { all: true })).map((r) => r.address)
    if (!addresses.length || addresses.some(privateAddress)) throw new Error('That address is not allowed.')
    const res = await fetch(target, { redirect: 'manual', headers: { 'User-Agent': `GlobalLedgerBot/1.0 (+${siteURL()})`, Accept: 'image/*' }, signal: AbortSignal.timeout(20_000) })
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      target = new URL(res.headers.get('location')!, target)
      continue
    }
    if (!res.ok) throw new Error(`The image link answered ${res.status}.`)
    const mimetype = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
    if (!IMAGE_TYPES.includes(mimetype)) throw new Error(`Not a supported image (${mimetype || 'unknown type'}). Use JPEG, PNG, WebP, GIF or AVIF.`)
    if (Number(res.headers.get('content-length') ?? 0) > MAX_IMAGE) throw new Error('The image is larger than 15 MB.')
    const data = Buffer.from(await res.arrayBuffer())
    if (data.length > MAX_IMAGE) throw new Error('The image is larger than 15 MB.')
    return { data, mimetype, finalURL: target }
  }
  throw new Error('Too many redirects.')
}

const uploadImage: Tool = {
  name: 'upload_image',
  description:
    'Upload an image to the site from a public link. Only for images the user supplied or that are openly licensed. Returns a media id: use it as heroImageId, or put {{image <id>}} on its own line in the Markdown body.',
  parameters: {
    url: z.string().url().describe('Direct link to the image file'),
    alt: z.string().min(3).max(300).describe('What the image shows, for readers who cannot see it'),
    credit: z.string().min(1).max(200).describe('Photographer, creator or owner, e.g. "Jane Doe / Wikimedia Commons"'),
    license: z.string().min(1).max(100).describe('e.g. "CC BY-SA 4.0", "Public domain", "Unsplash License", "Supplied by the site owner"'),
    sourceUrl: z.string().url().optional().describe('The page the image comes from, e.g. its Wikimedia Commons file page'),
  },
  handler: async (args, req) => {
    const user = writer(req)
    const a = args as { url: string; alt: string; credit: string; license: string; sourceUrl?: string }
    const { data, mimetype, finalURL } = await fetchImage(a.url)
    const ext = mimetype.split('/')[1].replace('jpeg', 'jpg')
    const base = decodeURIComponent(finalURL.pathname.split('/').pop() || 'image').replace(/\.[a-z0-9]+$/i, '').replace(/[^\w-]+/g, '-').slice(0, 60) || 'image'
    const doc = await req.payload.create({
      collection: 'media',
      overrideAccess: false,
      user,
      req,
      data: { alt: a.alt, credit: a.credit, license: a.license, sourceUrl: a.sourceUrl ?? a.url },
      file: { data, mimetype, name: `${base}.${ext}`, size: data.length },
    })
    return reply({ id: doc.id, url: doc.url, alt: doc.alt, credit: a.credit, license: a.license })
  },
}

// --- Chart data -------------------------------------------------------------------------------------

const uploadCsv: Tool = {
  name: 'upload_csv',
  description:
    'Upload the data behind a bar or line chart as CSV text. Use only figures from the piece\'s cited sources. Returns a media id and the column names: put the id in a ```barChart or ```lineChart block as "csv", and use the column names as "x" and "y".',
  parameters: csvToolParameters,
  handler: async (args, req) => {
    const user = writer(req)
    const { data, file, summary } = csvUpload(args as Parameters<typeof csvUpload>[0])
    const doc = await req.payload.create({ collection: 'media', overrideAccess: false, user, req, data, file })
    return reply({ id: doc.id, filename: doc.filename, ...summary })
  },
}

// --- Plugin -----------------------------------------------------------------------------------------

// Keys are made and seen only by admins. An admin can bind a key to another account, for example an
// author account named after the desk whose byline the drafts should carry.
const adminOnlyKeys = (collection: CollectionConfig): CollectionConfig => ({
  ...collection,
  admin: { ...collection.admin, hidden: ({ user }) => (user as { role?: string } | null)?.role !== 'admin' },
  access: { ...collection.access, create: isAdmin, read: isAdmin, update: isAdmin, delete: isAdmin, unlock: isAdmin },
  fields: collection.fields.map((f) =>
    f.type === 'relationship' && f.name === 'user'
      ? {
          ...f,
          access: { ...f.access, create: isAdminField },
          // Accounts are made under Users; the inline "+" drawer is turned off here.
          admin: { ...f.admin, allowCreate: false, description: 'The account Claude acts as: drafts show its name, and Claude gets its permissions. Create the account under Users first.' },
        }
      : f,
  ) as CollectionConfig['fields'],
})

export const ledgerMCP = mcpPlugin({
  // No generic create/update tools: the body is stored as Lexical JSON, which the tools above write
  // from Markdown.
  collections: {},
  overrideApiKeyCollection: adminOnlyKeys,
  mcp: {
    serverOptions: {
      serverInfo: { name: 'The Global Ledger', version: '1.0.0' },
      instructions: RULES,
    },
    tools: [listPieces, getPiece, createDraft, updateDraft, uploadImage, uploadCsv],
    prompts: [
      {
        name: 'write_piece',
        title: 'Write a piece for The Global Ledger',
        description: 'Research and draft a piece from a brief, following the site rules.',
        argsSchema: {
          brief: z.string().describe('What to write: subject, angle, length, audience'),
          sources: z.string().optional().describe('Your own data, notes or links to build on'),
        },
        handler: (args) => {
          const { brief, sources } = args as { brief: string; sources?: string }
          return {
            messages: [
              {
                role: 'user',
                content: {
                  type: 'text',
                  text: `${RULES}\n\nBrief: ${brief}\n\n${
                    sources ? `My sources and data (build on these first):\n${sources}` : 'I have not given sources: use open, public sources only, and cite each one.'
                  }\n\nCheck list_pieces for what the site already covers, research, upload the data for any charts with upload_csv, then save the piece with create_draft (charts, timelines and maps as fenced blocks) and give me the admin link and a list of anything you could not source.`,
                },
              },
            ],
          }
        },
      },
    ],
  },
})
