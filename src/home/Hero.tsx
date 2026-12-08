import { useEffect, useState } from 'react'
import type { PointerEvent } from 'react'

const address = 'https://stackunfold.com/hello'
const values = [5, 2, 8, 1, 9, 3, 7, 4]
const lensModes = [
  { label: 'Binary', text: values.map(value => value.toString(2).padStart(8, '0')).join('  ') },
  { label: 'Memory', text: values.map((value, index) =>
    '0x' + (0x1000 + index).toString(16) + '  ' + value.toString(16).padStart(2, '0')).join('   │   ') },
  { label: 'Assembly', text: 'lea rsi, [buf]    mov ecx, 8    xor eax, eax    next: add al, [rsi]    inc rsi    dec ecx    jnz next' },
]

export function Hero() {
  const [mode, setMode] = useState(0)
  const [typed, setTyped] = useState(0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTyped(address.length)
      return
    }
    let index = 0
    const timer = window.setInterval(() => {
      setTyped(++index)
      if (index === address.length) window.clearInterval(timer)
    }, 55)
    return () => window.clearInterval(timer)
  }, [])

  function moveLens(event: PointerEvent<HTMLElement>) {
    const hero = event.currentTarget
    const rect = hero.getBoundingClientRect()
    hero.style.setProperty('--x', event.clientX - rect.left + 'px')
    hero.style.setProperty('--y', event.clientY - rect.top + 'px')
  }
  const nextMode = () => setMode(index => (index + 1) % lensModes.length)
  const representation = lensModes[mode]

  return (
    <header id="top" onPointerMove={moveLens} onPointerLeave={event => {
      event.currentTarget.style.removeProperty('--x')
      event.currentTarget.style.removeProperty('--y')
    }} onClick={event => {
      if (event.target instanceof Element && !event.target.closest('a, button')) nextMode()
    }}>
      <div className="hc">
        <h1>Look inside<br />everything.</h1>
        <p className="sub">Visual lessons and labs for computer science, in your browser. Watch it work. Guess what happens next. Then break it.</p>
        <div className="url">
          <span className="mono" aria-hidden="true">{address.slice(0, typed)}<i /></span>
          <a className="btn sm" href="#desc">Press Enter</a>
        </div>
      </div>
      <div className="lens-data" data-mode={representation.label.toLowerCase()} aria-hidden="true">
        {(representation.text + '   ').repeat(320)}
      </div>
      <div className="lens-ring" aria-hidden="true" />
      <button className="lens-toggle" type="button" onClick={nextMode}>
        Depth {mode + 1} of {lensModes.length} · {representation.label} · Change view
      </button>
    </header>
  )
}
