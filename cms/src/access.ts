import type { Access, FieldAccess, PayloadRequest, Where } from 'payload'

// Roles: admin (everything), editor (write and publish pieces), author (outside writer: writes
// their own pieces, which go live only after review), reader (own account only).
export type Role = 'admin' | 'editor' | 'author' | 'reader'

const roleOf = (req: PayloadRequest): Role | undefined => (req.user as { role?: Role } | null)?.role

export const isAdmin = ({ req }: { req: PayloadRequest }) => roleOf(req) === 'admin'

export const isStaff = ({ req }: { req: PayloadRequest }) => {
  const role = roleOf(req)
  return role === 'admin' || role === 'editor'
}

export const isAuthor = ({ req }: { req: PayloadRequest }) => roleOf(req) === 'author'

// Who may open the admin panel: staff, and authors (who see only their own pieces there).
export const canUseAdmin = ({ req }: { req: PayloadRequest }) => isStaff({ req }) || isAuthor({ req })

export const isAdminField: FieldAccess = ({ req }) => roleOf(req) === 'admin'
export const isStaffField: FieldAccess = ({ req }) => isStaff({ req })

export const adminOrSelf: Access = ({ req }) => {
  if (roleOf(req) === 'admin') return true
  if (req.user) return { id: { equals: req.user.id } }
  return false
}

// Everyone reads published pieces; staff also see drafts.
export const publishedOrStaff: Access = ({ req }) =>
  isStaff({ req }) ? true : { _status: { equals: 'published' } }

// Pieces: as above, plus authors see their own drafts.
export const readPieces: Access = ({ req }): boolean | Where => {
  if (isStaff({ req })) return true
  if (isAuthor({ req })) return { or: [{ _status: { equals: 'published' } }, { author: { equals: req.user!.id } }] as Where[] }
  return { _status: { equals: 'published' } }
}

// Authors may change only their own pieces.
export const staffOrOwnPiece: Access = ({ req }) => {
  if (isStaff({ req })) return true
  if (isAuthor({ req })) return { author: { equals: req.user!.id } }
  return false
}

// Authors may delete their own pieces while they have never been published.
export const adminOrOwnDraft: Access = ({ req }) => {
  if (isAdmin({ req })) return true
  if (isAuthor({ req })) return { and: [{ author: { equals: req.user!.id } }, { _status: { equals: 'draft' } }] as Where[] }
  return false
}
