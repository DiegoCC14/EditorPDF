import { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import type { SyntheticEvent } from 'react'
import { PdfIframeRuntime } from '../features/pdf/PdfIframeRuntime'

const screenPaths = {
  viewer: '/screens/pdf-viewer/VisorPDF.html',
  upload: '/screens/pdf-upload/SubirPDF.html',
  'viewer-mobile': '/screens/pdf-viewer-mobile/VisorPDFMovil.html',
  'upload-mobile': '/screens/pdf-upload-mobile/SubirPDFMovil.html',
} as const

const initialPaths = {
  viewer: screenPaths.upload,
  upload: screenPaths.upload,
  'viewer-mobile': screenPaths['upload-mobile'],
  'upload-mobile': screenPaths['upload-mobile'],
} as const

type ScreenId = keyof typeof screenPaths
type PdfPayload = { name: string; data: Uint8Array }

function getScreenId(): ScreenId {
  const requested = new URLSearchParams(window.location.search).get('screen')
  return requested && requested in screenPaths ? (requested as ScreenId) : 'viewer'
}

function dispatch(hostDocument: Document, name: string) {
  hostDocument.dispatchEvent(new Event(name))
}

export default function App() {
  const screenId = getScreenId()
  const mobile = screenId.endsWith('-mobile')
  const [src, setSrc] = useState<string>(initialPaths[screenId])
  const [fileName, setFileName] = useState('')
  const rootRef = useRef<Root | null>(null)
  const fileRef = useRef<PdfPayload | null>(null)

  useEffect(() => {
    const handleMessage = (event: MessageEvent<{ type?: string; name?: string; bytes?: ArrayBuffer; file?: File }>) => {
      if (event.data?.type === 'stitch-pdf-download' && event.data.bytes) {
        const url = URL.createObjectURL(new Blob([event.data.bytes], { type: 'application/pdf' }))
        const link = document.createElement('a')
        link.href = url
        link.download = event.data.name || 'documento.pdf'
        document.body.appendChild(link)
        link.click()
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
        return
      }
      if (event.data?.type !== 'stitch-pdf-selected') return
      if (event.data.bytes) {
        const payload = { name: event.data.name || 'documento.pdf', data: new Uint8Array(event.data.bytes) }
        fileRef.current = payload
        setFileName(payload.name)
        setSrc(mobile ? screenPaths['viewer-mobile'] : screenPaths.viewer)
        return
      }
      if (event.data.file) {
        void event.data.file.arrayBuffer().then((buffer) => {
          const payload = { name: event.data.name || event.data.file?.name || 'documento.pdf', data: new Uint8Array(buffer) }
          fileRef.current = payload
          setFileName(payload.name)
          setSrc(mobile ? screenPaths['viewer-mobile'] : screenPaths.viewer)
        })
      }
    }
    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [mobile])

  const mountRuntime = useCallback((frame: HTMLIFrameElement) => {
    const frameDocument = frame.contentDocument
    if (!frameDocument || !fileRef.current) return
    const rail = frameDocument.getElementById('thumbnail-rail')
    const desktopWorkspace = frameDocument.querySelector('body > div > div.flex-1.flex.flex-col.md\\:flex-row') as HTMLElement | null
    const workspace = desktopWorkspace ?? rail?.parentElement
    if (!workspace || !rail) return
    rootRef.current?.unmount()
    const mountPoint = frameDocument.createElement('div')
    mountPoint.style.display = 'contents'
    if (desktopWorkspace) {
      workspace.replaceChildren(mountPoint)
    } else {
      const main = rail.nextElementSibling
      workspace.insertBefore(mountPoint, rail)
      rail.remove()
      main?.remove()
    }
    rootRef.current = createRoot(mountPoint)
    rootRef.current.render(<PdfIframeRuntime fileName={fileRef.current.name} fileData={fileRef.current.data} mobile={mobile} hostDocument={frameDocument} />)

    const bind = (id: string, eventName: string) => {
      frameDocument.getElementById(id)?.addEventListener('click', () => dispatch(frameDocument, eventName))
    }
    bind('tool-lasso-eraser', 'pdf:toggle-lasso')
    bind('btn-undo', 'pdf:undo')
    bind('zoom-in', 'pdf:zoom-in')
    bind('zoom-out', 'pdf:zoom-out')
    bind('toggle-thumbnails', 'pdf:toggle-thumbnails')
    bind('btn-download', 'pdf:download')
    frameDocument.getElementById('btn-new-pdf')?.addEventListener('click', () => {
      window.open(`${window.location.origin}/?screen=${mobile ? 'upload-mobile' : 'upload'}`, '_blank', 'noopener,noreferrer')
    })
    const title = frameDocument.querySelector('#header-doc-title, h1')
    if (title) title.textContent = fileRef.current.name
  }, [mobile])

  const handleFrameLoad = useCallback((event: SyntheticEvent<HTMLIFrameElement>) => {
    const frame = event.currentTarget
    const frameDocument = frame.contentDocument
    if (!frameDocument) return
    if (fileRef.current) mountRuntime(frame)
  }, [mountRuntime])

  useEffect(() => () => rootRef.current?.unmount(), [])

  return (
    <main className="screen-host">
      <iframe key={`${src}-${fileName || 'empty'}`} title="Visor PDF" src={src} onLoad={handleFrameLoad} />
    </main>
  )
}
