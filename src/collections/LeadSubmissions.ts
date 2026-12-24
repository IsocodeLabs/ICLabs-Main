import type { CollectionConfig } from 'payload'
import { adminOnly, noOne } from '@/access'
import { leadNotificationHtml, notifyFounders } from '@/lib/notify'

/**
 * Ops — quiz + contact submissions. Admin-only via API; the site creates
 * these server-side (Local API in server actions, validated), never publicly.
 */
export const LeadSubmissions: CollectionConfig = {
  slug: 'lead-submissions',
  admin: {
    useAsTitle: 'id',
    group: 'Ops',
    defaultColumns: ['contact', 'kind', 'status', 'createdAt'],
  },
  access: {
    read: adminOnly,
    create: noOne, // site endpoints use overrideAccess server-side
    update: adminOnly,
    delete: adminOnly,
  },
  hooks: {
    afterChange: [
      ({ doc, operation }) => {
        if (operation !== 'create') return
        const contact = (doc.contact ?? {}) as { name?: string; email?: string; company?: string; note?: string }
        const name = contact.name || 'unnamed'
        const subject = (
          doc.kind === 'shortQuiz'
            ? `New quiz submission: ${contact.company ? `${contact.company} (${name})` : name}`
            : `New enquiry — ${name}`
        ).replace(/\s+/g, ' ') // Resend rejects a subject with a line break in it
        // fire-and-forget: notification failure must never block the write that already happened
        void notifyFounders(
          subject,
          leadNotificationHtml({
            kind: doc.kind,
            name: contact.name ?? '',
            email: contact.email ?? '',
            company: contact.company,
            note: contact.note,
            answers: Array.isArray(doc.answers) ? doc.answers : [],
          }),
        )
      },
    ],
  },
  fields: [
    {
      name: 'kind',
      type: 'select',
      required: true,
      options: [
        { label: 'Short quiz', value: 'shortQuiz' },
        { label: 'Long quiz', value: 'longQuiz' },
        { label: 'Contact', value: 'contact' },
      ],
    },
    {
      name: 'answers',
      type: 'json',
      admin: {
        description: '[{ questionId, prompt, optionLabel, optionValue, signalKey, signalValue }]',
        components: { Field: '/components/admin/LeadAnswersField#default' },
      },
    },
    {
      name: 'contact',
      type: 'json',
      admin: {
        description: '{ name, email, company, note } as captured.',
        components: {
          Cell: '/components/admin/LeadContactCell#default',
          Field: '/components/admin/LeadContactField#default',
        },
      },
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      options: [
        { label: 'New', value: 'new' },
        { label: 'Reviewing', value: 'reviewing' },
        { label: 'Prospect', value: 'prospect' },
        { label: 'Client', value: 'client' },
        { label: 'Declined', value: 'declined' },
      ],
    },
    { name: 'dealBreakerFlag', type: 'checkbox', defaultValue: false },
    {
      name: 'derived',
      type: 'json',
      admin: { description: '{ companySize, context, aspiration } pulled from signals.' },
    },
    { name: 'notes', type: 'textarea', admin: { description: 'Internal only.' } },
  ],
  timestamps: true,
}
