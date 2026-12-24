'use client'

import { useField } from '@payloadcms/ui'
import type { ReactNode } from 'react'

/** A lead's contact details as labelled lines, read only (stored as JSON). */
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

export default function LeadContactField({ path }: { path: string }) {
  const { value } = useField<Record<string, unknown> | null>({ path })
  const c = value && typeof value === 'object' ? value : {}
  const email = text(c.email)

  const lines: Array<[string, ReactNode]> = [
    ['Name', text(c.name)],
    ['Business', text(c.company)],
    ['Email', email && <a href={`mailto:${email}`}>{email}</a>],
    ['Note', text(c.note)],
  ]

  return (
    <div className="field-type">
      <div className="field-label">Contact</div>
      <dl style={{ display: 'grid', gridTemplateColumns: '110px minmax(0, 1fr)', gap: '8px 16px', margin: 0 }}>
        {lines.map(([label, v]) => (
          <div key={label} style={{ display: 'contents' }}>
            <dt style={{ color: 'var(--theme-elevation-600)' }}>{label}</dt>
            <dd style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              {v || <span style={{ opacity: 0.5 }}>Not given</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
