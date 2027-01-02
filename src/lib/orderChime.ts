/**
 * New-order sound for the kitchen and owner screens. A short chime made with the Web Audio API,
 * so no sound file is needed. Browsers only allow sound after a tap on the page, so the screens
 * show a "Tap for sound" button until then. The on/off choice is kept on this device.
 */
const STORAGE_KEY = 'order-sound'

let audio: AudioContext | null = null

export function isOrderSoundOn(): boolean {
  return localStorage.getItem(STORAGE_KEY) !== 'off'
}

export function setOrderSoundOn(on: boolean) {
  localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off')
}

/** True once the browser lets this page play sound. */
export function isOrderSoundUnlocked(): boolean {
  return audio?.state === 'running'
}

/** Call from a tap or key press: the browser allows sound only after one. */
export async function unlockOrderSound(): Promise<boolean> {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') await audio.resume()
    return audio.state === 'running'
  } catch {
    return false
  }
}

export function playOrderChime() {
  if (!isOrderSoundOn()) return
  navigator.vibrate?.([200, 100, 200])
  const ctx = audio
  if (!ctx || ctx.state !== 'running') return
  const start = ctx.currentTime
  ;[880, 1175, 880, 1175].forEach((frequency, index) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const at = start + index * 0.22
    osc.type = 'sine'
    osc.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(0.5, at + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2)
    osc.connect(gain).connect(ctx.destination)
    osc.start(at)
    osc.stop(at + 0.21)
  })
}
