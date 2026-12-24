'use client'

import { useField } from '@payloadcms/ui'

/** Quiz answers as a question and answer table, read only (stored as JSON). */
type Answer = { prompt?: string; optionLabel?: string; optionValue?: string }

const cell = {
  padding: '10px 16px 10px 0',
  borderBottom: '1px solid var(--theme-elevation-100)',
  textAlign: 'left',
  verticalAlign: 'top',
  overflowWrap: 'anywhere',
} as const

export default function LeadAnswersField({ path }: { path: string }) {
  const { value } = useField<Answer[] | null>({ path })
  const answers = Array.isArray(value) ? value.filter((a) => a && typeof a === 'object') : []

  return (
    <div className="field-type">
      <div className="field-label">Answers</div>
      {answers.length === 0 ? (
        <p style={{ margin: 0, opacity: 0.6 }}>No quiz answers with this one.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ color: 'var(--theme-elevation-600)' }}>
              <th style={{ ...cell, width: '55%', fontWeight: 400 }}>Question</th>
              <th style={{ ...cell, fontWeight: 400 }}>Answer</th>
            </tr>
          </thead>
          <tbody>
            {answers.map((a, i) => (
              <tr key={i}>
                <td style={cell}>{a.prompt || 'Untitled question'}</td>
                <td style={{ ...cell, fontWeight: 600 }}>{a.optionLabel || a.optionValue || 'No answer'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
