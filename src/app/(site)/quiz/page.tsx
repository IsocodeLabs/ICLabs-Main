import type { Metadata } from 'next'
import { getShortQuiz, getSiteContent } from '@/lib/content'
import { QuizFlow } from '@/components/quiz/QuizFlow'

export const metadata: Metadata = {
  title: 'Work with us',
  description:
    'Tell us about your business in seven quick questions, or talk directly to the founders.',
}

export const revalidate = 300

export default async function QuizPage() {
  const [quiz, { quotes, contact }] = await Promise.all([getShortQuiz(), getSiteContent()])
  return <QuizFlow quiz={quiz} quotes={quotes} contactEmail={contact.email} />
}
