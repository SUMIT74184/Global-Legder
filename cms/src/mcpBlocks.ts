import crypto from 'crypto'
import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import type { PayloadRequest } from 'payload'
import { z } from 'zod'

// Charts, timelines, maps and sticky notes for pieces written over MCP (src/mcp.ts). Markdown cannot
// hold these blocks, so a piece carries each one as a fenced block whose body is the block's fields as
// JSON:
//
//   ```barChart
//   {"csv": 41, "x": "Country", "y": "Reserves (US$ bn)", "title": "…", "source": "RBI"}
//   ```
//
// extractBlocks() swaps each fence for a {{block n}} line before the Markdown is converted, and
// blockNode() turns the checked fields into the same Lexical node the editor makes. Field names follow
// src/blocks.ts; the site draws the nodes in src/components/RichNode.astro.

const newId = () => crypto.randomBytes(12).toString('hex')

// --- Block fields ---------------------------------------------------------------------------------

const csvChart = {
  csv: z.number().int().describe('Media id from upload_csv'),
  x: z.string().min(1),
  y: z.string().min(1),
  title: z.string().min(1),
  unit: z.string().optional(),
  source: z.string().min(1),
  sourceUrl: z.string().url().optional(),
  note: z.string().optional(),
}

const ROUTE_COLOURS = ['clay', 'olive', 'gold', 'sky', 'heather', 'ink'] as const

const SCHEMAS = {
  barChart: z
    .object({
      ...csvChart,
      sort: z.enum(['desc', 'none']).default('desc'),
      highlight: z.string().optional(),
    })
    .strict(),
  chart: z.object({ ...csvChart, notebook: z.string().url().optional() }).strict(),
  timeline: z
    .object({
      title: z.string().optional(),
      events: z.array(z.object({ date: z.string().min(1), title: z.string().min(1), text: z.string().optional() }).strict()).min(1),
    })
    .strict(),
  map: z
    .object({
      title: z.string().min(1),
      places: z
        .array(
          z
            .object({
              name: z.string().min(1),
              lat: z.number().min(-90).max(90),
              lng: z.number().min(-180).max(180),
              kind: z.enum(['point', 'key', 'event']).default('point'),
              note: z.string().optional(),
            })
            .strict(),
        )
        .default([]),
      routes: z
        .array(
          z
            .object({
              label: z.string().optional(),
              colour: z.enum(ROUTE_COLOURS).default('clay'),
              dashed: z.boolean().default(false),
              path: z.array(z.tuple([z.number().min(-90).max(90), z.number().min(-180).max(180)])).min(2),
            })
            .strict(),
        )
        .default([]),
      source: z.string().optional(),
      height: z.enum(['sm', 'md', 'lg']).default('md'),
      caption: z.string().optional(),
    })
    .strict()
    .refine((m) => m.places.length || m.routes.length, 'A map needs at least one place or route.'),
  note: z.object({ title: z.string().optional(), text: z.string().min(1) }).strict(),
} as const

type BlockType = keyof typeof SCHEMAS
const ALIASES: Record<string, BlockType> = { barchart: 'barChart', chart: 'chart', linechart: 'chart', timeline: 'timeline', map: 'map', note: 'note' }

export const BLOCK_GUIDE = `Charts, timelines, maps and sticky notes go in the body as fenced blocks: a line \`\`\`barChart (or lineChart, timeline, map, note), the block's fields as one JSON object, then a line \`\`\`. Each sits where it should appear.
- barChart: {"csv": <id from upload_csv>, "x": "<label column>", "y": "<value column>", "title", "unit"?, "sort"?: "desc"|"none", "highlight"?: "<one label>", "source", "sourceUrl"?, "note"?}
- lineChart: {"csv", "x": "<x column, e.g. year>", "y", "title", "unit"?, "source", "sourceUrl"?, "notebook"?, "note"?}
- timeline: {"title"?, "events": [{"date": "12 Mar 2022", "title", "text"?}]}
- map: {"title", "places": [{"name", "lat", "lng", "kind"?: "point"|"key"|"event", "note"?}], "routes"?: [{"label"?, "colour"?: "clay"|"olive"|"gold"|"sky"|"heather"|"ink", "dashed"?, "path": [[lat, lng], …]}], "source"?, "height"?: "sm"|"md"|"lg", "caption"?}
- note: {"title"?, "text"}
Column names must match the CSV's first row. Footnote markers do not work inside blocks: give a chart its "source" and cite the same source in the text.`

// --- Markdown fences ------------------------------------------------------------------------------

const FENCE = /^```[ \t]*(barChart|chart|lineChart|timeline|map|note)[ \t]*\r?\n([\s\S]*?)\r?\n```[ \t]*$/gim

export type ParsedBlock = { blockType: BlockType; fields: Record<string, unknown> }

// Swaps fenced blocks for {{block n}} lines. Bad JSON or fields are errors: the caller saves nothing.
export function extractBlocks(markdown: string) {
  const blocks = new Map<string, ParsedBlock>()
  const errors: string[] = []
  let n = 0
  const md = markdown.replace(FENCE, (_, kind: string, json: string) => {
    n += 1
    const blockType = ALIASES[kind.toLowerCase()]
    let raw: unknown
    try {
      raw = JSON.parse(json)
    } catch (e) {
      errors.push(`Block ${n} (${kind}): not valid JSON (${(e as Error).message}).`)
      return ''
    }
    const parsed = SCHEMAS[blockType].safeParse(raw)
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => `${i.path.join('.') || 'block'}: ${i.message.replace(/\.$/, '')}`).join('; ')
      errors.push(`Block ${n} (${kind}): ${issues}.`)
      return ''
    }
    const key = String(n)
    blocks.set(key, { blockType, fields: parsed.data as Record<string, unknown> })
    return `\n\n{{block ${key}}}\n\n`
  })
  return { markdown: md, blocks, errors }
}

// The Lexical node the editor would make. Array rows get ids, as the editor gives them.
export function blockNode({ blockType, fields }: ParsedBlock) {
  const f: Record<string, unknown> = { ...fields }
  if (blockType === 'timeline') f.events = (f.events as object[]).map((e) => ({ id: newId(), ...e }))
  if (blockType === 'map') {
    f.places = (f.places as object[]).map((p) => ({ id: newId(), ...p }))
    f.routes = (f.routes as { path: [number, number][] }[]).map((r) => ({
      id: newId(),
      ...r,
      path: r.path.map(([lat, lng]) => `${lat}, ${lng}`).join('\n'),
    }))
  }
  return { type: 'block', version: 2, format: '', fields: { id: newId(), blockName: '', blockType, ...f } }
}

// A stored block's fields in the shape the fences take, so get_piece can show what a {{keep}} line
// holds. Empty values, row ids and the editor's bookkeeping are left out.
export function blockFields(fields: Record<string, unknown>) {
  const clean = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(clean)
    if (v && typeof v === 'object') {
      return Object.fromEntries(
        Object.entries(v)
          .filter(([k, x]) => k !== 'id' && x !== null && x !== undefined && x !== '')
          .map(([k, x]) => [k, clean(x)]),
      )
    }
    return v
  }
  const { id: _id, blockName: _name, ...rest } = fields
  // A populated upload is an object; the fence takes its id.
  if (rest.csv && typeof rest.csv === 'object') rest.csv = (rest.csv as { id?: number }).id
  const out = clean(rest) as Record<string, unknown>
  if (Array.isArray(out.routes)) {
    out.routes = (out.routes as { path?: string }[]).map((r) => ({
      ...r,
      path: String(r.path ?? '')
        .split('\n')
        .map((l) => l.split(',').map((s) => Number(s.trim())))
        .filter((p) => p.length === 2 && p.every(Number.isFinite)),
    }))
  }
  return out
}

// --- CSV ------------------------------------------------------------------------------------------

// RFC 4180-style, as in src/lib/chart.ts on the site: optional BOM, quoted fields, CRLF or LF.
export function parseCsv(text: string) {
  const src = text.replace(/^﻿/, '')
  const records: string[][] = []
  let field = ''
  let record: string[] = []
  let quoted = false
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') (field += '"'), i++
      else if (c === '"') quoted = false
      else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') record.push(field), (field = '')
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++
      record.push(field), records.push(record), (field = ''), (record = [])
    } else field += c
  }
  if (field || record.length) record.push(field), records.push(record)
  const [head = [], ...rows] = records.filter((r) => r.some((v) => v.trim()))
  return { headers: head.map((h) => h.trim()), rows: rows.map((r) => r.map((v) => v.trim())) }
}

const norm = (s: string) => s.replace(/^﻿/, '').trim().toLowerCase().replace(/\s+/g, ' ')
// As the site reads numbers: "51.8%", "1,234", "2.1x" are numbers; "", "-" and words are not.
const isNumber = (v: string) => {
  const s = v.replace(/[,%\s]/g, '').replace(/x$/i, '')
  return s !== '' && s !== '-' && Number.isFinite(Number(s))
}

const mediaDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../media')

// Reads a CSV from local media/ (no object storage) or from its public URL.
async function readCsv(filename: string, url: string | null | undefined) {
  try {
    return await fs.readFile(path.join(mediaDir, path.basename(filename)), 'utf8')
  } catch {
    if (!url || !/^https?:\/\//.test(url)) throw new Error('not readable')
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000) })
    if (!res.ok) throw new Error(`answered ${res.status}`)
    return res.text()
  }
}

// Chart blocks must point at an uploaded CSV whose first row has the named columns. Errors stop the
// save; a CSV that cannot be read only gives a warning.
export async function checkBlocks(req: PayloadRequest, blocks: Iterable<ParsedBlock>) {
  const errors: string[] = []
  const warnings: string[] = []
  const charts = [...blocks].filter((b) => b.blockType === 'barChart' || b.blockType === 'chart')
  const ids = [...new Set(charts.map((b) => b.fields.csv as number))]
  if (!ids.length) return { errors, warnings }
  const { docs } = await req.payload.find({ collection: 'media', where: { id: { in: ids } }, limit: ids.length, depth: 0, pagination: false, req })
  const files = new Map<number, { headers: string[]; rows: string[][] } | string>()
  for (const id of ids) {
    const doc = docs.find((d) => d.id === id) as { filename?: string | null; mimeType?: string | null; url?: string | null } | undefined
    if (!doc) files.set(id, `No file with id ${id}. Upload the data first with upload_csv.`)
    else if (!/csv|ms-excel/.test(doc.mimeType ?? '')) files.set(id, `Media ${id} is ${doc.mimeType ?? 'not a file'}, not a CSV.`)
    else {
      try {
        files.set(id, parseCsv(await readCsv(doc.filename ?? '', doc.url)))
      } catch (e) {
        warnings.push(`Could not read CSV ${id} (${(e as Error).message}) to check its columns.`)
      }
    }
  }
  for (const b of charts) {
    const file = files.get(b.fields.csv as number)
    if (typeof file === 'string') errors.push(file)
    else if (file) {
      for (const key of ['x', 'y'] as const) {
        const name = String(b.fields[key])
        if (!file.headers.some((h) => norm(h) === norm(name))) errors.push(`"${b.fields.title}": "${name}" is not a column of CSV ${b.fields.csv}. Its columns are: ${file.headers.join(', ')}.`)
      }
    }
  }
  return { errors: [...new Set(errors)], warnings }
}

// --- upload_csv -----------------------------------------------------------------------------------

const MAX_CSV = 1024 * 1024

export const csvToolParameters = {
  csv: z.string().min(1).describe('The data as CSV text. First row: column names; then one row per bar or point. Numbers may carry % or thousands commas.'),
  name: z.string().min(1).max(60).describe('Short file name, e.g. "eu-exports-to-india-2025"'),
  description: z.string().min(3).max(300).describe('What the data is, e.g. "EU goods exports to India by product, 2025, € billion"'),
  source: z.string().min(1).max(200).describe('Who published the figures, e.g. "European Commission"'),
  sourceUrl: z.string().url().optional().describe('Where the figures come from'),
}

// Checks the CSV and returns the media-create input, or throws with what to fix.
export function csvUpload(a: { csv: string; name: string; description: string; source: string; sourceUrl?: string }) {
  const data = Buffer.from(a.csv.replace(/^﻿/, ''), 'utf8')
  if (data.length > MAX_CSV) throw new Error('The CSV is larger than 1 MB.')
  const { headers, rows } = parseCsv(a.csv)
  if (headers.length < 2) throw new Error('The CSV needs a header row with at least two columns: labels and values.')
  if (new Set(headers.map(norm)).size !== headers.length) throw new Error(`Column names must differ: ${headers.join(', ')}.`)
  if (!rows.length) throw new Error('The CSV has a header row but no data rows.')
  const ragged = rows.findIndex((r) => r.length !== headers.length)
  if (ragged >= 0) throw new Error(`Row ${ragged + 2} has ${rows[ragged].length} values, but there are ${headers.length} columns. Quote values that contain commas.`)
  const numeric = headers.filter((_, i) => rows.every((r) => isNumber(r[i])))
  if (!numeric.length) throw new Error('No column holds only numbers, so there is nothing to chart.')
  const base = a.name.replace(/\.csv$/i, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'data'
  return {
    data: { alt: a.description, credit: a.source, sourceUrl: a.sourceUrl },
    file: { data, mimetype: 'text/csv', name: `${base}.csv`, size: data.length },
    summary: { columns: headers, numericColumns: numeric, rows: rows.length },
  }
}
