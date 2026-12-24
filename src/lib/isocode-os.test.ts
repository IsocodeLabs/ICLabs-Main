import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import {
  isocodeOsConfig,
  quizLeadFrom,
  sendQuizLead,
  signIsocodeOsRequest,
  ISOCODE_OS_LEAD_PATH,
  MAX_ATTEMPTS,
  type QuizLead,
} from './isocode-os'

const SECRET = 'a'.repeat(40)
const ENV = { ISOCODE_OS_URL: 'https://test.app.isocodelabs.com/', WEBSITE_WEBHOOK_SECRET: SECRET }
const T0 = Date.UTC(2026, 11, 16, 3, 0, 0)

const LEAD: QuizLead = {
  submissionId: '6f1c2a8e-1b7d-4c55-9a0e-3f2d1c0b9a87',
  company: 'Kavya Realty',
  contactName: 'Rohit Kavya',
  email: 'rohit@kavyarealty.example',
  answers: { teamSize: 'Growing' },
}

type Call = { url: string; init: RequestInit }

/** A fake Isocode OS: answers in order, records each call, and a clock that sleep moves on. */
function fakeOs(answers: (Response | Error)[]) {
  const calls: Call[] = []
  let clock = T0
  const fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init })
    clock += 50
    const next = answers.shift()
    if (!next) throw new Error('no more answers')
    if (next instanceof Error) throw next
    return next
  }) as unknown as typeof globalThis.fetch
  return {
    calls,
    deps: {
      env: ENV,
      fetch,
      now: () => clock,
      sleep: async (ms: number) => {
        clock += ms
      },
    },
  }
}

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } })

const header = (c: Call, name: string) => (c.init.headers as Record<string, string>)[name]

// mute the JSON log lines while the tests run
for (const k of ['log', 'warn', 'error'] as const) console[k] = () => {}

test('config: off while the address or the secret is missing, or the secret is short', () => {
  assert.equal(isocodeOsConfig({}), null)
  assert.equal(isocodeOsConfig({ ISOCODE_OS_URL: 'https://app.isocodelabs.com' }), null)
  assert.equal(isocodeOsConfig({ WEBSITE_WEBHOOK_SECRET: SECRET }), null)
  assert.equal(isocodeOsConfig({ ...ENV, WEBSITE_WEBHOOK_SECRET: 'short' }), null)
  assert.equal(isocodeOsConfig({ ...ENV, ISOCODE_OS_URL: 'app.isocodelabs.com' }), null)
  // plain http would carry the visitor's name and email in the clear
  assert.equal(isocodeOsConfig({ ...ENV, ISOCODE_OS_URL: 'http://app.isocodelabs.com' }), null)
  assert.deepEqual(isocodeOsConfig({ ...ENV, ISOCODE_OS_URL: 'http://localhost:3410' }), {
    url: 'http://localhost:3410',
    secret: SECRET,
  })
  assert.deepEqual(isocodeOsConfig(ENV), { url: 'https://test.app.isocodelabs.com', secret: SECRET })
})

test('send: does nothing at all while not configured', async () => {
  const os = fakeOs([json(200, { ok: true })])
  const result = await sendQuizLead(LEAD, { ...os.deps, env: {} })
  assert.deepEqual(result, { status: 'skipped' })
  assert.equal(os.calls.length, 0)
})

test('send: signs `${timestamp}.${body}` with the shared secret and posts to the lead endpoint', async () => {
  const os = fakeOs([json(200, { ok: true, leadId: 'lead_1', duplicate: false })])
  const result = await sendQuizLead(LEAD, os.deps)
  assert.deepEqual(result, { status: 'sent', attempts: 1, leadId: 'lead_1', duplicate: false })
  assert.equal(os.calls.length, 1)
  const [call] = os.calls
  assert.equal(call.url, `https://test.app.isocodelabs.com${ISOCODE_OS_LEAD_PATH}`)
  assert.equal(call.init.method, 'POST')
  assert.equal(header(call, 'content-type'), 'application/json')
  const ts = header(call, 'x-isocode-timestamp')
  assert.equal(ts, String(T0))
  const body = call.init.body as string
  assert.deepEqual(JSON.parse(body), LEAD)
  const expected = createHmac('sha256', SECRET).update(`${ts}.${body}`).digest('hex')
  assert.equal(header(call, 'x-isocode-signature'), expected)
  assert.equal(signIsocodeOsRequest(SECRET, ts, body), expected)
  assert.ok(call.init.signal, 'every try has a timeout')
})

test('send: never retries a 400, and reports it as refused', async () => {
  const os = fakeOs([json(400, { ok: false, error: 'bad_payload', fields: ['email'] }), json(200, {})])
  const result = await sendQuizLead(LEAD, os.deps)
  assert.deepEqual(result, { status: 'failed', attempts: 1, reason: 'refused', httpStatus: 400 })
  assert.equal(os.calls.length, 1)
})

test('send: a 401 is final too', async () => {
  const os = fakeOs([json(401, { ok: false, error: 'not_accepted' }), json(200, {})])
  const result = await sendQuizLead(LEAD, os.deps)
  assert.equal(result.status, 'failed')
  assert.equal(os.calls.length, 1)
})

test('send: retries a 5xx with the same submissionId and a fresh timestamp and signature', async () => {
  const os = fakeOs([json(500, { ok: false, error: 'failed' }), json(200, { ok: true, leadId: 'lead_2' })])
  const result = await sendQuizLead(LEAD, os.deps)
  assert.deepEqual(result, { status: 'sent', attempts: 2, leadId: 'lead_2' })
  assert.equal(os.calls.length, 2)
  const [a, b] = os.calls
  assert.equal(a.init.body, b.init.body, 'same body, so the same submissionId')
  assert.notEqual(header(a, 'x-isocode-timestamp'), header(b, 'x-isocode-timestamp'))
  assert.notEqual(header(a, 'x-isocode-signature'), header(b, 'x-isocode-signature'))
  const ts = header(b, 'x-isocode-timestamp')
  assert.equal(header(b, 'x-isocode-signature'), signIsocodeOsRequest(SECRET, ts, b.init.body as string))
})

test('send: retries a 429 after a short Retry-After', async () => {
  const os = fakeOs([
    json(429, { ok: false, error: 'too_many' }, { 'retry-after': '1' }),
    json(200, { ok: true }),
  ])
  const result = await sendQuizLead(LEAD, os.deps)
  assert.equal(result.status, 'sent')
  assert.equal(os.calls.length, 2)
  const gap =
    Number(header(os.calls[1], 'x-isocode-timestamp')) - Number(header(os.calls[0], 'x-isocode-timestamp'))
  assert.ok(gap >= 1000, `waited ${gap} ms`)
})

test('send: gives up on a 429 whose Retry-After is longer than the visitor can wait', async () => {
  const os = fakeOs([json(429, { ok: false, error: 'too_many' }, { 'retry-after': '3600' }), json(200, {})])
  const result = await sendQuizLead(LEAD, os.deps)
  assert.deepEqual(result, { status: 'failed', attempts: 1, reason: 'gave_up', httpStatus: 429 })
  assert.equal(os.calls.length, 1)
})

test('send: retries no answer (timeout or no connection), at most twice', async () => {
  const timeout = Object.assign(new Error('timed out'), { name: 'TimeoutError' })
  const os = fakeOs([timeout, new TypeError('fetch failed'), json(503, {}), json(200, {})])
  const result = await sendQuizLead(LEAD, os.deps)
  assert.deepEqual(result, { status: 'failed', attempts: MAX_ATTEMPTS, reason: 'gave_up', httpStatus: 503 })
  assert.equal(os.calls.length, MAX_ATTEMPTS)
})

test('send: a redirect is not followed and is final', async () => {
  const os = fakeOs([new Response(null, { status: 302, headers: { location: 'https://elsewhere.example' } })])
  const result = await sendQuizLead(LEAD, os.deps)
  assert.deepEqual(result, { status: 'failed', attempts: 1, reason: 'refused', httpStatus: 302 })
  assert.equal(os.calls[0].init.redirect, 'manual')
})

// the quiz as it is on the site: seven questions, two of them without a signal
const ANSWERS = [
  { signalKey: 'context', prompt: 'What does Kavya Realty do?', optionLabel: 'Property or construction' },
  { signalKey: 'companySize', prompt: 'How many people work at Kavya Realty?', optionLabel: '11 to 50' },
  { signalKey: 'none', prompt: 'How do most customers find Kavya Realty today?', optionLabel: 'Word of mouth' },
  { signalKey: 'none', prompt: 'What gets in your way the most right now?', optionLabel: 'People can\'t find us online' },
  { signalKey: 'taste', prompt: 'Which one feels most like Kavya Realty?', optionLabel: 'Warm and human' },
  { signalKey: 'aspiration', prompt: 'What should we build for Kavya Realty first?', optionLabel: 'A website' },
  { signalKey: 'timeline', prompt: 'When would you like it live?', optionLabel: 'In 1 to 3 months' },
]

const QUIZ_NOTE = [
  'From the quiz:',
  'What does Kavya Realty do? Property or construction',
  'How do most customers find Kavya Realty today? Word of mouth',
  "What gets in your way the most right now? People can't find us online",
  'When would you like it live? In 1 to 3 months',
].join('\n')

test('map: the quiz fields go where the contract says, and the score is left out', () => {
  const lead = quizLeadFrom({
    submissionId: 'id-1',
    name: '  Rohit   Kavya ',
    email: 'rohit@kavyarealty.example',
    company: 'Kavya Realty',
    note: 'Launch before March.\nBudget is set.',
    answers: ANSWERS,
  })
  assert.deepEqual(lead, {
    submissionId: 'id-1',
    company: 'Kavya Realty',
    contactName: 'Rohit Kavya',
    email: 'rohit@kavyarealty.example',
    answers: {
      teamSize: '11 to 50',
      wants: 'A website',
      feel: 'Warm and human',
    },
    note: `Launch before March.\nBudget is set.\n\n${QUIZ_NOTE}`,
  })
  assert.ok(!('score' in lead))
})

test('map: every quiz answer reaches Isocode OS, with or without a note from the visitor', () => {
  const lead = quizLeadFrom({ submissionId: 'id', name: 'N', email: 'n@example.com', answers: ANSWERS })
  assert.equal(lead.note, QUIZ_NOTE)
  const all = JSON.stringify(lead)
  for (const a of ANSWERS) assert.ok(all.includes(a.optionLabel), a.optionLabel)
})

test('map: the visitor\'s own words are kept whole when the note is nearly full', () => {
  const own = 'y'.repeat(1_950)
  const lead = quizLeadFrom({
    submissionId: 'id',
    name: 'N',
    email: 'n@example.com',
    note: own,
    answers: [
      { signalKey: 'none', prompt: 'A long question that no longer fits in the room left?', optionLabel: 'Yes' },
      { signalKey: 'timeline', prompt: 'When?', optionLabel: 'Soon' },
    ],
  })
  assert.equal(lead.note, `${own}\n\nFrom the quiz:\nWhen? Soon`)
  assert.ok(lead.note.length <= 2_000)
})

test('map: an empty company falls back to the name, never to the email domain', () => {
  const lead = quizLeadFrom({
    submissionId: 'id-2',
    name: 'Asha Rao',
    email: 'asha@gmail.com',
    company: '  ',
  })
  assert.equal(lead.company, 'Asha Rao')
  assert.ok(!lead.company.includes('gmail'))
  assert.ok(!('answers' in lead), 'no answers, no answers object')
  assert.ok(!('note' in lead), 'a blank note is left out')
})

test('map: company is cut to 160 characters and each answer to its limit', () => {
  const lead = quizLeadFrom({
    submissionId: 'id-3',
    name: 'N',
    email: 'n@example.com',
    company: 'C'.repeat(200),
    note: 'x'.repeat(2500),
    answers: [
      { signalKey: 'companySize', optionLabel: 's'.repeat(300) },
      { signalKey: 'context', optionLabel: 'c'.repeat(300) },
      { signalKey: 'aspiration', optionLabel: 'a'.repeat(400) },
      { signalKey: 'taste', optionLabel: 't'.repeat(200) },
      { signalKey: 'feeling', optionLabel: 'f'.repeat(200) },
    ],
  })
  assert.equal(lead.company.length, 160)
  assert.equal(lead.answers?.teamSize?.length, 80)
  assert.ok(!lead.note?.includes('ccc'), 'the visitor note fills it: no answer is squeezed in')
  assert.equal(lead.answers?.wants?.length, 300)
  assert.equal(lead.answers?.feel?.length, 300)
  assert.equal(lead.note?.length, 2000)
})

test('map: only one of taste and feeling still gives feel', () => {
  const lead = quizLeadFrom({
    submissionId: 'id-4',
    name: 'N',
    email: 'n@example.com',
    company: 'Co',
    answers: [{ signalKey: 'feeling', optionLabel: 'Trust' }],
  })
  assert.deepEqual(lead.answers, { feel: 'Trust' })
})
