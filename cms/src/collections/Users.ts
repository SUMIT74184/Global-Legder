import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, CollectionConfig, Endpoint } from 'payload'

import type { User } from '../payload-types'
import { addDataAndFileToRequest } from 'payload'

import { adminOrSelf, canUseAdmin, isAdminField } from '../access'
import { emailHTML, sendEmail, siteURL, staffEmails } from '../notify'
import { TOPIC_OPTIONS } from '../taxonomy'

// Admins, editors, authors and readers share one collection. Anyone can sign up (as a reader);
// only admins can change roles; admins, editors and authors can open the admin panel (authors see
// only their own pieces there).
//
// Becoming an author: a signed-in reader applies on the site (/write/ → POST
// /cms-api/users/author-application). An admin reads the application in the admin panel and sets
// its status to Approved, which makes the account an author; Rejected leaves it a reader.

const clip = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max)

const applyEndpoint: Endpoint = {
  path: '/author-application',
  method: 'post',
  handler: async (req) => {
    const user = req.user as { id: number; role?: string; authorApplication?: { status?: string } } | null
    if (!user) return Response.json({ error: 'Sign in first.' }, { status: 401 })
    if (user.role !== 'reader') return Response.json({ error: 'Only readers can apply.' }, { status: 400 })
    if (user.authorApplication?.status === 'pending') return Response.json({ error: 'Your application is already being reviewed.' }, { status: 400 })

    await addDataAndFileToRequest(req)
    const d = (req.data ?? {}) as Record<string, unknown>
    const topics = (Array.isArray(d.topics) ? d.topics : [d.topics]).map(String).filter((t) => TOPIC_OPTIONS.some((o) => o.value === t)) as NonNullable<NonNullable<User['authorApplication']>['topics']>
    const application = {
      status: 'pending' as const,
      bio: clip(d.bio, 1000),
      samples: clip(d.samples, 1000),
      pitch: clip(d.pitch, 2000),
      topics,
      appliedAt: new Date().toISOString(),
      reviewNote: null,
    }
    if (application.bio.length < 40 || application.pitch.length < 40 || !topics.length || d.agree !== true) {
      return Response.json({ error: 'Fill in every field.' }, { status: 400 })
    }
    // Field access keeps readers from setting the status themselves; this endpoint is the only way in.
    await req.payload.update({ collection: 'users', id: user.id, data: { authorApplication: application }, overrideAccess: true, req })
    return Response.json({ ok: true })
  },
}

// Approving an application makes the account an author.
const approveAuthor: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  const status = data.authorApplication?.status
  if (isAdminField({ req }) && status !== originalDoc?.authorApplication?.status) {
    if (status === 'approved' && (data.role ?? originalDoc?.role) === 'reader') data.role = 'author'
    if (status === 'approved' || status === 'rejected') data.authorApplication.decidedAt = new Date().toISOString()
  }
  return data
}

const applicationEmails: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
  const status = doc.authorApplication?.status
  if (!status || status === previousDoc?.authorApplication?.status) return doc
  const admin = { href: `${siteURL()}/admin/collections/users/${doc.id}`, label: 'Read the application' }
  if (status === 'pending') {
    await sendEmail(req.payload, await staffEmails(req.payload, ['admin']), `Author application: ${doc.name}`,
      emailHTML([`${doc.name} (${doc.email}) applied to write for The Global Ledger.`, doc.authorApplication.pitch ?? ''], admin))
  } else if (status === 'approved') {
    await sendEmail(req.payload, doc.email, 'You can now write for The Global Ledger',
      emailHTML([`Hi ${doc.name},`, 'Your application was approved. Open the writing desk to start your first piece. When it is ready, press Publish: it is checked and then reviewed by an editor, usually within 24 hours.', doc.authorApplication.reviewNote ?? ''],
        { href: `${siteURL()}/admin/collections/articles/create`, label: 'Open the writing desk' }))
  } else if (status === 'rejected') {
    await sendEmail(req.payload, doc.email, 'Your author application',
      emailHTML([`Hi ${doc.name},`, 'Thank you for applying to write for The Global Ledger. We are not able to take you on as an author right now.', doc.authorApplication.reviewNote ?? '']))
  }
  return doc
}
export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['name', 'email', 'role', 'createdAt'],
  },
  auth: {
    tokenExpiration: 60 * 60 * 24 * 30, // 30 days
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    cookies: { sameSite: 'Lax' },
    // Reset links open the site's /reset/ page, which works for readers too (they can't open the
    // admin, where Payload's own reset page lives). Links last an hour.
    forgotPassword: {
      expiration: 60 * 60 * 1000,
      generateEmailSubject: () => 'Reset your Global Ledger password',
      generateEmailHTML: (args) => {
        const site = (process.env.PAYLOAD_PUBLIC_URL || 'http://localhost:4321').replace(/\/$/, '')
        const link = `${site}/reset/?token=${encodeURIComponent(args?.token ?? '')}`
        return `<p>Someone asked to reset the password for this email on The Global Ledger.</p>
<p><a href="${link}">Choose a new password</a> (the link works for one hour).</p>
<p>If it wasn't you, ignore this email. Your password stays the same.</p>`
      },
    },
    // TODO: email verification (verify: true) needs a /verify/ page on the site and a signup flow
    // that waits for it; existing accounts would also need marking as verified first.
  },
  access: {
    admin: canUseAdmin,
    create: () => true,
    read: adminOrSelf,
    update: adminOrSelf,
    delete: adminOrSelf,
  },
  hooks: {
    beforeChange: [
      // The account made on the admin's "create first user" screen becomes the admin. Payload
      // only accepts that route while no users exist, so a public signup can never claim it.
      ({ data, operation, req }) => {
        if (operation === 'create' && req.pathname?.endsWith('/first-register')) data.role = 'admin'
        return data
      },
      approveAuthor,
    ],
    afterChange: [applicationEmails],
  },
  endpoints: [applyEndpoint],
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 80 },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'reader',
      saveToJWT: true,
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Editor', value: 'editor' },
        { label: 'Author', value: 'author' },
        { label: 'Reader', value: 'reader' },
      ],
      access: { create: isAdminField, update: isAdminField },
      admin: { position: 'sidebar' },
    },
    {
      name: 'trusted',
      type: 'checkbox',
      access: { create: isAdminField, update: isAdminField },
      admin: {
        position: 'sidebar',
        condition: (data) => data?.role === 'author',
        description: 'Trusted authors’ pieces publish as soon as the AI check passes them, without waiting for an editor.',
      },
    },
    {
      name: 'authorApplication',
      type: 'group',
      access: { create: isAdminField, update: isAdminField },
      admin: { condition: (data) => Boolean(data?.authorApplication?.status) },
      fields: [
        {
          name: 'status',
          type: 'select',
          options: [
            { label: 'Waiting for a decision', value: 'pending' },
            { label: 'Approved (makes the account an author)', value: 'approved' },
            { label: 'Rejected', value: 'rejected' },
          ],
        },
        { name: 'reviewNote', label: 'Note to the applicant', type: 'textarea', admin: { description: 'Included in the approval or rejection email.' } },
        { name: 'topics', type: 'select', hasMany: true, options: TOPIC_OPTIONS, admin: { readOnly: true } },
        { name: 'bio', label: 'About them', type: 'textarea', admin: { readOnly: true } },
        { name: 'samples', label: 'Links to earlier writing', type: 'textarea', admin: { readOnly: true } },
        { name: 'pitch', label: 'What they want to write', type: 'textarea', admin: { readOnly: true } },
        { name: 'appliedAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
        { name: 'decidedAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
      ],
    },
    {
      name: 'saved',
      label: 'Saved pieces',
      type: 'relationship',
      relationTo: 'articles',
      hasMany: true,
    },
    {
      name: 'newsletterTopics',
      type: 'select',
      hasMany: true,
      options: TOPIC_OPTIONS,
    },
  ],
}
