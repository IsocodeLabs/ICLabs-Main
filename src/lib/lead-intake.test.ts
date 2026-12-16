import { test } from 'node:test'
import assert from 'node:assert/strict'
import { intakeLead, type IntakeDeps, type LeadSubmissionData, type SubmitLeadInput } from './lead-intake'
import type { QuizLead, SendResult } from './isocode-os'

for (const k of ['log', 'warn', 'error'] as const) console[k] = () => {}

const ID = '0b0e7c1a-2f9d-4e8b-8a51-6c3d2e1f0a99'

const QUIZ: SubmitLeadInput = {
  kind: 'shortQuiz',
  answers: [
    { prompt: 'How big?', optionLabel: 'Growing', optionValue: 'growing', signalKey: 'companySize' },
    { prompt: 'Sell?', optionLabel: 'Services', optionValue: 'services', signalKey: 'context' },
    { prompt: 'Feel?', optionLabel: 'Warm & human', optionValue: 'warm', signalKey: 'taste' },
    { prompt: 'Visitor?', optionLabel: 'Trust', optionValue: 'trust', signalKey: 'feeling' },
    {
      prompt: '3 years?',
      optionLabel: 'Premium & respected',
      optionValue: 'premium',
      signalKey: 'aspiration',
    },
  ],
  contact: {
    name: 'Rohit Kavya',
    email: 'rohit@kavyarealty.example',
    company: 'Kavya Realty',
    note: 'Soon.',
  },
}

/** Records the order things happen in. */
function harness(opts: { saveFails?: boolean; emailOk?: boolean; send?: SendResult } = {}) {
  const events: string[] = []
  const saved: LeadSubmissionData[] = []
  const sent: QuizLead[] = []
  let ids = 0
  const deps: IntakeDeps = {
    newId: () => {
      ids++
      events.push('newId')
      return ID
    },
    save: async (data) => {
      events.push('save')
      if (opts.saveFails) throw new Error('database down')
      saved.push(data)
    },
    emailFounders: async () => {
      events.push('email')
      return opts.emailOk ?? false
    },
    sendToIsocodeOs: async (lead) => {
      events.push('send')
      sent.push(lead)
      return opts.send ?? { status: 'sent', attempts: 1 }
    },
    contactEmail: 'hello@isocodelabs.com',
  }
  return { deps, events, saved, sent, ids: () => ids }
}

test('quiz: the id is made before the save, stored with it, and the lead is sent after it', async () => {
  const h = harness()
  const result = await intakeLead(QUIZ, h.deps)
  assert.deepEqual(result, { ok: true })
  assert.deepEqual(h.events, ['newId', 'save', 'send'])
  assert.equal(h.saved[0].derived.isocodeOsSubmissionId, ID)
  assert.equal(h.sent.length, 1)
  assert.deepEqual(h.sent[0], {
    submissionId: ID,
    company: 'Kavya Realty',
    contactName: 'Rohit Kavya',
    email: 'rohit@kavyarealty.example',
    answers: {
      teamSize: 'Growing',
      currentSite: 'Sells: Services',
      wants: 'Premium & respected',
      feel: 'Warm & human, Trust',
    },
    note: 'Soon.',
  })
})

test('quiz: when the save fails, the same id still goes to Isocode OS, beside the founders email', async () => {
  const h = harness({ saveFails: true, emailOk: true })
  const result = await intakeLead(QUIZ, h.deps)
  assert.deepEqual(result, { ok: true })
  assert.ok(h.events.includes('email'))
  assert.equal(h.sent.length, 1)
  assert.equal(h.sent[0].submissionId, ID)
  assert.equal(h.ids(), 1)
})

test('quiz: when the save and the email fail but Isocode OS has it, the visitor is not turned away', async () => {
  const h = harness({ saveFails: true, emailOk: false })
  assert.deepEqual(await intakeLead(QUIZ, h.deps), { ok: true })
})

test('quiz: when the save, the email and Isocode OS all fail, the visitor is told to email', async () => {
  const h = harness({
    saveFails: true,
    emailOk: false,
    send: { status: 'failed', attempts: 3, reason: 'gave_up', httpStatus: 500 },
  })
  const result = await intakeLead(QUIZ, h.deps)
  assert.equal(result.ok, false)
  assert.match((result as { error: string }).error, /hello@isocodelabs\.com/)
})

test('quiz: Isocode OS failing never changes the answer when the save worked', async () => {
  const h = harness({ send: { status: 'failed', attempts: 1, reason: 'refused', httpStatus: 400 } })
  assert.deepEqual(await intakeLead(QUIZ, h.deps), { ok: true })
  const h2 = harness()
  h2.deps.sendToIsocodeOs = async () => {
    throw new Error('should never throw, but if it does')
  }
  assert.deepEqual(await intakeLead(QUIZ, h2.deps), { ok: true })
})

test('contact and waitlist forms never go to Isocode OS and get no id', async () => {
  const h = harness()
  const contact: SubmitLeadInput = {
    kind: 'contact',
    contact: { name: 'Asha', email: 'asha@gmail.com', note: 'Notify me when MedDesk launches' },
  }
  assert.deepEqual(await intakeLead(contact, h.deps), { ok: true })
  assert.deepEqual(h.events, ['save'])
  assert.equal(h.saved[0].derived.isocodeOsSubmissionId, undefined)

  const failing = harness({ saveFails: true, emailOk: true })
  await intakeLead(contact, failing.deps)
  assert.equal(failing.sent.length, 0)
  assert.equal(failing.ids(), 0)
})

test('an unknown kind is treated as contact, never as a quiz', async () => {
  const h = harness()
  await intakeLead({ ...QUIZ, kind: 'notify' as unknown as 'contact' }, h.deps)
  assert.equal(h.sent.length, 0)
  assert.equal(h.saved[0].kind, 'contact')
})

test('the honeypot stores nothing and sends nothing', async () => {
  const h = harness()
  assert.deepEqual(await intakeLead({ ...QUIZ, website: 'http://spam.example' }, h.deps), { ok: true })
  assert.deepEqual(h.events, [])
})

test('a missing name or a broken email is refused before anything happens', async () => {
  const h = harness()
  const noName = await intakeLead({ ...QUIZ, contact: { ...QUIZ.contact, name: ' ' } }, h.deps)
  assert.equal(noName.ok, false)
  const badEmail = await intakeLead({ ...QUIZ, contact: { ...QUIZ.contact, email: 'rohit@' } }, h.deps)
  assert.equal(badEmail.ok, false)
  assert.deepEqual(h.events, [])
})

test('a quiz with no company sends the name as the company, never the email domain', async () => {
  const h = harness()
  await intakeLead({ ...QUIZ, contact: { name: 'Asha Rao', email: 'asha@gmail.com' } }, h.deps)
  assert.equal(h.sent[0].company, 'Asha Rao')
})

test('a save that hangs falls back after the timeout and still sends', async () => {
  const h = harness({ emailOk: true })
  h.deps.save = () => new Promise(() => {})
  h.deps.saveTimeoutMs = 20
  assert.deepEqual(await intakeLead(QUIZ, h.deps), { ok: true })
  assert.equal(h.sent.length, 1)
})
