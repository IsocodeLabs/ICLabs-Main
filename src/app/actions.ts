'use server'

import { randomUUID } from 'node:crypto'
import { getPayload } from 'payload'
import config from '@payload-config'
import { leadNotificationHtml, notifyFounders } from '@/lib/notify'
import { contactChannels } from '@/lib/seed-data'
import { sendQuizLead } from '@/lib/isocode-os'
import { intakeLead, type LeadResult, type SubmitLeadInput } from '@/lib/lead-intake'

export type { LeadContact, QuizAnswer } from '@/lib/lead-intake'

/**
 * Lead intake — the only write path from the public site. Server-side only,
 * validated in src/lib/lead-intake.ts; the collection itself refuses public
 * creates. Quiz submissions also go to Isocode OS (src/lib/isocode-os.ts).
 */
export async function submitLead(input: SubmitLeadInput): Promise<LeadResult> {
  return intakeLead(input, {
    newId: randomUUID,
    save: async (data) => {
      const payload = await getPayload({ config })
      await payload.create({ collection: 'lead-submissions', overrideAccess: true, data })
    },
    emailFounders: (lead) =>
      notifyFounders(
        `${lead.kind === 'shortQuiz' ? 'Quiz submission' : 'Enquiry'} — ${lead.name} (not saved to admin)`,
        leadNotificationHtml({ ...lead, unsaved: true }),
      ),
    sendToIsocodeOs: (lead) => sendQuizLead(lead),
    contactEmail: contactChannels.email,
  })
}

// Job applications no longer go through a server action: see
// src/app/api/careers/{upload-url,apply} (direct-to-bucket CV uploads).
