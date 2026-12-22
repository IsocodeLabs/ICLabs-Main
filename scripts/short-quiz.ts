import type { Payload } from 'payload'
import { shortQuiz } from '../src/lib/seed-data'

/** Shared by seed.ts and quiz-v2-content.ts: the quiz in seed-data.ts → Payload rows. */
export async function createShortQuiz(payload: Payload, active: boolean) {
  return payload.create({
    collection: 'quizzes',
    data: {
      name: shortQuiz.name,
      type: shortQuiz.type,
      entryHeading: shortQuiz.entryHeading,
      entryCopy: shortQuiz.entryCopy,
      closeHeading: shortQuiz.closeHeading,
      closeCopy: shortQuiz.closeCopy,
      active,
    },
  })
}

/** Pictures are left out on purpose: they live in the repo (see tileFor in content.ts). */
export async function createShortQuizQuestions(payload: Payload, quizId: number) {
  for (const q of shortQuiz.questions) {
    await payload.create({
      collection: 'quiz-questions',
      data: {
        quiz: quizId,
        order: q.order,
        type: q.type,
        prompt: q.prompt,
        helperText: q.helperText,
        signalKey: q.signalKey as never,
        options: q.options.map((o) => ({ label: o.label, value: o.value })),
      },
    })
  }
}
