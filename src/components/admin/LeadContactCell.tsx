'use client'

import Link from 'next/link'

/**
 * Admin list cell for a lead's contact: who it is, at a glance. It is the first
 * column, so it also carries the row's link to the lead (Payload leaves that to
 * custom cells).
 */
type Contact = { name?: string; company?: string; email?: string }

export default function LeadContactCell({
  cellData,
  rowData,
}: {
  cellData?: unknown
  rowData?: { id?: string | number }
}) {
  const c = (cellData && typeof cellData === 'object' ? cellData : {}) as Contact
  const id = rowData?.id
  const second = [c.company, c.email].filter(Boolean).join(' · ')

  const body = (
    <span style={{ display: 'inline-block', lineHeight: 1.45 }}>
      <span style={{ fontWeight: 600 }}>{c.name || 'No name'}</span>
      {second && (
        <span style={{ display: 'block', color: 'var(--theme-elevation-600)' }}>{second}</span>
      )}
    </span>
  )
  if (id == null) return body
  return (
    <Link href={`/admin/collections/lead-submissions/${id}`} style={{ textDecoration: 'none' }}>
      {body}
    </Link>
  )
}
