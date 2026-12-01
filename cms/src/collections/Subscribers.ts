import { randomBytes } from 'crypto'
import type { CollectionBeforeChangeHook, CollectionConfig, Endpoint, PayloadRequest } from 'payload'
import { addDataAndFileToRequest } from 'payload'

import { isAdmin } from '../access'
import { emailHTML, sendEmail, siteURL } from '../notify'

// Newsletter sign-ups from the site's "Subscribe" boxes (footer and the end of each piece).
// Double opt-in: a sign-up is "pending" until the person clicks the link in the confirmation email.
// Only "active" subscribers should ever be sent a newsletter.
//
// The site never talks to this collection directly, only through three endpoints:
//   POST /cms-api/subscribers/subscribe    { email, lang, source }
//   POST /cms-api/subscribers/confirm      { token }
//   POST /cms-api/subscribers/unsubscribe  { token }
// Each subscriber has one secret token, used in the confirmation link now and in every
// newsletter's unsubscribe link later.

const CONFIRM_DAYS = 7 // a confirmation link works this long
const RESEND_MINUTES = 10 // at most one confirmation email per address in this window

const newToken = () => randomBytes(24).toString('hex')
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const minutesSince = (iso?: string | null) => (iso ? (Date.now() - new Date(iso).getTime()) / 60000 : Infinity)

async function body(req: PayloadRequest) {
  await addDataAndFileToRequest(req)
  return (req.data ?? {}) as Record<string, unknown>
}

async function byToken(req: PayloadRequest, token: unknown) {
  const t = String(token ?? '')
  if (!/^[a-f0-9]{48}$/.test(t)) return null
  const { docs } = await req.payload.find({
    collection: 'subscribers',
    where: { token: { equals: t } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return docs[0] ?? null
}

async function sendConfirmation(req: PayloadRequest, email: string, token: string) {
  const link = `${siteURL()}/newsletter/confirm/?token=${token}`
  // Without Resend (dev), Payload logs only the address and subject, so print the link to test with.
  if (!process.env.RESEND_API_KEY) req.payload.logger.info(`Newsletter confirmation link for ${email}: ${link}`)
  await sendEmail(
    req.payload,
    email,
    'Confirm your subscription to The Global Ledger',
    emailHTML(
      [
        'Thanks for subscribing to The Global Ledger.',
        'Click the link below to confirm your email address. You will only get emails once you do.',
        `The link works for ${CONFIRM_DAYS} days. If you didn’t sign up, ignore this email and nothing will happen.`,
      ],
      { href: link, label: 'Confirm my subscription' },
    ),
  )
}

// Always answers the same way for a valid email, so the form can't be used to find out who is
// subscribed.
const subscribe: Endpoint = {
  path: '/subscribe',
  method: 'post',
  handler: async (req) => {
    const d = await body(req)
    const email = String(d.email ?? '').trim().toLowerCase()
    if (!EMAIL.test(email) || email.length > 254) return Response.json({ error: 'invalid' }, { status: 400 })
    const lang = d.lang === 'hi' ? 'hi' : 'en'
    const SOURCES = ['footer', 'article', 'page'] as const
    const source = SOURCES.find((s) => s === d.source) ?? 'page'

    const { docs } = await req.payload.find({
      collection: 'subscribers',
      where: { email: { equals: email } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const existing = docs[0]

    if (!existing) {
      const token = newToken()
      await req.payload.create({ collection: 'subscribers', data: { email, lang, source, status: 'pending', token }, overrideAccess: true, req })
      await sendConfirmation(req, email, token)
    } else if (
      existing.status === 'unsubscribed' ||
      (existing.status === 'pending' && minutesSince(existing.confirmationSentAt) > RESEND_MINUTES)
    ) {
      // Unsubscribed and back again, or pending and the first email maybe got lost: a fresh link.
      // (The wait stops the form from being used to flood someone's inbox.)
      const token = newToken()
      await req.payload.update({
        collection: 'subscribers',
        id: existing.id,
        data: { status: 'pending', token, lang, confirmationSentAt: new Date().toISOString() },
        overrideAccess: true,
        req,
      })
      await sendConfirmation(req, email, token)
    }
    return Response.json({ ok: true })
  },
}

const confirm: Endpoint = {
  path: '/confirm',
  method: 'post',
  handler: async (req) => {
    const sub = await byToken(req, (await body(req)).token)
    if (!sub || sub.status === 'unsubscribed') return Response.json({ state: 'invalid' }, { status: 404 })
    if (sub.status === 'active') return Response.json({ state: 'confirmed' })
    if (minutesSince(sub.confirmationSentAt) > CONFIRM_DAYS * 24 * 60) return Response.json({ state: 'expired' }, { status: 410 })
    await req.payload.update({
      collection: 'subscribers',
      id: sub.id,
      data: { status: 'active', confirmedAt: new Date().toISOString() },
      overrideAccess: true,
      req,
    })
    return Response.json({ state: 'confirmed' })
  },
}

const unsubscribe: Endpoint = {
  path: '/unsubscribe',
  method: 'post',
  handler: async (req) => {
    const sub = await byToken(req, (await body(req)).token)
    if (!sub) return Response.json({ state: 'invalid' }, { status: 404 })
    if (sub.status !== 'unsubscribed') {
      await req.payload.update({
        collection: 'subscribers',
        id: sub.id,
        data: { status: 'unsubscribed', unsubscribedAt: new Date().toISOString() },
        overrideAccess: true,
        req,
      })
    }
    return Response.json({ state: 'unsubscribed' })
  },
}

// Subscribers an admin adds by hand get a token too, and a new sign-up records when its email went out.
const fillDefaults: CollectionBeforeChangeHook = ({ data, operation }) => {
  if (operation === 'create') {
    data.token ||= newToken()
    data.confirmationSentAt ||= new Date().toISOString()
    if (data.email) data.email = String(data.email).trim().toLowerCase()
  }
  return data
}

export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  labels: { singular: 'Subscriber', plural: 'Subscribers' },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'status', 'source', 'confirmedAt', 'createdAt'],
    description:
      'Newsletter sign-ups from the site. “Pending” means they haven’t clicked the confirmation link yet: only send newsletters to “Active” subscribers.',
    hidden: ({ user }) => (user as { role?: string } | null)?.role !== 'admin',
    listSearchableFields: ['email'],
  },
  // Personal data: admins only. The public reaches it only through the endpoints above.
  access: {
    read: isAdmin,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  endpoints: [subscribe, confirm, unsubscribe],
  hooks: { beforeChange: [fillDefaults] },
  fields: [
    { name: 'email', type: 'email', required: true, unique: true, index: true },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      index: true,
      options: [
        { label: 'Pending (not confirmed yet)', value: 'pending' },
        { label: 'Active', value: 'active' },
        { label: 'Unsubscribed', value: 'unsubscribed' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'lang',
      label: 'Language',
      type: 'select',
      defaultValue: 'en',
      options: [
        { label: 'English', value: 'en' },
        { label: 'Hindi', value: 'hi' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'source',
      label: 'Signed up from',
      type: 'select',
      options: [
        { label: 'Footer', value: 'footer' },
        { label: 'End of a piece', value: 'article' },
        { label: 'Newsletter page', value: 'page' },
      ],
      admin: { position: 'sidebar', readOnly: true },
    },
    { name: 'confirmedAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'unsubscribedAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'confirmationSentAt', type: 'date', admin: { hidden: true } },
    // Secret: in confirmation and unsubscribe links. Never shown or returned by the API.
    { name: 'token', type: 'text', index: true, access: { read: () => false, update: () => false }, admin: { hidden: true } },
  ],
}
