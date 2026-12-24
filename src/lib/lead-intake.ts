import { quizLeadFrom, type QuizLead, type SendResult } from './isocode-os'

/**
 * Lead intake: the rules behind the submitLead server action (src/app/actions.ts),
 * with the database, the founders' email and Isocode OS passed in so they can be
 * tested without any of them.
 *
 * Quiz submissions (kind shortQuiz, and only those) also go to Isocode OS, where
 * they become sales leads. Contact and product-waitlist forms never do. The
 * submission id is made before the save, so the same id goes to Isocode OS
 * whether or not the save worked.
 */
export type QuizAnswer = {
  questionId?: string | number
  prompt: string
  optionLabel: string
  optionValue: string
  signalKey: string
  signalValue?: string
}

export type LeadContact = {
  name: string
  email: string
  company?: string
  note?: string
}

export type SubmitLeadInput = {
  kind: 'shortQuiz' | 'contact'
  answers?: QuizAnswer[]
  contact: LeadContact
  /** honeypot — must be empty */
  website?: string
}

export type LeadResult = { ok: true } | { ok: false; error: string }

type CleanAnswer = Omit<QuizAnswer, 'signalValue'> & { signalValue: string }

export type LeadSubmissionData = {
  kind: 'shortQuiz' | 'contact'
  answers: CleanAnswer[]
  contact: { name: string; email: string; company: string; note: string }
  status: 'new'
  dealBreakerFlag: boolean
  derived: {
    companySize?: string
    context?: string
    aspiration?: string
    /** the id this submission was sent to Isocode OS with (quiz only) */
    isocodeOsSubmissionId?: string
  }
}

export type UnsavedLead = {
  kind: 'shortQuiz' | 'contact'
  name: string
  email: string
  company: string
  note: string
  answers: CleanAnswer[]
}

export type IntakeDeps = {
  newId: () => string
  /** Saves the submission in Payload; throws when it cannot. */
  save: (data: LeadSubmissionData) => Promise<void>
  /** Emails an unsaved submission to the founders; true when accepted for delivery. */
  emailFounders: (lead: UnsavedLead) => Promise<boolean>
  /** Sends a quiz lead to Isocode OS; never throws (see src/lib/isocode-os.ts). */
  sendToIsocodeOs: (lead: QuizLead) => Promise<SendResult>
  contactEmail: string
  /** How long the database gets before we fall back to email. */
  saveTimeoutMs?: number
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const SAVE_TIMEOUT_MS = 8000

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`timed out after ${ms}ms`)), ms)
    p.then(
      (v) => {
        clearTimeout(t)
        resolve(v)
      },
      (e) => {
        clearTimeout(t)
        reject(e)
      },
    )
  })
}

function clean(s: unknown, max = 500): string {
  return typeof s === 'string' ? s.trim().slice(0, max) : ''
}

export async function intakeLead(input: SubmitLeadInput, deps: IntakeDeps): Promise<LeadResult> {
  // honeypot: pretend success, store nothing, send nothing
  if (input.website) return { ok: true }

  const name = clean(input.contact?.name, 120)
  const email = clean(input.contact?.email, 200)
  const company = clean(input.contact?.company, 160)
  const note = clean(input.contact?.note, 2000)

  if (!name) return { ok: false, error: 'We need a name to know who to write back to.' }
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: 'That email doesn’t look complete — mind checking it?' }
  }

  const kind = input.kind === 'shortQuiz' ? 'shortQuiz' : 'contact'
  const answers = (input.answers ?? []).slice(0, 40).map((a) => ({
    questionId: a.questionId,
    prompt: clean(a.prompt, 300),
    optionLabel: clean(a.optionLabel, 200),
    optionValue: clean(a.optionValue, 100),
    signalKey: clean(a.signalKey, 40),
    signalValue: clean(a.signalValue, 60),
  }))

  const signal = (key: string) => answers.find((a) => a.signalKey === key)?.optionValue

  // made before the save, so it exists even when the save fails
  const submissionId = kind === 'shortQuiz' ? deps.newId() : undefined
  const toIsocodeOs = async (): Promise<SendResult | null> => {
    if (!submissionId) return null
    try {
      return await deps.sendToIsocodeOs(quizLeadFrom({ submissionId, name, email, company, note, answers }))
    } catch {
      return null
    }
  }

  let saved = false
  try {
    await withTimeout(
      deps.save({
        kind,
        answers,
        contact: { name, email, company, note },
        status: 'new',
        dealBreakerFlag: answers.some((a) => a.signalValue === 'costFirst'),
        derived: {
          companySize: signal('companySize'),
          context: signal('context'),
          aspiration: signal('aspiration'),
          ...(submissionId ? { isocodeOsSubmissionId: submissionId } : {}),
        },
      }),
      deps.saveTimeoutMs ?? SAVE_TIMEOUT_MS,
    )
    saved = true
  } catch (err) {
    console.error('[submitLead] could not save the lead', err)
  }

  if (saved) {
    // awaited, with a short timeout inside: work after the response may stall on Cloud Run
    await toIsocodeOs()
    return { ok: true }
  }

  // The database is unreachable. Don't turn a real enquiry away: email it to the
  // founders and hand a quiz to Isocode OS, and only show an error if both fail.
  const [delivered, sent] = await Promise.all([
    deps.emailFounders({ kind, name, email, company, note, answers }),
    toIsocodeOs(),
  ])
  if (delivered || sent?.status === 'sent') return { ok: true }

  return {
    ok: false,
    error: `Something went wrong on our side — nothing you did. Please email ${deps.contactEmail} and we’ll pick it up.`,
  }
}
