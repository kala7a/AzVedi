import { useEffect, useRef, useState } from 'react'
import KidButton from '../components/KidButton'
import Written from '../components/Written'
import { letterFor } from '../data/letters'
import { buildNamePhrase, buildReadPhrase } from '../data/spokenPhrase'
import { useSpeech } from '../hooks/useSpeech'
import SoundPickExercise from './SoundPickExercise'
import type { ReadItem } from '../types'

interface Props {
  target: ReadItem
  options: ReadItem[]
  cursive: boolean
  onComplete: (correctFirstTry: boolean) => void
}

const MERGE_MS = 600
/** Gap between the two letters when they're said one after the other. */
const BETWEEN_LETTERS_MS = 250
/**
 * Some engines never report the end of an utterance. Past this, the next
 * letter is said anyway rather than the pair stalling halfway.
 */
const LETTER_FALLBACK_MS = 2500

/**
 * Blending two letters into a syllable. The letters sit apart and are said
 * one after the other when the round opens; either can be tapped to hear it
 * again, and „Чуй пак“ says both. The child picks which spoken syllable they
 * make together, and once it's right they slide into one card and it is read.
 */
export default function BlendExercise({ target, options, cursive, onComplete }: Props) {
  const { speak, supported } = useSpeech()
  const [merged, setMerged] = useState(false)
  const [sounding, setSounding] = useState<number | null>(null)
  // Bumped by every new thing to say, so a sequence that was talked over
  // doesn't carry on with its second letter afterwards.
  const runRef = useRef(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const letters = [...target.text]

  useEffect(() => {
    const all = timers.current
    const run = runRef
    all.push(setTimeout(playBoth, 500))
    return () => {
      // Leaving the round: a letter mid-sequence must not say the next one.
      run.current++
      all.forEach(clearTimeout)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function sayLetter(i: number, run: number, then?: () => void) {
    const letter = letterFor(letters[i])
    if (!letter) return
    let ended = false
    const end = () => {
      if (ended) return
      ended = true
      if (runRef.current !== run) return
      setSounding(null)
      then?.()
    }
    setSounding(i)
    speak(buildNamePhrase(letter), undefined, end)
    timers.current.push(setTimeout(end, LETTER_FALLBACK_MS))
  }

  function playBoth() {
    const run = ++runRef.current
    sayLetter(0, run, () => timers.current.push(setTimeout(() => sayLetter(1, run), BETWEEN_LETTERS_MS)))
  }

  function handleLetter(i: number) {
    if (merged) return
    sayLetter(i, ++runRef.current)
  }

  /** A syllable button is about to speak: stop the letters talking over it. */
  function handleListen() {
    runRef.current++
    setSounding(null)
  }

  function handleSolved() {
    runRef.current++
    setSounding(null)
    setMerged(true)
    timers.current.push(setTimeout(() => speak(buildReadPhrase(target)), MERGE_MS))
  }

  return (
    <SoundPickExercise
      title={merged ? 'Заедно се чете така 👂' : 'Как се четат двете заедно? 🤔'}
      options={options.map((opt) => ({ key: opt.text, phrase: buildReadPhrase(opt) }))}
      answer={target.text}
      onComplete={onComplete}
      onListen={handleListen}
      onSolved={handleSolved}
      completeDelayMs={MERGE_MS + 1800}
      bare
    >
      <div className="flex shrink-0 flex-col items-center gap-3">
        <div
          className={`flex items-center justify-center rounded-3xl ${merged ? 'animate-pop shadow-lg' : ''}`}
          style={{ gap: merged ? 0 : '2.5rem', transition: `gap ${MERGE_MS}ms ease-in` }}
        >
          {letters.map((ch, i) => {
            // Once together the pair reads as one card: the inner corners square off.
            const corners = merged
              ? i === 0
                ? 'rounded-l-3xl rounded-r-none'
                : 'rounded-r-3xl rounded-l-none'
              : 'rounded-3xl'
            return (
              <KidButton
                key={i}
                onPress={() => handleLetter(i)}
                disabled={!supported}
                aria-label={`Чуй буква ${i + 1}`}
                className={`flex h-28 w-24 items-center justify-center text-6xl font-extrabold transition-[border-radius,background-color,transform] duration-300 ${corners} ${
                  merged ? 'bg-emerald-300 text-emerald-950' : 'bg-white text-violet-700 shadow-lg'
                } ${sounding === i ? 'scale-110 ring-4 ring-violet-500' : ''}`}
              >
                <Written text={ch} cursive={cursive} cursiveClassName="h-3/5" />
              </KidButton>
            )
          })}
        </div>
        <KidButton
          onPress={playBoth}
          disabled={!supported || merged}
          className={`rounded-full bg-white/80 px-4 py-1.5 text-base font-bold text-violet-700 shadow active:scale-95 ${
            merged ? 'invisible' : ''
          }`}
        >
          🔊 Чуй пак
        </KidButton>
      </div>
    </SoundPickExercise>
  )
}
