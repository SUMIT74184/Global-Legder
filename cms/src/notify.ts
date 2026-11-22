import type { Payload } from 'payload'

// Emails about author applications and piece reviews. Without RESEND_API_KEY, Payload prints them
// to the console (see payload.config.ts). A failed email is logged and never blocks a save.

export const siteURL = () => (process.env.PAYLOAD_PUBLIC_URL || 'http://localhost:4321').replace(/\/$/, '')

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

// Plain paragraphs; every line of text is escaped. Links are given separately so they stay links.
export function emailHTML(paragraphs: string[], link?: { href: string; label: string }) {
  const body = paragraphs.map((p) => `<p>${escape(p).replace(/\n/g, '<br>')}</p>`).join('\n')
  return link ? `${body}\n<p><a href="${escape(link.href)}">${escape(link.label)}</a></p>` : body
}

export async function sendEmail(payload: Payload, to: string | string[], subject: string, html: string) {
  const list = (Array.isArray(to) ? to : [to]).filter(Boolean)
  if (!list.length) return
  try {
    await payload.sendEmail({ to: list, subject, html })
  } catch (err) {
    payload.logger.error(`Email "${subject}" failed: ${err}`)
  }
}

// Admins and editors: they review pieces. Admins alone approve authors (role changes are admin-only).
export async function staffEmails(payload: Payload, roles: string[] = ['admin', 'editor']) {
  const { docs } = await payload.find({
    collection: 'users',
    where: { role: { in: roles } },
    limit: 100,
    depth: 0,
    overrideAccess: true,
    select: { email: true },
  })
  return docs.map((u) => u.email).filter(Boolean)
}

export async function userEmail(payload: Payload, id: unknown) {
  const userId = typeof id === 'object' && id ? (id as { id: number }).id : (id as number | undefined)
  if (!userId) return null
  try {
    const user = await payload.findByID({ collection: 'users', id: userId, depth: 0, overrideAccess: true })
    return user ? { email: user.email, name: user.name, trusted: Boolean(user.trusted) } : null
  } catch {
    return null
  }
}
