/**
 * Keeps the phone's volume buttons on media volume while the game is open.
 *
 * Android sends the volume buttons to whatever audio stream is playing, and
 * to the ringer when nothing is. The game's speech and chimes play only in
 * short bursts, so between them the buttons turned the ringer up instead —
 * a parent reaching for the volume mid-round changed the wrong thing. A
 * silent sound looping on the media stream keeps it the playing one.
 *
 * It has to start from a tap (browsers only allow sound after one), and it
 * stops while the game is in the background so it holds nothing there.
 */

const SAMPLE_RATE = 8000
/** Short, so a phone that shows a media control for long sounds doesn't. */
const SECONDS = 1

/** A WAV file of silence: 8-bit mono, where silence is the midpoint, 128. */
function silentWav(): Blob {
  const samples = SAMPLE_RATE * SECONDS
  const buf = new ArrayBuffer(44 + samples)
  const v = new DataView(buf)
  const text = (at: number, s: string) => [...s].forEach((ch, i) => v.setUint8(at + i, ch.charCodeAt(0)))
  text(0, 'RIFF')
  v.setUint32(4, 36 + samples, true)
  text(8, 'WAVE')
  text(12, 'fmt ')
  v.setUint32(16, 16, true) // fmt chunk size
  v.setUint16(20, 1, true) // PCM
  v.setUint16(22, 1, true) // mono
  v.setUint32(24, SAMPLE_RATE, true)
  v.setUint32(28, SAMPLE_RATE, true) // bytes per second
  v.setUint16(32, 1, true) // bytes per frame
  v.setUint16(34, 8, true) // bits per sample
  text(36, 'data')
  v.setUint32(40, samples, true)
  new Uint8Array(buf, 44).fill(128)
  return new Blob([buf], { type: 'audio/wav' })
}

let audio: HTMLAudioElement | null = null

function play() {
  if (!audio || document.hidden) return
  audio.play().catch(() => {})
}

/** Starts the silent loop on the first tap, and keeps it going after. */
export function keepMediaVolume() {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return

  function start() {
    if (audio) return
    audio = new Audio(URL.createObjectURL(silentWav()))
    audio.loop = true
    // Speech can take the audio over for a moment, and some phones pause
    // other sound while it talks. Pick the loop back up once it's done.
    audio.addEventListener('pause', () => {
      if (!document.hidden) setTimeout(play, 500)
    })
    play()
  }

  window.addEventListener('pointerdown', start, { once: true, capture: true })
  document.addEventListener('visibilitychange', () => {
    if (!audio) return
    if (document.hidden) audio.pause()
    else play()
  })
}
