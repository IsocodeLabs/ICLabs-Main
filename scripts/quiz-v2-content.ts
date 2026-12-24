/**
 * v3.6.4 content update: moves the live quiz, the homepage CTA and the contact
 * email to the new content. Content only: it never changes the schema and never
 * deletes the old quiz. Safe to run twice.
 *
 *   npm run content:quiz-v2 -- --dry-run     # report only, writes nothing
 *   npm run content:quiz-v2                  # apply (local dev DB)
 *   npm run content:quiz-v2 -- --yes         # apply against any other DB
 *
 * Undo: in the admin, tick Active on "Short quiz" and untick it on "Short quiz v2".
 * Back up the database first when running against production (see deploy.md).
 */
import { getPayload } from 'payload'
import config from '@payload-config'
import { contactChannels, ctaContent, shortQuiz } from '../src/lib/seed-data'
import { createShortQuiz, createShortQuizQuestions } from './short-quiz'

const DRY = process.argv.includes('--dry-run')
const YES = process.argv.includes('--yes')

const OLD_QUIZ_NAME = 'Short quiz'
const OLD = {
  ctaBody: 'Five questions, one minute. We reply only if we can do it properly.',
  hatchLabel: 'Or email us directly',
  email: 'hello@isocodelabs.com',
}

// Payload pushes the schema on connect unless NODE_ENV is "production".
if (process.env.NODE_ENV !== 'production') {
  console.error('NODE_ENV must be "production" so the schema is never touched. Use: npm run content:quiz-v2')
  process.exit(1)
}

// The port matters: production reached through the Cloud SQL Auth Proxy is also
// on 127.0.0.1, so only the dev database's own port (scripts/dev-db.mjs) is "local".
const isLocal = /@(127\.0\.0\.1|localhost):5502\//.test(process.env.DATABASE_URI || '')
if (!isLocal && !DRY && !YES) {
  console.error('Refusing to write to a non-local database without --yes. Back it up first.')
  process.exit(1)
}

const log = (...m: unknown[]) => console.log(DRY ? '[dry-run]' : '[quiz-v2]', ...m)
const warn = (m: string) => console.warn(`WARNING: ${m}`)

async function run() {
  const payload = await getPayload({ config })

  // Every Payload update reads this table with a column for each collection. If the
  // database is behind the code this fails here, before anything has been written.
  await payload.find({ collection: 'payload-locked-documents', depth: 0, limit: 1 })

  const questionsOf = async (quizId: number) =>
    (
      await payload.find({
        collection: 'quiz-questions',
        where: { quiz: { equals: quizId } },
        sort: 'order',
        depth: 0,
        limit: 100,
      })
    ).docs

  const shortQuizzes = (
    await payload.find({
      collection: 'quizzes',
      where: { type: { equals: 'short' } },
      sort: '-createdAt',
      depth: 0,
      limit: 100,
    })
  ).docs
  const home = await payload.findGlobal({ slug: 'homepage', depth: 0 })
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })

  // ── 1. a record to restore from ──
  console.log('──── current content (keep this output) ────')
  for (const quiz of shortQuizzes.filter((q) => q.active)) {
    console.log(JSON.stringify({ quiz, questions: await questionsOf(quiz.id) }, null, 2))
  }
  console.log(JSON.stringify({ 'homepage.cta': home.cta, 'site-settings.contactChannels': settings.contactChannels }, null, 2))
  console.log('───────────────────────────────────────────')

  // ── 2. the new quiz, inactive ──
  const want = shortQuiz.questions.length
  const existing = shortQuizzes.filter((q) => q.name === shortQuiz.name)
  if (existing.length > 1) {
    throw new Error(`There are ${existing.length} quizzes called "${shortQuiz.name}". Keep one, then run this again.`)
  }
  let v2 = existing[0]
  if (!v2) {
    log(`create "${shortQuiz.name}" (inactive) with ${want} questions`)
    if (!DRY) {
      v2 = await createShortQuiz(payload, false)
      await createShortQuizQuestions(payload, v2.id)
    }
  } else {
    const found = await questionsOf(v2.id)
    if (found.length === want) {
      log(`keep "${v2.name}" (id ${v2.id}) as it is`)
    } else if (v2.active) {
      throw new Error(
        `"${v2.name}" (id ${v2.id}) is active but has ${found.length} questions, not ${want}. Someone may have edited it, so nothing was changed.`,
      )
    } else {
      log(`"${v2.name}" (id ${v2.id}) is half finished with ${found.length} questions: rebuild them`)
      if (!DRY) {
        for (const q of found) await payload.delete({ collection: 'quiz-questions', id: q.id })
        await createShortQuizQuestions(payload, v2.id)
      }
    }
  }

  // ── 3. switch: old off, then new on. In between, the site uses the same quiz from code ──
  for (const quiz of shortQuizzes.filter((q) => q.active && q.id !== v2?.id)) {
    if (quiz.name !== OLD_QUIZ_NAME) {
      warn(`another short quiz is active and was left alone: "${quiz.name}" (id ${quiz.id}). The newest active one shows.`)
      continue
    }
    log(`set "${quiz.name}" (id ${quiz.id}) to inactive`)
    if (!DRY) await payload.update({ collection: 'quizzes', id: quiz.id, data: { active: false } })
  }
  if (v2?.active) {
    log(`"${v2.name}" is already active`)
  } else {
    log(`set "${shortQuiz.name}" to active`)
    if (!DRY && v2) await payload.update({ collection: 'quizzes', id: v2.id, data: { active: true } })
  }

  // ── 4. copy, only where it still holds the exact old text ──
  const next = (field: string, current: string | null | undefined, from: string, to: string) => {
    if (current === from) {
      log(`${field}: "${from}" → "${to}"`)
      return to
    }
    if (current === to) log(`${field} is already up to date`)
    else warn(`${field} was edited by hand, so it was skipped. It says: ${JSON.stringify(current ?? null)}`)
    return current
  }

  // each group goes back complete, so nothing else in it is blanked
  const body = next('homepage.cta.body', home.cta?.body, OLD.ctaBody, ctaContent.body)
  const hatchLabel = next('homepage.cta.hatchLabel', home.cta?.hatchLabel, OLD.hatchLabel, ctaContent.hatchLabel)
  if (!DRY && (body !== home.cta?.body || hatchLabel !== home.cta?.hatchLabel)) {
    await payload.updateGlobal({ slug: 'homepage', data: { cta: { ...home.cta, body, hatchLabel } } })
  }
  const email = next(
    'site-settings.contactChannels.email',
    settings.contactChannels?.email,
    OLD.email,
    contactChannels.email,
  )
  if (!DRY && email !== settings.contactChannels?.email) {
    await payload.updateGlobal({
      slug: 'site-settings',
      data: { contactChannels: { ...settings.contactChannels, email } },
    })
  }

  log(DRY ? 'done, nothing was written' : 'done. The site picks it up within 5 minutes (page cache).')
}

run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
