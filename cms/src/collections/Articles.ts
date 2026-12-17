import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeChangeHook,
  CollectionConfig,
} from 'payload'
import { BlocksFeature, EXPERIMENTAL_TableFeature, lexicalEditor } from '@payloadcms/richtext-lexical'

import { adminOrOwnDraft, canUseAdmin, isStaff, isStaffField, readPieces, staffOrOwnPiece } from '../access'
import {
  BarChartBlock,
  ChartBlock,
  FootnoteBlock,
  GalleryBlock,
  MapBlock,
  NoteBlock,
  TimelineBlock,
  YouTubeBlock,
} from '../blocks'
import { emailHTML, sendEmail, siteURL, userEmail } from '../notify'
import { rebuildSite } from '../rebuild'
import { INTERNAL, REVIEW_STATES, checkSubmission, runAfterResponse, type ReviewState } from '../review'
import { TOPIC_OPTIONS, TYPE_OPTIONS, slugFromTitle, slugify } from '../taxonomy'

// Research articles, case studies and financial reports. Field names match what the Astro site
// expects in src/lib/articles.ts. Title, description, body and update notes have an English and a
// Hindi version (switch with the locale picker at the top of the editor); the rest is shared.

// The draft page on the site that the admin shows in its preview pane (src/pages/preview/).
const previewUrl = (id: unknown, locale: unknown) => {
  const code = typeof locale === 'string' ? locale : (locale as { code?: string } | undefined)?.code
  const site = process.env.PAYLOAD_PUBLIC_URL || 'http://localhost:4321'
  return `${site}${code === 'hi' ? '/hi' : ''}/preview/articles/${id}/`
}

// Rebuild the static site when a published piece changes or is unpublished or deleted. Draft
// autosaves don't trigger it.
const triggerRebuild: CollectionAfterChangeHook = async ({ doc, previousDoc, req, context }) => {
  if (context.skipRebuild) return doc
  if (doc._status === 'published' || previousDoc?._status === 'published') await rebuildSite(req)
  return doc
}
const rebuildAfterDelete: CollectionAfterDeleteHook = async ({ doc, req }) => {
  if (doc._status === 'published') await rebuildSite(req)
  return doc
}

// Pieces by outside authors are reviewed before they go live (the flow is drawn in src/review.ts).
type U = { id: number; role?: string; name?: string } | null | undefined
const OPEN: ReviewState[] = ['draft', 'checking', 'changes', 'review', 'rejected']

// When a live piece is published under a new slug, its old address goes into previousSlugs, and
// the site sends readers and search engines from there to the new one (astro.config.mjs).
const keepOldSlug: CollectionBeforeChangeHook = async ({ data, operation, req, originalDoc }) => {
  if (operation !== 'update' || data._status !== 'published' || !originalDoc?.id || !data.slug) return data
  try {
    // With drafts on, the main document is the published version; originalDoc may be a newer draft.
    const live = await req.payload.findByID({ collection: 'articles', id: originalDoc.id, draft: false, depth: 0, overrideAccess: true, req })
    if (live?._status !== 'published' || !live.slug || live.slug === data.slug) return data
    const old: string[] = data.previousSlugs ?? live.previousSlugs ?? []
    data.previousSlugs = [...new Set([...old, live.slug])].filter((s) => s !== data.slug)
  } catch (err) {
    req.payload.logger.error({ err }, 'Could not record the previous slug')
  }
  return data
}

const reviewBeforeChange: CollectionBeforeChangeHook = ({ data, operation, req, originalDoc, context }) => {
  const user = req.user as U
  if (!user || context.reviewInternal) return data
  if (user.role === 'author') {
    // The piece is theirs; the byline is their name (staff can edit both, authors can't).
    if (operation === 'create') {
      data.author = user.id
      data.byline = user.name
    }
    // An author's Publish sends the piece for review instead: it is saved as a draft, and the
    // published version (if any) stays live until an editor approves the new one.
    if (data._status === 'published') {
      data._status = 'draft'
      context.submitted = true
    }
  } else if (isStaff({ req }) && data._status === 'published') {
    // An editor publishing an author's piece approves it.
    const review = data.review ?? originalDoc?.review
    if (review?.state && OPEN.includes(review.state)) data.review = { ...review, state: 'approved', decidedAt: new Date().toISOString() }
  }
  return data
}

const reviewAfterChange: CollectionAfterChangeHook = async ({ doc, previousDoc, req, context }) => {
  if (context.reviewInternal) return doc
  const user = req.user as U
  const setReview = (review: Record<string, unknown>) =>
    req.payload.update({
      collection: 'articles',
      id: doc.id,
      draft: true,
      overrideAccess: true,
      req,
      context: { ...INTERNAL, skipRebuild: true },
      data: { review: { ...doc.review, ...review } },
    })

  if (user?.role === 'author') {
    if (context.submitted) {
      await setReview({ state: 'checking', submittedAt: new Date().toISOString(), aiVerdict: null, aiSummary: null, aiIssues: null, note: null })
      await runAfterResponse(() => checkSubmission(req.payload, doc.id))
    } else if (doc.review?.state && ['changes', 'review', 'approved', 'rejected'].includes(doc.review.state)) {
      // Edited after submitting: these changes haven't been checked yet.
      await setReview({ state: 'draft' })
    } else if (!doc.review?.state) {
      await setReview({ state: 'draft' })
    }
    return doc
  }

  // An editor's decision: tell the author.
  const state = doc.review?.state as ReviewState | undefined
  if (isStaff({ req }) && doc.author && state !== previousDoc?.review?.state && (state === 'changes' || state === 'rejected' || state === 'approved')) {
    const author = await userEmail(req.payload, doc.author)
    if (author) {
      const title = doc.title || '(untitled)'
      const lines =
        state === 'approved'
          ? [`Hi ${author.name},`, `“${title}” has been approved and is now live on The Global Ledger. Thank you for writing it.`]
          : state === 'changes'
            ? [`Hi ${author.name},`, `An editor asked for changes to “${title}”:`, doc.review?.note || '(no note)', 'Edit the piece and press Publish again to resubmit.']
            : [`Hi ${author.name},`, `An editor decided not to publish “${title}”.`, doc.review?.note || '']
      const subject = state === 'approved' ? `Published: ${title}` : state === 'changes' ? `Changes needed: ${title}` : `Not published: ${title}`
      await sendEmail(req.payload, author.email, subject, emailHTML(lines, { href: `${siteURL()}/admin/collections/articles/${doc.id}`, label: 'Open the piece' }))
    }
  }
  return doc
}

export const Articles: CollectionConfig = {
  slug: 'articles',
  labels: { singular: 'Piece', plural: 'Pieces' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'type', 'topic', '_status', 'review.state', 'pubDate'],
    description: 'Authors: write your piece, then press Publish to send it for review. It goes live once an editor approves it (usually within 24 hours).',
    listSearchableFields: ['title', 'description'],
    livePreview: {
      url: ({ data, locale }) => previewUrl(data?.id, locale),
      breakpoints: [
        { label: 'Phone', name: 'phone', width: 390, height: 844 },
        { label: 'Laptop', name: 'laptop', width: 1280, height: 800 },
      ],
    },
    preview: (doc, { locale }) => previewUrl(doc?.id, locale),
  },
  versions: {
    drafts: { autosave: { interval: 2000 } },
    maxPerDoc: 50,
  },
  access: {
    read: readPieces,
    create: canUseAdmin,
    update: staffOrOwnPiece,
    delete: adminOrOwnDraft,
  },
  hooks: {
    beforeChange: [reviewBeforeChange, keepOldSlug],
    afterChange: [reviewAfterChange, triggerRebuild],
    afterDelete: [rebuildAfterDelete],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            { name: 'title', type: 'text', required: true, localized: true },
            {
              name: 'description',
              type: 'textarea',
              required: true,
              localized: true,
              admin: { description: 'One or two sentences on what the piece finds. Shown under the title and on cards. For Google, see the Search & sharing tab.' },
            },
            { name: 'hero', label: 'Hero image', type: 'upload', relationTo: 'media' },
            {
              name: 'body',
              type: 'richText',
              localized: true,
              editor: lexicalEditor({
                features: ({ defaultFeatures }) => [
                  ...defaultFeatures,
                  BlocksFeature({
                    blocks: [ChartBlock, BarChartBlock, MapBlock, TimelineBlock, GalleryBlock, NoteBlock, YouTubeBlock],
                    inlineBlocks: [FootnoteBlock],
                  }),
                  // Tables in the editor, and Markdown tables (| a | b |) from Claude become real tables.
                  EXPERIMENTAL_TableFeature(),
                ],
              }),
            },
          ],
        },
        {
          label: 'References',
          fields: [
            {
              name: 'references',
              type: 'array',
              labels: { singular: 'Reference', plural: 'References' },
              admin: { initCollapsed: true },
              fields: [
                { name: 'title', type: 'text', required: true, localized: true },
                {
                  type: 'row',
                  fields: [
                    { name: 'publisher', type: 'text' },
                    { name: 'accessed', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
                  ],
                },
                { name: 'url', label: 'URL', type: 'text', required: true },
                { name: 'archived', label: 'Archived copy URL', type: 'text' },
              ],
            },
            {
              name: 'updates',
              type: 'array',
              labels: { singular: 'Update', plural: 'Updates' },
              admin: { description: 'Dated notes for a developing story or a later revision.' },
              fields: [
                { name: 'date', type: 'date', required: true, admin: { date: { pickerAppearance: 'dayOnly' } } },
                { name: 'note', type: 'text', required: true, localized: true },
              ],
            },
          ],
        },
        {
          label: 'Search & sharing',
          description:
            'What Google and social posts show. Both are optional: left empty, the title and description are used, shortened to fit.',
          fields: [
            {
              name: 'seoTitle',
              label: 'Search title',
              type: 'text',
              localized: true,
              maxLength: 70,
              admin: {
                description: 'Up to about 60 characters, the words people would search for first. e.g. "India\'s forex reserves in 2025: fall and rebound"',
                components: { afterInput: ['/components/admin/CharCount#CharCount'] },
              },
            },
            {
              name: 'seoDescription',
              label: 'Search description',
              type: 'textarea',
              localized: true,
              maxLength: 200,
              admin: {
                description: 'About 120–160 characters: what the reader will learn. Google shows roughly the first 155.',
                components: { afterInput: ['/components/admin/CharCount#CharCount'] },
              },
            },
          ],
        },
      ],
    },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        description:
          'URL: /articles/<slug>/. Left empty, it is made from the title\'s first few key words. Changing it on a live piece keeps the old address working (it redirects).',
      },
      hooks: {
        // A Hindi-only title has no Latin letters to make a slug from; then a short code is used.
        beforeValidate: [
          ({ value, data }) => {
            if (value) return slugify(value) || value
            return data?.title ? slugFromTitle(data.title) || `piece-${Date.now().toString(36)}` : value
          },
        ],
      },
    },
    {
      name: 'previousSlugs',
      label: 'Old addresses',
      type: 'text',
      hasMany: true,
      access: { update: isStaffField },
      admin: {
        position: 'sidebar',
        description: 'Earlier slugs of this piece. They redirect to the current one. Filled in when the slug of a live piece changes.',
      },
    },
    { name: 'type', type: 'select', required: true, defaultValue: 'research', options: TYPE_OPTIONS, admin: { position: 'sidebar' } },
    { name: 'topic', type: 'select', required: true, options: TOPIC_OPTIONS, admin: { position: 'sidebar' } },
    { name: 'tags', type: 'text', hasMany: true, admin: { position: 'sidebar' } },
    {
      name: 'pubDate',
      label: 'Published',
      type: 'date',
      required: true,
      defaultValue: () => new Date().toISOString(),
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayOnly' } },
    },
    {
      name: 'updated',
      label: 'Last updated',
      type: 'date',
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayOnly' } },
    },
    {
      name: 'featured',
      type: 'checkbox',
      access: { create: isStaffField, update: isStaffField },
      admin: { position: 'sidebar', description: 'Show under "Selected work" on the profile.' },
    },
    {
      name: 'author',
      label: 'Author account',
      type: 'relationship',
      relationTo: 'users',
      access: { update: isStaffField },
      admin: { position: 'sidebar', description: 'Set for pieces by outside authors. Empty: the piece is by the site owner.' },
    },
    {
      name: 'byline',
      type: 'text',
      maxLength: 80,
      access: { update: isStaffField },
      admin: { position: 'sidebar', description: 'Name shown on the piece. Empty: the profile name.' },
    },
    {
      name: 'review',
      type: 'group',
      // Only pieces by outside authors go through review. Authors can read it but not change it.
      admin: { position: 'sidebar', condition: (data) => Boolean(data?.review?.state) },
      access: { create: isStaffField, update: isStaffField },
      fields: [
        {
          name: 'state',
          type: 'select',
          options: REVIEW_STATES,
          admin: { description: 'Editors: press Publish to approve. To send it back or reject it, set this and write a note.' },
        },
        { name: 'note', label: 'Message to the author', type: 'textarea' },
        { name: 'submittedAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
        { name: 'decidedAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
        {
          name: 'aiVerdict',
          label: 'AI check',
          type: 'select',
          options: [
            { label: 'Passed', value: 'pass' },
            { label: 'Needs changes', value: 'changes' },
            { label: 'Flagged: look carefully', value: 'escalate' },
            { label: 'Not checked', value: 'unavailable' },
          ],
          admin: { readOnly: true },
        },
        { name: 'aiSummary', label: 'AI summary', type: 'textarea', admin: { readOnly: true } },
        { name: 'aiIssues', label: 'AI findings', type: 'textarea', admin: { readOnly: true } },
        { name: 'aiCheckedAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
      ],
    },
  ],
}
