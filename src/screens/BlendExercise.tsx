import { useEffect, useRef, useState } from 'react'
import KidButton from '../components/KidButton'
import Written from '../components/Written'
import { letterFor } from '../data/letters'
import { buildNamePhrase, buildReadPhrase } from '../data/spokenPhrase'
import { useSpeech } from '../hooks/useSpeech'
import { useSoundEffects } from '../hooks/useSoundEffects'
import type { ReadItem } from '../types'

interface Props {
  target: ReadItem
  cursive: boolean
  onComplete: (correct: boolean) => void
}

/** Time for the second letter's name to be said before the two slide together. */
const BEFORE_MERGE_MS = 1300
const MERGE_MS = 600

/**
 * Shows how two letters make a syllable, rather than testing whether the
 * child already knows it. The letters sit apart; tapping each, in order,
 * says it, and then they slide together and the syllable is read. Like
 * tracing it is practice, so finishing always wins the round.
 */
export default function BlendExercise({ target, cursive, onComplete }: Props) {
  const { speak } = useSpeech()
  const { playTap, playCorrect } = useSoundEffects()
  // How many letters have been tapped; the merge starts after the last one.
  const [tapped, setTapped] = useState(0)
  const [merged, setMerged] = useState(false)
  const [finished, setFinished] = useState(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const letters = [...target.text]
  const phrase = buildReadPhrase(target)

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  function later(fn: () => void, ms: number) {
    timers.current.push(setTimeout(fn, ms))
  }

  function handleLetter(i: number) {
    if (merged) {
      speak(phrase)
      return
    }
    // Strictly left to right: reading goes that way, and the wiggle shows
    // which one is next.
    if (i !== tapped) return
    const letter = letterFor(letters[i])
    if (letter) speak(buildNamePhrase(letter))
    playTap()
    const next = tapped + 1
    setTapped(next)
    if (next === letters.length) {
      later(() => setMerged(true), BEFORE_MERGE_MS)
      later(() => {
        playCorrect()
        speak(phrase)
      }, BEFORE_MERGE_MS + MERGE_MS)
    }
  }

  function handleDone() {
    setFinished(true)
    later(() => onComplete(true), 700)
  }

  const joined = merged ? 'opacity-100' : 'opacity-0 pointer-events-none'

  return (
    <div className="flex flex-1 flex-col items-center gap-6 px-6 py-4">
      <p className="text-center text-lg font-bold text-violet-800">
        {merged ? 'Заедно се чете така 👂' : 'Докосни буквите една по една 👆'}
      </p>

      <div
        className={`flex items-center justify-center rounded-3xl ${merged ? 'animate-pop shadow-lg' : ''}`}
        style={{ gap: merged ? 0 : '3rem', transition: `gap ${MERGE_MS}ms ease-in` }}
      >
        {letters.map((ch, i) => {
          const isNext = !merged && i === tapped
          const done = i < tapped
          // Once together the pair reads as one card: the inner corners square off.
          const corners = merged ? (i === 0 ? 'rounded-l-3xl rounded-r-none' : 'rounded-r-3xl rounded-l-none') : 'rounded-3xl'
          return (
            <KidButton
              key={i}
              onPress={() => handleLetter(i)}
              aria-label={`Буква ${i + 1}`}
              className={`flex h-32 w-28 items-center justify-center text-7xl font-extrabold shadow-lg transition-[border-radius,background-color] duration-500 ${corners} ${
                merged
                  ? 'bg-emerald-300 text-emerald-950 shadow-none'
                  : done || isNext
                    ? 'bg-white text-violet-700'
                    : 'bg-white/70 text-violet-400'
              } ${isNext ? 'animate-wiggle ring-4 ring-violet-500' : ''}`}
            >
              <Written text={ch} cursive={cursive} cursiveClassName="h-3/5" />
            </KidButton>
          )
        })}
      </div>

      <div className={`flex flex-col items-center gap-4 transition-opacity duration-300 ${joined}`}>
        <p className="text-3xl font-extrabold text-emerald-600">Браво! 🎉</p>
        {finished ? null : (
          <KidButton
            onPress={handleDone}
            disabled={!merged}
            className="w-64 rounded-full bg-emerald-400 px-8 py-3 text-xl font-extrabold text-emerald-900 shadow-[0_6px_0_0_rgba(6,95,70,0.4)] transition active:translate-y-1 active:shadow-[0_2px_0_0_rgba(6,95,70,0.4)]"
          >
            Готово ✓
          </KidButton>
        )}
      </div>
    </div>
  )
}
