import { useEffect, useRef, useState } from 'react'
import { lessonLink, type Concept } from '../curriculum'
import './share.css'

export type ShareDraft = { text: string; section?: string; label: string }
type Props = { lesson: Concept; subject: string; draft: ShareDraft; onClose: () => void }
const formats = {
  Instagram: [1080, 1350],
  LinkedIn: [1200, 1200],
  X: [1600, 900],
} as const
type Format = keyof typeof formats

function wrap(ctx: CanvasRenderingContext2D, value: string, width: number) {
  const lines: string[] = []
  let line = ''
  for (const word of value.split(/\s+/)) {
    const next = line ? line + ' ' + word : word
    if (line && ctx.measureText(next).width > width) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

export function ShareStudio({ lesson, subject, draft, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const [text, setText] = useState(draft.text)
  const [format, setFormat] = useState<Format>('LinkedIn')
  const [dark, setDark] = useState(false)
  const [name, setName] = useState('')
  const [showName, setShowName] = useState(true)
  const [photo, setPhoto] = useState<string>()
  const [status, setStatus] = useState('')
  const [image, setImage] = useState<HTMLImageElement>()
  const [logo, setLogo] = useState<HTMLImageElement>()

  useEffect(() => {
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.current?.showModal()
    return () => previousFocus.current?.focus()
  }, [])

  useEffect(() => {
    const mark = new Image()
    mark.onload = () => setLogo(mark)
    mark.src = '/brand/domino.svg'
  }, [])

  useEffect(() => {
    if (!photo) { setImage(undefined); return }
    const portrait = new Image()
    portrait.onload = () => setImage(portrait)
    portrait.src = photo
    return () => { portrait.onload = null }
  }, [photo])

  useEffect(() => {
    const surface = canvas.current
    const ctx = surface?.getContext('2d')
    if (!surface || !ctx) return
    const [width, height] = formats[format]
    surface.width = width
    surface.height = height
    const scale = width / 1000
    const h = height / scale
    ctx.scale(scale, scale)
    const ink = dark ? '#f2efe9' : '#121214'
    const muted = dark ? '#b8b7b9' : '#62626a'
    ctx.fillStyle = dark ? '#151e1a' : '#f4f3ef'
    ctx.fillRect(0, 0, 1000, h)
    ctx.textBaseline = 'top'
    ctx.fillStyle = muted
    ctx.font = '600 18px system-ui'
    ctx.fillText(subject.toUpperCase(), 65, 70)
    ctx.font = '700 44px system-ui'
    ctx.fillStyle = ink
    const titleLines = wrap(ctx, lesson.title, 870)
    titleLines.forEach((line, i) => ctx.fillText(line, 65, 132 + i * 52))
    const start = 155 + titleLines.length * 52
    const footer = h - 130
    let size = 39
    let lines: string[] = []
    do {
      ctx.font = `500 ${size}px system-ui`
      lines = wrap(ctx, text.trim() || 'Add text to preview your card.', 850)
      if (lines.length * size * 1.3 <= footer - start - 20) break
      size--
    } while (size >= 20)
    ctx.font = `500 ${size}px system-ui`
    ctx.fillStyle = muted
    lines.forEach((line, i) => ctx.fillText(line, 65, start + i * size * 1.3))
    ctx.strokeStyle = dark ? '#526054' : '#d4d1c9'
    ctx.beginPath()
    ctx.moveTo(65, footer)
    ctx.lineTo(935, footer)
    ctx.stroke()
    const author = showName ? name.trim() : ''
    if (author) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(90, footer + 53, 24, 0, Math.PI * 2)
      ctx.clip()
      if (image) {
        const side = Math.min(image.width, image.height)
        ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 66, footer + 29, 48, 48)
      } else {
        ctx.fillStyle = dark ? '#405749' : '#e6dbca'
        ctx.fillRect(66, footer + 29, 48, 48)
        ctx.fillStyle = ink
        ctx.font = '700 16px system-ui'
        const initials = author.split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase()
        ctx.fillText(initials, 90 - ctx.measureText(initials).width / 2, footer + 43)
      }
      ctx.restore()
      ctx.fillStyle = muted
      ctx.font = '600 12px system-ui'
      ctx.fillText('SHARED BY', 127, footer + 29)
      ctx.font = '700 22px system-ui'
      ctx.fillStyle = ink
      ctx.fillText(author, 127, footer + 48, 320)
    }
    ctx.globalAlpha = .7
    ctx.font = '700 24px system-ui'
    ctx.fillStyle = muted
    const brand = 'StackUnfold'
    const brandWidth = ctx.measureText(brand).width
    ctx.fillText(brand, 935 - brandWidth, footer + 40)
    if (logo) ctx.drawImage(logo, 935 - brandWidth - 45, footer + 38, 38, 28)
    ctx.globalAlpha = 1
  }, [text, format, dark, name, showName, image, logo, lesson.title, subject])

  const url = new URL(lessonLink(lesson, draft.section), location.href).href
  const caption = `${text.trim()}\n\n${lesson.title} · StackUnfold\n${url}`

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(caption)
      setStatus('Caption and lesson link copied.')
    } catch {
      setStatus('Select and copy the caption below.')
    }
  }
  async function copyImage() {
    try {
      const blob = await new Promise<Blob>((resolve, reject) => canvas.current?.toBlob(value => value ? resolve(value) : reject(), 'image/png'))
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      setStatus('Image copied.')
    } catch {
      setStatus('Use Download PNG to save the image.')
    }
  }
  function download() {
    const link = document.createElement('a')
    link.download = 'stackunfold-share.png'
    link.href = canvas.current!.toDataURL('image/png')
    link.click()
  }

  return <dialog ref={dialog} className="share-studio" aria-labelledby="share-studio-title" onClose={onClose}>
    <header className="share-studio-head">
      <div><p className="share-kicker">{draft.label}</p><h2 id="share-studio-title">Share preview</h2></div>
      <button type="button" className="lesson-pill" onClick={() => dialog.current?.close()}>Close</button>
    </header>
    <div className="share-studio-layout">
      <div className="share-preview">
        <div className="share-options" role="group" aria-label="Card format">
          {(Object.keys(formats) as Format[]).map(item =>
            <button type="button" key={item} aria-pressed={format === item} onClick={() => setFormat(item)}>{item}</button>)}
        </div>
        <div className="share-canvas"><canvas ref={canvas} aria-label="Share card preview" /></div>
        <p className="share-dimensions">{formats[format][0]} × {formats[format][1]} px</p>
      </div>
      <div className="share-controls">
        <label>Card text<textarea value={text} maxLength={220} onChange={event => setText(event.target.value)} rows={5} /></label>
        <p className="share-hint">{text.length} / 220 characters</p>
        <fieldset><legend>Card style</legend><div className="share-options">
          <button type="button" aria-pressed={!dark} onClick={() => setDark(false)}>Paper</button>
          <button type="button" aria-pressed={dark} onClick={() => setDark(true)}>Ink</button>
        </div></fieldset>
        <label className="share-check"><input type="checkbox" checked={showName} onChange={event => setShowName(event.target.checked)} /> Include my name</label>
        {showName && <><label>Display name<input value={name} maxLength={28} onChange={event => setName(event.target.value)} placeholder="Your name" /></label>
          <label>Profile photo <input type="file" accept="image/*" onChange={event => {
            const file = event.target.files?.[0]
            if (!file) return
            if (!file.type.startsWith('image/') || file.size > 5_000_000) { setStatus('Choose an image under 5 MB.'); return }
            const reader = new FileReader()
            reader.onload = () => { if (typeof reader.result === 'string') setPhoto(reader.result) }
            reader.readAsDataURL(file)
          }} /></label>
          {photo && <button type="button" onClick={() => setPhoto(undefined)}>Remove photo</button>}
        </>}
        <div className="share-actions">
          <button type="button" onClick={copyCaption}>Copy caption &amp; link</button>
          <button type="button" onClick={copyImage}>Copy image</button>
          <button type="button" className="share-primary" onClick={download} disabled={!text.trim()}>Download PNG</button>
        </div>
        <p className="share-hint" role="status">{status}</p>
        <label>Caption and lesson link<textarea readOnly value={caption} rows={4} onFocus={event => event.target.select()} /></label>
      </div>
    </div>
  </dialog>
}
