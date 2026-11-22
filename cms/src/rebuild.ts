import type { PayloadRequest } from 'payload'

// Rebuilds the static site (set DEPLOY_HOOK_URL to the site project's Vercel deploy hook). Awaited,
// because Vercel may stop a function as soon as it answers; failures are logged, never block the save.
export async function rebuildSite(req: PayloadRequest) {
  const url = process.env.DEPLOY_HOOK_URL
  if (!url) return
  try {
    const res = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(5000) })
    if (!res.ok) req.payload.logger.error(`Deploy hook answered ${res.status}`)
  } catch (err) {
    req.payload.logger.error(`Deploy hook failed: ${err}`)
  }
}
