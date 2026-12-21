import { useEffect, useState } from 'preact/hooks'
import { linkProblem } from './linkBanner.ts'
import { saveJson } from './store.ts'

/** A note at the top of the screen. It never changes a setting. */
export function LinkBanner() {
  const [text] = useState(() => linkProblem(location.hash, saveJson('ts.probe', 1)))
  const [open, setOpen] = useState(true)
  // Taps pass straight through the banner (so Skip and the pad still work); the first tap anywhere, or 12 s, hides it.
  useEffect(() => {
    if (!text) return
    const hide = () => setOpen(false)
    const t = setTimeout(hide, 12000)
    window.addEventListener('pointerdown', hide, { once: true, capture: true })
    return () => {
      clearTimeout(t)
      window.removeEventListener('pointerdown', hide, { capture: true })
    }
  }, [text])
  if (!text || !open) return null
  return (
    <div class="link-banner" role="status" data-testid="link-banner">
      <span>{text}</span>
    </div>
  )
}
