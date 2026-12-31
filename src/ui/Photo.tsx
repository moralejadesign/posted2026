import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react'
import type { Copy } from '../copy/types'
import { cropPhoto, MOST_ZOOM, settle, type Crop, type Source } from '../keep/photo'
import { PROFILES } from '../keep/profile'
import type { Network } from '../story/schema'
import { pickPhoto } from './bring'

type Props = { network: Network; handle: string | null; photo: string | null; source: Source | null; crop: Crop; ui: Copy['ui']; failed: boolean; onFile: (file: Blob) => void; onHandle: (handle: string) => void; onCrop: (crop: Crop, photo: string) => void; onHold: (held: boolean) => void }

const SMALL = 320

type Asking = 'idle' | 'finding' | 'getting' | 'bad' | 'failed'

const FromProfile = ({ network, handle: known, ui: { studio: { profile } }, onFile, onHandle }: Pick<Props, 'network' | 'handle' | 'ui' | 'onFile' | 'onHandle'>) => {
  const [asking, setAsking] = useState<Asking>(known ? 'finding' : 'idle')
  const { handleFrom, photo: photoOf, address } = PROFILES[network]
  const job = useRef<AbortController | null>(null)
  const ask = async (text: string, unasked = false) => {
    const handle = handleFrom(text)
    if (!handle) return setAsking(text.trim() ? 'bad' : 'idle')
    job.current?.abort()
    const mine = new AbortController()
    job.current = mine
    setAsking(unasked ? 'finding' : 'getting')
    try {
      const photo = await photoOf(handle, mine.signal)
      if (mine.signal.aborted) return
      setAsking('idle')
      onHandle(handle)
      onFile(photo)
    } catch {
      if (!mine.signal.aborted) setAsking(unasked ? 'idle' : 'failed')
    }
  }

  useEffect(() => {
    if (known) void ask(known, true)
    return () => job.current?.abort()
  }, [known])

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void ask(String(new FormData(event.currentTarget).get('profile') ?? ''))
  }

  const service = <a href="https://unavatar.io" target="_blank" rel="noopener noreferrer">{profile.note}</a>

  if (asking === 'finding') {
    return (
      <div className="finding">
        <p role="status">{profile.finding}</p>
        <p className="small">{service}</p>
      </div>
    )
  }

  return (
    <form className="profile" onSubmit={submit}>
      <label>
        <span>{profile.label}</span>
        <input
          type="text"
          name="profile"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={profile.example}
          defaultValue={known ? address(known) : ''}
          onPaste={(event) => {
            const text = event.clipboardData.getData('text')
            if (handleFrom(text)) void ask(text)
          }}
        />
      </label>
      <button type="submit" className="text" disabled={asking === 'getting'}>{asking === 'getting' ? profile.getting : profile.get}</button>
      <p className="small" role="status">
        {asking === 'bad' || asking === 'failed' ? profile[asking] : service}
      </p>
    </form>
  )
}

export const Photo = ({ network, handle, photo, source, crop, ui, failed, onFile, onHandle, onCrop, onHold }: Props) => {
  const { studio, problems } = ui
  const grip = useRef<{ x: number; y: number; crop: Crop } | null>(null)
  const [dragging, setDragging] = useState(false)

  const change = (next: Crop) => source && onCrop(settle(source, next), cropPhoto(source, next, network === 'x'))
  const choose = async () => {
    const file = await pickPhoto()
    if (file) onFile(file)
  }

  const grab = (event: PointerEvent<HTMLButtonElement>) => {
    if (!source) return
    event.currentTarget.setPointerCapture(event.pointerId)
    grip.current = { x: event.clientX, y: event.clientY, crop }
    onHold(true)
  }
  const drag = (event: PointerEvent<HTMLButtonElement>) => {
    if (!source || !grip.current) return
    const { x, y, crop: from } = grip.current
    const { side } = settle(source, from)
    const scale = side / event.currentTarget.clientWidth
    if (Math.hypot(event.clientX - x, event.clientY - y) > 4) setDragging(true)
    change({ ...from, x: from.x - ((event.clientX - x) * scale) / source.width, y: from.y - ((event.clientY - y) * scale) / source.height })
  }
  const release = () => {
    grip.current = null
    onHold(false)
  }

  return (
    <div className="photo">
      <button
        type="button"
        className="face"
        data-movable={source !== null}
        aria-label={photo ? studio.changePhoto : studio.photo}
        onPointerDown={grab}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
        onClick={() => (dragging ? setDragging(false) : void choose())}
      >
        {photo ? <img src={photo} alt="" draggable={false} /> : <span aria-hidden="true">+</span>}
      </button>
      <div>
        <button type="button" className="text" onClick={() => void choose()}>{photo ? studio.changePhoto : studio.photo}</button>
        {source && (
          <input type="range" min={1} max={MOST_ZOOM} step={0.01} value={crop.zoom} style={{ ['--at' as string]: `${((crop.zoom - 1) / (MOST_ZOOM - 1)) * 100}%` }} aria-label={studio.zoom} onChange={(event) => change({ ...crop, zoom: Number(event.target.value) })} />
        )}
        {source && Math.min(source.width, source.height) < SMALL && <p className="small">{studio.photoSmall}</p>}
        {!photo && <FromProfile network={network} handle={handle} ui={ui} onFile={onFile} onHandle={onHandle} />}
        {failed && <p className="small" role="alert">{problems.photo.title}. {problems.photo.fix}</p>}
      </div>
    </div>
  )
}
