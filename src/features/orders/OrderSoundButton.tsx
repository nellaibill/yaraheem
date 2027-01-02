import { useEffect, useState } from 'react'
import { Bell, BellOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { isOrderSoundOn, isOrderSoundUnlocked, playOrderChime, setOrderSoundOn, unlockOrderSound } from '@/lib/orderChime'

/** Sound on/off for new orders. Shows "Tap for sound" until the browser allows sound on this page. */
export function OrderSoundButton({ className }: { className?: string }) {
  const [on, setOn] = useState(isOrderSoundOn)
  const [unlocked, setUnlocked] = useState(isOrderSoundUnlocked)

  useEffect(() => {
    if (unlocked) return
    // Any tap on the page unlocks sound, not only this button.
    const unlock = () => void unlockOrderSound().then(setUnlocked)
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [unlocked])

  async function handleClick() {
    const ready = await unlockOrderSound()
    setUnlocked(ready)
    const next = ready && !unlocked ? true : !on
    setOrderSoundOn(next)
    setOn(next)
    if (next) playOrderChime()
  }

  const active = on && unlocked
  return (
    <Button
      variant="outline"
      size="sm"
      className={className}
      onClick={handleClick}
      aria-pressed={active}
      title={active ? 'New-order sound is on' : 'Turn on the new-order sound'}
    >
      {active ? <Bell className="size-4" /> : <BellOff className="size-4" />}
      <span>{active ? 'Sound on' : on ? 'Tap for sound' : 'Sound off'}</span>
    </Button>
  )
}
