import { useEffect, useRef, useState } from 'react'
import KidButton from '../components/KidButton'
import Written from '../components/Written'
import { buildReadPhrase } from '../data/spokenPhrase'
import { useSpeech } from '../hooks/useSpeech'
import { useSoundEffects } from '../hooks/useSoundEffects'
import type { ReadItem } from '../types'

interface Props {
  target: ReadItem
  tiles: string[]
  cursive: boolean
  onComplete: (correctFirstTry: boolean) => void
}

/**
 * Spell a word from its letters. The word is read and pictured; the child
 * taps the shuffled letter tiles in order, and each right one drops into the
 * next empty slot. A wrong tile shakes and stays, so the child tries another.
 */
export default function BuildWordExercise({ target, tiles, cursive, onComplete }: Props) {
  const { speak, supported } = useSpeech()
  const { playStar, playWrong, playCorrect } = useSoundEffects()
  const word = [...target.text]
  // Tiles by index, not letter: a word like „лале“ has two л tiles, and
  // either one may be used first.
  const [used, setUsed] = useState<number[]>([])
  const [mistakes, setMistakes] = useState(0)
  const [shakeIndex, setShakeIndex] = useState<number | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const phrase = buildReadPhrase(target)
  const placed = used.length
  const done = placed === word.length

  useEffect(() => {
    const t = setTimeout(() => speak(phrase), 400)
    timers.current.push(t)
    const all = timers.current
    return () => all.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phrase])

  function handleTile(i: number) {
    if (done || used.includes(i)) return
    if (tiles[i] === word[placed]) {
      playStar(placed)
      const next = [...used, i]
      setUsed(next)
      if (next.length === word.length) {
        timers.current.push(
          setTimeout(() => {
            playCorrect()
            speak(phrase)
          }, 300),
          setTimeout(() => onComplete(mistakes === 0), 2200),
        )
      }
    } else {
      playWrong()
      setMistakes((m) => m + 1)
      setShakeIndex(i)
      timers.current.push(setTimeout(() => setShakeIndex(null), 400))
    }
  }

  return (
    <div className="flex flex-1 flex-col items-center gap-5 px-6 py-4">
      <p className="text-center text-lg font-bold text-violet-800">Подреди думата 🧩</p>

      <KidButton
        onPress={() => speak(phrase)}
        disabled={!supported}
        aria-label="Чуй думата"
        className={`flex shrink-0 items-center justify-center rounded-full bg-white shadow-lg active:scale-95 ${
          done ? 'animate-pop h-28 w-28 text-7xl' : 'h-24 w-24 text-6xl'
        }`}
      >
        {target.emoji}
      </KidButton>

      {/* The slots, filled left to right. The next one to fill pulses. */}
      <div className="flex w-full max-w-sm justify-center gap-1.5">
        {word.map((ch, i) => {
          const filled = i < placed
          return (
            <div
              key={i}
              className={`flex aspect-[4/5] max-w-14 flex-1 items-center justify-center rounded-2xl border-4 text-4xl font-extrabold ${
                filled
                  ? `animate-pop border-transparent ${done ? 'bg-emerald-400 text-emerald-950' : 'bg-white text-violet-700'}`
                  : `border-dashed bg-white/40 ${i === placed ? 'animate-hint' : 'border-violet-300'}`
              }`}
            >
              {filled && <Written text={ch} cursive={cursive} cursiveClassName="h-3/5" />}
            </div>
          )
        })}
      </div>

      {/* Centred rows of up to four, rather than a four-column grid: a grid
          leaves a short row (three tiles, or the last of seven) hugging the
          left edge. Used tiles keep their place, so nothing shifts mid-word. */}
      <div className="flex w-full max-w-xs flex-wrap justify-center gap-3">
        {tiles.map((ch, i) => {
          const isUsed = used.includes(i)
          return (
            <KidButton
              key={i}
              onPress={() => handleTile(i)}
              disabled={done || isUsed}
              aria-label={`Буква ${ch}`}
              className={`flex aspect-square w-[calc(25%-0.5625rem)] items-center justify-center rounded-2xl bg-white text-4xl font-extrabold text-violet-700 shadow-md transition active:scale-95 ${
                isUsed ? 'invisible' : ''
              } ${shakeIndex === i ? 'animate-shake bg-rose-200' : ''}`}
            >
              <Written text={ch} cursive={cursive} cursiveClassName="h-3/5" />
            </KidButton>
          )
        })}
      </div>

      {done && <p className="animate-pop text-3xl font-extrabold text-emerald-600">Браво! 🎉</p>}
    </div>
  )
}
