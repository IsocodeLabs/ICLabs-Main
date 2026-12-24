'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { FieldCapture, type CaptureField } from '@/components/capture/FieldCapture'
import { QuoteRotator } from '@/components/sections/QuoteRotator'
import { submitLead, type QuizAnswer } from '@/app/actions'
import type { QuizContent } from '@/lib/content'
import { parseEmails } from '@/lib/emails'
import styles from './QuizFlow.module.css'

type QuizFlowProps = {
  quiz: QuizContent
  quotes: string[]
  contactEmail: string
}

type Phase = 'entry' | 'questions' | 'capture' | 'done'
type QuizOption = { label: string; value: string; image?: string }

const NAME_MAX_IN_COPY = 28
const NAME_MAX = 160
const NAME_FALLBACK = 'your business'

const DONE_HEADING = 'Thank you. We have everything we need.'
const DONE_NOTE =
  "The founders will read this. If we're the right people for it, you'll hear from us within 2 working days."

/**
 * The short quiz, one question at a time: about their business first, about the
 * project last. Copy may carry a {company} token, filled with the name given on
 * the opening screen. Nothing leaves the browser until they press Send.
 * The direct line to the founders stays on the opening screen (non-negotiable).
 */
export function QuizFlow({ quiz, quotes, contactEmail }: QuizFlowProps) {
  const [phase, setPhase] = useState<Phase>('entry')
  const [qIndex, setQIndex] = useState(0)
  // the chosen option value per question index; kept when they go back
  const [picks, setPicks] = useState<Record<number, string>>({})
  const [companyInput, setCompanyInput] = useState('')
  const headingRef = useRef<HTMLHeadingElement>(null)

  const questions = quiz.questions
  const total = questions.length
  const progress = phase === 'entry' ? 0 : phase === 'questions' ? qIndex / total : 1

  const company = companyInput.trim().replace(/\s+/g, ' ')
  const companyInCopy =
    company && Array.from(company).length <= NAME_MAX_IN_COPY ? company : NAME_FALLBACK
  // split/join, not replace(): a name containing "$&" must stay plain text
  const fill = (copy: string) => copy.split('{company}').join(companyInCopy)

  // every new screen: hand focus to its heading and start from the top. Skipped
  // on first load, where moving focus would surprise.
  const screen = `${phase}-${qIndex}`
  const lastScreen = useRef(screen)
  useEffect(() => {
    if (lastScreen.current === screen) return
    lastScreen.current = screen
    headingRef.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [screen])

  // the tiles are the only pictures here: fetch them while they answer the
  // first questions, so they are already there when the question opens
  useEffect(() => {
    if (phase !== 'questions') return
    for (const q of questions) {
      for (const o of q.options as QuizOption[]) if (o.image) new Image().src = o.image
    }
  }, [phase, questions])

  const start = (e: FormEvent) => {
    e.preventDefault()
    setPhase('questions')
  }

  const answer = (value: string) => {
    setPicks((p) => ({ ...p, [qIndex]: value }))
    if (qIndex + 1 < total) setQIndex(qIndex + 1)
    else setPhase('capture')
  }

  const goBack = () => {
    if (phase === 'capture') {
      setPhase('questions')
      setQIndex(total - 1)
    } else if (qIndex > 0) {
      setQIndex(qIndex - 1)
    } else {
      setPhase('entry')
    }
  }

  // prompts are saved as the visitor saw them, never with the raw token
  const buildAnswers = (): QuizAnswer[] =>
    questions.flatMap((q, i) => {
      const picked = (q.options as QuizOption[]).find((o) => o.value === picks[i])
      if (!picked) return []
      return [
        {
          prompt: fill(q.prompt),
          optionLabel: fill(picked.label),
          optionValue: picked.value,
          signalKey: q.signalKey,
        },
      ]
    })

  const contactFields: CaptureField[] = [
    { name: 'name', label: 'Your name', placeholder: 'So we know who to write to' },
    { name: 'email', label: 'Your email', placeholder: 'you@company.com', type: 'email' },
    ...(company
      ? []
      : [
          {
            name: 'company',
            label: 'Your business',
            placeholder: 'Your business name',
            optional: true,
          },
        ]),
    {
      name: 'note',
      label: 'Anything else we should know?',
      placeholder: 'A sentence is plenty',
      optional: true,
    },
  ]

  const question = questions[qIndex]
  const options = question.options as QuizOption[]
  const tiles = question.type === 'image' ? options.filter((o) => o.image) : []
  const taps = question.type === 'image' ? options.filter((o) => !o.image) : options

  return (
    <div className={`theme-paper ${styles.page}`}>
      <div className={styles.topBar}>
        <a href="/" className={styles.wordmark}>
          ISOCODE<span>LABS</span>
        </a>
        <div
          className={styles.progressTrack}
          role="progressbar"
          aria-label="Quiz progress"
          aria-valuenow={Math.round(progress * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className={styles.progressFill} style={{ width: `${progress * 100}%` }} />
        </div>
        <span className={`mono-label ${styles.stepCount}`}>
          {phase === 'questions' ? `${qIndex + 1} / ${total}` : phase === 'done' ? 'done' : ''}
        </span>
      </div>

      {phase === 'entry' && (
        <div className={styles.stage}>
          <h1 ref={headingRef} tabIndex={-1} className={styles.entryHeading}>
            {fill(quiz.entryHeading)}
          </h1>
          <p className={styles.entryCopy}>{fill(quiz.entryCopy)}</p>
          <form className={styles.entryForm} onSubmit={start}>
            <label className={styles.entryLabel} htmlFor="quiz-company">
              What&apos;s your business called?
            </label>
            <input
              id="quiz-company"
              name="organization"
              type="text"
              className={styles.entryInput}
              placeholder="Your business name"
              autoComplete="organization"
              maxLength={NAME_MAX}
              value={companyInput}
              onChange={(e) => setCompanyInput(e.target.value)}
            />
            <Button type="submit" size="lg">
              Start
            </Button>
          </form>
          <div className={styles.hatch}>
            <p>In a hurry? Talk directly to the founders.</p>
            <div className={styles.hatchLinks}>
              {parseEmails(contactEmail).map((email) => (
                <a key={email} href={`mailto:${email}`} className={styles.hatchLink}>
                  {email}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {phase === 'questions' && (
        <div className={styles.stage} key={qIndex}>
          <h1 ref={headingRef} tabIndex={-1} className={styles.prompt}>
            {fill(question.prompt)}
          </h1>
          {question.helperText && <p className={styles.helper}>{fill(question.helperText)}</p>}

          {tiles.length > 0 && (
            <div className={styles.tiles}>
              {tiles.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  className={styles.tile}
                  aria-pressed={picks[qIndex] === o.value}
                  onClick={() => answer(o.value)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={o.image} alt="" width={800} height={1000} className={styles.tileImage} />
                  <span className={styles.tileLabel}>{fill(o.label)}</span>
                </button>
              ))}
            </div>
          )}

          {taps.length > 0 && (
            <div className={`${styles.taps} ${tiles.length > 0 ? styles.tapsUnderTiles : ''}`}>
              {taps.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  className={styles.tap}
                  aria-pressed={picks[qIndex] === o.value}
                  onClick={() => answer(o.value)}
                >
                  {fill(o.label)}
                </button>
              ))}
            </div>
          )}

          <div className={styles.backRow}>
            <button type="button" className={styles.backLink} onClick={goBack}>
              ← back
            </button>
          </div>
        </div>
      )}

      {phase === 'capture' && (
        <div className={styles.stage}>
          <h1 ref={headingRef} tabIndex={-1} className={styles.entryHeading}>
            {fill(quiz.closeHeading)}
          </h1>
          <p className={styles.entryCopy}>{fill(quiz.closeCopy)}</p>
          <div className={styles.captureWrap}>
            <FieldCapture
              fields={contactFields}
              submitLabel="Send it"
              doneHeading={DONE_HEADING}
              doneNote={DONE_NOTE}
              onSubmit={async (values) => {
                const result = await submitLead({
                  kind: 'shortQuiz',
                  answers: buildAnswers(),
                  contact: {
                    name: values.name,
                    email: values.email,
                    company: company || values.company,
                    note: values.note,
                  },
                  website: values.website,
                })
                if (result.ok) setPhase('done')
                return result
              }}
            />
          </div>
          <div className={styles.backRow}>
            <button type="button" className={styles.backLink} onClick={goBack}>
              ← back to the last question
            </button>
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className={styles.stage}>
          <h1 ref={headingRef} tabIndex={-1} className={styles.entryHeading}>
            {DONE_HEADING}
          </h1>
          <p className={styles.entryCopy}>{DONE_NOTE}</p>
        </div>
      )}

      <QuoteRotator quotes={quotes} className={styles.quote} />
    </div>
  )
}
