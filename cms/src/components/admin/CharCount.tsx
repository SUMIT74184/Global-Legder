'use client'
// Under the search title and description: a live character count, coloured once it is past what
// Google shows (about 60 characters for a title, 160 for a description).
import { useField } from '@payloadcms/ui'

const LIMITS: Record<string, number> = { seoTitle: 60, seoDescription: 160 }

export function CharCount({ path }: { path: string }) {
  const { value } = useField<string>({ path })
  const limit = LIMITS[path.split('.').pop() ?? ''] ?? 160
  const n = (value ?? '').length
  const over = n > limit
  return (
    <div style={{ marginTop: 4, fontSize: 12, color: over ? 'var(--theme-error-500)' : 'var(--theme-elevation-500)' }}>
      {n} / {limit} characters{over ? ': Google will cut this off' : ''}
    </div>
  )
}
