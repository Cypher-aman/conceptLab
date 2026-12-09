import { useEffect, useRef, useState } from 'react'
import { lessonLink, type Concept } from '../curriculum'
import './share.css'

export type ShareDraft = { text: string; section?: string; label: string; url?: string; badge?: string; visual?: { from: string; to: string; relation: string } }
type Props = { lesson: Concept; subject: string; draft: ShareDraft; onClose: () => void }
const formats = {
  'Instagram post': [1080, 1080],
  'Instagram story': [1080, 1920],
  LinkedIn: [1200, 627],
  X: [1200, 675],
  'Open Graph': [1200, 630],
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
  const [panel, setPanel] = useState<'content' | 'style' | 'identity' | 'export'>('content')
  const [text, setText] = useState(draft.text)
  const [format, setFormat] = useState<Format>('LinkedIn')
  const [theme, setTheme] = useState<'paper' | 'night' | 'signal' | 'press'>('paper')
  const [accent, setAccent] = useState('#a35a00')
  const [mode, setMode] = useState<'highlight' | 'section' | 'lesson'>(draft.label === 'Selected text' ? 'highlight' : draft.section ? 'section' : 'lesson')
  const [section, setSection] = useState(draft.section ?? lesson.sections[0]?.id ?? '')
  const [fontSize, setFontSize] = useState(1)
  const [padding, setPadding] = useState(65)
  const [alignment, setAlignment] = useState<'left' | 'center'>('left')
  const [quote, setQuote] = useState(true)
  const [tag, setTag] = useState(true)
  const [meta, setMeta] = useState(true)
  const [outline, setOutline] = useState(true)
  const [grain, setGrain] = useState(false)
  const [grid, setGrid] = useState(false)
  const [corner, setCorner] = useState<'left' | 'right'>('right')
  const [presence, setPresence] = useState(.7)
  const [showUrl, setShowUrl] = useState(false)
  const [resolution, setResolution] = useState(1)
  const [handle, setHandle] = useState('')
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
    const dark = theme !== 'paper'
    const palette = { paper: '#f4f3ef', night: '#151e1a', signal: '#0a1520', press: '#171310' }
    const ink = dark ? '#f2efe9' : '#121214'
    const muted = dark ? '#b8b7b9' : '#62626a'
    ctx.fillStyle = palette[theme]
    ctx.fillRect(0, 0, 1000, h)
    if (grid) {
      ctx.strokeStyle = dark ? '#ffffff12' : '#00000012'
      for (let x = 0; x < 1000; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke() }
      for (let y = 0; y < h; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1000, y); ctx.stroke() }
    }
    if (grain) {
      ctx.fillStyle = dark ? '#ffffff12' : '#00000010'
      for (let i = 0; i < 3200; i++) ctx.fillRect((i * 89) % 1000, (i * 151) % h, 1, 1)
    }
    if (outline) { ctx.strokeStyle = dark ? '#ffffff30' : '#00000025'; ctx.strokeRect(padding / 2, padding / 2, 1000 - padding, h - padding) }
    ctx.textBaseline = 'top'
    ctx.fillStyle = muted
    ctx.font = '600 18px system-ui'
    ctx.fillText(subject.toUpperCase(), padding, 70)
    ctx.textAlign = alignment
    const textX = alignment === 'center' ? 500 : padding
    ctx.font = '700 44px system-ui'
    ctx.fillStyle = ink
    const titleLines = wrap(ctx, lesson.title, 1000 - padding * 2)
    titleLines.forEach((line, i) => ctx.fillText(line, textX, 132 + i * 52))
    const titleEnd = 132 + titleLines.length * 52
    const showQuote = quote && mode === 'highlight'
    const quoteY = titleEnd + 17
    let start = titleEnd + (showQuote ? 75 : 24)
    if (draft.visual) {
      const y = titleEnd + 28
      const nodeWidth = (1000 - padding * 2 - 100) / 2
      ctx.textAlign = 'left'
      ctx.fillStyle = dark ? '#ffffff12' : '#00000009'
      ctx.fillRect(padding, y, nodeWidth, 70)
      ctx.fillRect(padding + nodeWidth + 100, y, nodeWidth, 70)
      ctx.strokeStyle = accent
      ctx.beginPath(); ctx.moveTo(padding + nodeWidth, y + 35); ctx.lineTo(padding + nodeWidth + 100, y + 35); ctx.stroke()
      ctx.fillStyle = muted; ctx.font = '600 13px system-ui'
      ctx.fillText(draft.visual.relation.toUpperCase(), padding + nodeWidth + 8, y + 13, 84)
      ctx.fillStyle = ink; ctx.font = '700 20px system-ui'
      ctx.fillText(draft.visual.from, padding + 14, y + 25, nodeWidth - 28)
      ctx.fillText(draft.visual.to, padding + nodeWidth + 114, y + 25, nodeWidth - 28)
      ctx.textAlign = alignment
      start = y + 90
    }
    const footer = h - 130
    let size = Math.round(39 * fontSize)
    let lines: string[] = []
    do {
      ctx.font = `500 ${size}px system-ui`
      lines = wrap(ctx, text.trim() || 'Add text to preview your card.', 1000 - padding * 2)
      if (lines.length * size * 1.3 <= footer - start - 20) break
      size--
    } while (size >= 20)
    ctx.font = `500 ${size}px system-ui`
    ctx.fillStyle = muted
    lines.forEach((line, i) => ctx.fillText(line, textX, start + i * size * 1.3))
    if (showQuote) { ctx.fillStyle = accent; ctx.font = '700 50px Georgia'; ctx.fillText('“', textX, quoteY) }
    if (tag) { ctx.fillStyle = accent; ctx.font = '600 14px system-ui'; ctx.fillText((draft.badge ?? mode).toUpperCase(), textX, 112) }
    if (meta) { ctx.fillStyle = muted; ctx.font = '500 13px system-ui'; ctx.fillText(lesson.title, textX, footer - 20) }
    ctx.textAlign = 'left'
    ctx.strokeStyle = dark ? '#526054' : '#d4d1c9'
    ctx.beginPath()
    ctx.moveTo(65, footer)
    ctx.lineTo(935, footer)
    ctx.stroke()
    const author = showName ? name.trim() : ''
    const authorLeft = corner === 'left' ? 570 : 65
    if (author) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(authorLeft + 25, footer + 53, 24, 0, Math.PI * 2)
      ctx.clip()
      if (image) {
        const side = Math.min(image.width, image.height)
        ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, authorLeft + 1, footer + 29, 48, 48)
      } else {
        ctx.fillStyle = dark ? '#405749' : '#e6dbca'
        ctx.fillRect(authorLeft + 1, footer + 29, 48, 48)
        ctx.fillStyle = ink
        ctx.font = '700 16px system-ui'
        const initials = author.split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase()
        ctx.fillText(initials, authorLeft + 25 - ctx.measureText(initials).width / 2, footer + 43)
      }
      ctx.restore()
      ctx.fillStyle = muted
      ctx.font = '600 12px system-ui'
      ctx.fillText('SHARED BY', authorLeft + 62, footer + 29)
      ctx.font = '700 22px system-ui'
      ctx.fillStyle = ink
      ctx.fillText(author, authorLeft + 62, footer + 48, 320)
    }
    ctx.globalAlpha = presence
    ctx.font = '700 24px system-ui'
    ctx.fillStyle = muted
    const brand = 'StackUnfold'
    const brandWidth = ctx.measureText(brand).width
    const brandX = corner === 'right' ? 935 - brandWidth : 65
    ctx.fillText(brand, brandX, footer + 40)
    if (logo) ctx.drawImage(logo, corner === 'right' ? brandX - 45 : brandX + brandWidth + 7, footer + 38, 38, 28)
    if (showUrl) { ctx.font = '500 12px system-ui'; ctx.fillText(location.host, brandX, footer + 70) }
    if (author && handle) { ctx.font = '500 14px system-ui'; ctx.fillText(handle, authorLeft + 62, footer + 72, 300) }
    ctx.globalAlpha = 1
  }, [text, format, theme, accent, fontSize, padding, alignment, quote, tag, meta, outline, grain, grid, corner, presence, showUrl, handle, mode, name, showName, image, logo, lesson.title, subject, draft.badge, draft.visual])

  const baseUrl = new URL(lessonLink(lesson, mode === 'lesson' ? undefined : section), location.href).href
  const url = draft.url ? new URL(draft.url, location.href).href : mode === 'highlight' && draft.label === 'Selected text' && section === draft.section
    ? baseUrl + ':~:text=' + encodeURIComponent(draft.text.slice(0, 90)) : baseUrl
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
    const original = canvas.current!
    const output = document.createElement('canvas')
    output.width = original.width * resolution
    output.height = original.height * resolution
    output.getContext('2d')!.drawImage(original, 0, 0, output.width, output.height)
    link.href = output.toDataURL('image/png')
    link.click()
  }

  return <dialog ref={dialog} className="share-studio" aria-labelledby="share-studio-title" onClose={onClose}>
    <header className="share-studio-head">
      <div><p className="share-kicker">{draft.label}</p><h2 id="share-studio-title">Share preview</h2></div>
      <button type="button" className="lesson-pill" onClick={() => dialog.current?.close()}>Close</button>
    </header>
    <div className="share-studio-layout">
      <div className="share-preview">
        <fieldset className="share-format"><legend>Format</legend>
          <div className="share-format-list">
            {(Object.keys(formats) as Format[]).map(item => (
              <label key={item} className="share-format-choice">
                <input type="radio" name="share-format" value={item} checked={format === item} onChange={() => setFormat(item)} />
                <span>{item}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="share-canvas"><canvas ref={canvas} aria-label="Share card preview" /></div>
        <div className="share-preview-footer">
          <p className="share-dimensions">{formats[format][0]} × {formats[format][1]} px · {resolution}× export</p>
          <button type="button" className="share-download" onClick={download} disabled={!text.trim()}>Download PNG ↓</button>
        </div>
      </div>
      <div className="share-control-area">
        <div className="share-tabs" role="group" aria-label="Share settings">
          {(['content', 'style', 'identity', 'export'] as const).map(item => (
            <button type="button" key={item} aria-pressed={panel === item} onClick={() => setPanel(item)}>
              {item === 'identity' ? 'Attribution' : item[0].toUpperCase() + item.slice(1)}
            </button>
          ))}
        </div>
        <div className="share-controls" hidden={panel !== 'content'}>
        {!draft.badge && <fieldset className="share-source"><legend>Share</legend>
          <div className="share-source-list">
            {(['highlight', 'section', 'lesson'] as const).map(item => (
              <label key={item}>
                <input type="radio" name="share-mode" value={item} checked={mode === item} onChange={() => {
                  setMode(item)
                  if (item === 'lesson') setText(lesson.summary)
                  else if (item === 'highlight') setText(draft.label === 'Selected text' ? draft.text : lesson.sections.find(s => s.id === section)?.summary ?? '')
                  else setText(document.getElementById(section)?.querySelector('.prose p')?.textContent?.trim() ?? lesson.sections.find(s => s.id === section)?.summary ?? '')
                }} />
                <span>{item === 'highlight' ? 'Highlight' : item === 'section' ? 'Section' : 'Lesson'}</span>
              </label>
            ))}
          </div>
        </fieldset>}
        {!draft.badge && mode !== 'lesson' && <label>Section<select value={section} onChange={event => {
          const id = event.target.value
          setSection(id)
          setText(document.getElementById(id)?.querySelector('.prose p')?.textContent?.trim() ?? lesson.sections.find(s => s.id === id)?.summary ?? '')
        }}>{lesson.sections.map(item => <option value={item.id} key={item.id}>{item.title}</option>)}</select></label>}
        <label>Card text<textarea value={text} maxLength={1500} onChange={event => setText(event.target.value)} rows={5} /></label>
        <div className="share-options"><button type="button" onClick={() => setText(value => value.length > 220 ? value.slice(0, 217).trimEnd() + '…' : value)}>Trim to 220</button>
          {!draft.badge && <button type="button" onClick={() => setText(mode === 'lesson' ? lesson.summary : lesson.sections.find(s => s.id === section)?.summary ?? lesson.summary)}>Use key line</button>}</div>
        <p className="share-hint">{text.length} characters</p>
        </div>
        <div className="share-controls" hidden={panel !== 'style'}>
        <fieldset className="share-themes"><legend>Card theme</legend>
          <div className="share-theme-list">
            {(['paper', 'night', 'signal', 'press'] as const).map(item => (
              <label key={item}>
                <input type="radio" name="share-theme" value={item} checked={theme === item} onChange={() => setTheme(item)} />
                <span className={`share-theme-swatch share-theme-${item}`} aria-hidden="true" />
                <span>{item[0].toUpperCase() + item.slice(1)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label>Accent<input type="color" value={accent} onChange={event => setAccent(event.target.value)} /></label>
        <fieldset><legend>Typography and layout</legend>
          <label>Text size <input type="range" min=".7" max="1.35" step=".05" value={fontSize} onChange={event => setFontSize(Number(event.target.value))} /></label>
          <label>Margin <input type="range" min="40" max="120" step="2" value={padding} onChange={event => setPadding(Number(event.target.value))} /></label>
          <fieldset className="share-alignment"><legend>Text alignment</legend>
            <div className="share-source-list">
              {(['left', 'center'] as const).map(item => <label key={item}><input type="radio" name="share-alignment" checked={alignment === item} onChange={() => setAlignment(item)} /><span>{item === 'left' ? 'Left' : 'Center'}</span></label>)}
            </div>
          </fieldset>
          {([['Quote mark', quote, setQuote], ['Section tag', tag, setTag], ['Meta strip', meta, setMeta], ['Outline', outline, setOutline], ['Grain', grain, setGrain], ['Grid', grid, setGrid]] as const).map(([label, value, change]) =>
            <label className="share-check" key={label}><input type="checkbox" checked={value} onChange={event => change(event.target.checked)} />{label}</label>)}
        </fieldset>
        </div>
        <div className="share-controls" hidden={panel !== 'identity'}>
        <label className="share-check"><input type="checkbox" checked={showName} onChange={event => setShowName(event.target.checked)} /> Include my name</label>
        {showName && <><label>Display name<input value={name} maxLength={28} onChange={event => setName(event.target.value)} placeholder="Your name" /></label>
          <label>Handle<input value={handle} maxLength={35} onChange={event => setHandle(event.target.value)} placeholder="@handle" /></label>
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
        </div>
        <div className="share-controls" hidden={panel !== 'export'}>
        <fieldset><legend>StackUnfold mark</legend>
          <label>Position<select value={corner} onChange={event => setCorner(event.target.value as 'left' | 'right')}><option value="right">Bottom right</option><option value="left">Bottom left</option></select></label>
          <label>Presence <input type="range" min=".2" max="1" step=".05" value={presence} onChange={event => setPresence(Number(event.target.value))} /></label>
          <label className="share-check"><input type="checkbox" checked={showUrl} onChange={event => setShowUrl(event.target.checked)} /> Show site</label>
        </fieldset>
        <label>Export resolution<select value={resolution} onChange={event => setResolution(Number(event.target.value))}><option value="1">1×</option><option value="2">2×</option><option value="3">3×</option></select></label>
        <div className="share-actions">
          <button type="button" onClick={copyCaption}>Copy caption &amp; link</button>
          <button type="button" onClick={async () => {
            try { await navigator.clipboard.writeText(url); setStatus('Lesson link copied.') }
            catch { setStatus('Copy the link from the caption below.') }
          }}>Copy link</button>
          <button type="button" onClick={copyImage}>Copy image</button>
          <button type="button" onClick={async () => {
            try {
              if (!navigator.share) { setStatus('Sharing is unavailable. Download the PNG instead.'); return }
              const blob = await new Promise<Blob>((resolve, reject) => canvas.current?.toBlob(value => value ? resolve(value) : reject(), 'image/png'))
              const file = new File([blob], 'stackunfold.png', { type: 'image/png' })
              if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: lesson.title, text: caption })
              else await navigator.share({ title: lesson.title, text: text.trim(), url })
            } catch { setStatus('Share cancelled or unavailable.') }
          }}>Share</button>
        </div>
        <div className="share-options">
          <button type="button" onClick={() => {
            const themes = ['paper', 'night', 'signal', 'press'] as const
            setTheme(themes[Math.floor(Math.random() * themes.length)])
            setAlignment(Math.random() < .5 ? 'left' : 'center')
            setGrid(Math.random() < .5)
          }}>Shuffle</button>
          <button type="button" onClick={() => {
            setTheme('paper'); setAccent('#a35a00'); setFontSize(1); setPadding(65); setAlignment('left')
            setQuote(true); setTag(true); setMeta(true); setOutline(true); setGrain(false); setGrid(false)
            setCorner('right'); setPresence(.7); setShowUrl(false); setResolution(1)
          }}>Reset design</button>
        </div>
        <p className="share-hint" role="status">{status}</p>
        <label>Caption and lesson link<textarea readOnly value={caption} rows={3} onFocus={event => event.target.select()} /></label>
        </div>
      </div>
    </div>
  </dialog>
}
