import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc

type PdfIframeRuntimeProps = {
  fileName: string
  fileData: Uint8Array
  mobile: boolean
  hostDocument: Document
}

type Point = { x: number; y: number }
type Mask = { id: number; points: Point[] }

const icon = (name: string) => <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{name}</span>

function pointsToSvg(points: Point[]) {
  return points.map((point) => `${point.x * 100},${point.y * 100}`).join(' ')
}

export function PdfIframeRuntime({ fileData, mobile, hostDocument }: PdfIframeRuntimeProps) {
  const [numPages, setNumPages] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [deletedPages, setDeletedPages] = useState<Set<number>>(new Set())
  const [scale, setScale] = useState(1)
  const [lassoEnabled, setLassoEnabled] = useState(true)
  const [masks, setMasks] = useState<Mask[]>([])
  const [draft, setDraft] = useState<Point[]>([])
  const [drawing, setDrawing] = useState(false)
  const [pageWidth, setPageWidth] = useState(mobile ? 358 : 680)
  const [pdfError, setPdfError] = useState('')
  const pageRef = useRef<HTMLDivElement>(null)

  const activePages = useMemo(
    () => Array.from({ length: numPages }, (_, index) => index + 1).filter((page) => !deletedPages.has(page)),
    [deletedPages, numPages],
  )

  useEffect(() => {
    const page = pageRef.current
    if (!page) return
    const observer = new ResizeObserver(([entry]) => setPageWidth(Math.max(280, Math.min(680, entry.contentRect.width))))
    observer.observe(page)
    return () => observer.disconnect()
  }, [mobile, numPages])

  useEffect(() => {
    const toggleLasso = () => setLassoEnabled((value) => !value)
    const undo = () => setMasks((value) => value.slice(0, -1))
    const zoomIn = () => setScale((value) => Math.min(1.5, value + 0.1))
    const zoomOut = () => setScale((value) => Math.max(0.7, value - 0.1))
    const toggleThumbnails = () => {
      const rail = hostDocument.getElementById('thumbnail-rail')
      if (!rail) return
      if (rail.hasAttribute('hidden')) rail.removeAttribute('hidden')
      else rail.setAttribute('hidden', '')
    }
    hostDocument.addEventListener('pdf:toggle-lasso', toggleLasso)
    hostDocument.addEventListener('pdf:undo', undo)
    hostDocument.addEventListener('pdf:zoom-in', zoomIn)
    hostDocument.addEventListener('pdf:zoom-out', zoomOut)
    hostDocument.addEventListener('pdf:toggle-thumbnails', toggleThumbnails)
    return () => {
      hostDocument.removeEventListener('pdf:toggle-lasso', toggleLasso)
      hostDocument.removeEventListener('pdf:undo', undo)
      hostDocument.removeEventListener('pdf:zoom-in', zoomIn)
      hostDocument.removeEventListener('pdf:zoom-out', zoomOut)
      hostDocument.removeEventListener('pdf:toggle-thumbnails', toggleThumbnails)
    }
  }, [hostDocument])

  useEffect(() => {
    const counter = hostDocument.getElementById('page-counter')
    if (counter) counter.textContent = `Pág. ${Math.max(1, activePages.indexOf(currentPage) + 1)} / ${activePages.length}`
    const zoom = hostDocument.getElementById('zoom-label')
    if (zoom) zoom.textContent = `${Math.round(scale * 100)}%`
    hostDocument.getElementById('tool-lasso-eraser')?.setAttribute('aria-pressed', String(lassoEnabled))
  }, [activePages, currentPage, hostDocument, lassoEnabled, scale])

  const deletePage = (page: number) => {
    setDeletedPages((previous) => {
      const next = new Set(previous)
      if (next.has(page)) next.delete(page)
      else if (activePages.length > 1) next.add(page)
      return next
    })
    if (!deletedPages.has(page) && page === currentPage) setCurrentPage(activePages.find((candidate) => candidate !== page) ?? page)
  }

  const pointFromEvent = (event: ReactPointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height }
  }

  const startLasso = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!lassoEnabled) return
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrawing(true)
    setDraft([pointFromEvent(event)])
  }

  const moveLasso = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!drawing) return
    const point = pointFromEvent(event)
    setDraft((value) => [...value, point])
  }

  const finishLasso = () => {
    if (!drawing) return
    setDrawing(false)
    if (draft.length >= 3) setMasks((value) => [...value, { id: Date.now(), points: draft }])
    setDraft([])
  }

  const pageClass = 'relative bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl md:p-section pdf-sheet-shadow select-none lasso-cursor overflow-hidden'
  const thumbClass = 'thumb-item relative group shrink-0'

  return (
    <Document
      file={{ data: fileData }}
      onLoadSuccess={({ numPages: loadedPages }) => { setPdfError(''); setNumPages(loadedPages) }}
      onLoadError={(error) => setPdfError(error.message || 'No se pudo leer el PDF.')}
      loading={<div className="flex min-h-[360px] items-center justify-center text-light-on-surface-variant">Abriendo PDF…</div>}
      error={<div className="flex min-h-[360px] flex-col items-center justify-center gap-gutter-sm text-center text-light-error"><span className="material-symbols-outlined text-[32px]" aria-hidden="true">error</span><strong>No se pudo abrir este PDF</strong><span>{pdfError || 'El archivo puede estar dañado o protegido.'}</span></div>}
    >
      <div className="flex-1 flex flex-col md:flex-row">
      <aside id="thumbnail-rail" aria-label="Miniaturas de páginas" className="w-full md:w-44 shrink-0 bg-light-surface-container-low border-b md:border-b-0 md:border-r border-light-outline-variant p-gutter-md flex md:flex-col items-center gap-gutter-md overflow-x-auto md:overflow-y-auto">
        {Array.from({ length: numPages }, (_, index) => index + 1).map((page) => {
          const deleted = deletedPages.has(page)
          return (
            <div className={`${thumbClass} ${deleted ? 'opacity-50 grayscale' : ''}`} data-page={page} key={page}>
              <button type="button" aria-label={`Ir a página ${page}`} onClick={() => !deleted && setCurrentPage(page)} className="thumb-btn flex flex-col items-center gap-gutter-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded">
                <div className={`thumb-box relative overflow-hidden w-14 h-20 rounded-sm bg-light-surface-container-lowest border-2 ${page === currentPage ? 'border-light-primary' : 'border-light-outline-variant'} p-gutter-xs flex flex-col gap-1`}>
                  <Page pageNumber={page} width={48} renderTextLayer={false} renderAnnotationLayer={false} />
                </div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">{page}</span>
              </button>
              <button type="button" aria-label={deleted ? `Restaurar página ${page}` : `Eliminar página ${page}`} onClick={() => deletePage(page)} className="delete-thumb-btn absolute -top-2 -right-2 z-10 w-6 h-6 rounded-full flex items-center justify-center bg-light-surface-container-lowest border border-light-outline-variant text-light-error opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-state-change ease-state-change">
                {icon(deleted ? 'restore' : 'delete')}
              </button>
            </div>
          )
        })}
      </aside>
      <main className="flex-1 min-w-0 bg-light-surface-container p-gutter-lg md:p-section flex justify-center overflow-auto">
        <section aria-label="Visor de documento PDF" id="pdf-stage" className="w-full max-w-[720px] transition-transform duration-state-change ease-state-change origin-top">
          <div id="pdf-page" ref={pageRef} className={pageClass} style={{ position: 'relative' }}>
            <button type="button" aria-label="Eliminar página actual" onClick={() => deletePage(currentPage)} className="absolute top-gutter-md right-gutter-md z-20 inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-error opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-state-change ease-state-change hover:bg-light-error-container hover:text-light-on-error-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-error">
              {icon('delete')}
            </button>
            {numPages > 0 && <Page pageNumber={currentPage} width={pageWidth} scale={scale} renderTextLayer={false} renderAnnotationLayer={false} />}
            <svg className="absolute inset-0 z-10 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="Capa local del borrado por lazo" onPointerDown={startLasso} onPointerMove={moveLasso} onPointerUp={finishLasso} onPointerCancel={finishLasso} style={{ pointerEvents: lassoEnabled ? 'auto' : 'none', cursor: lassoEnabled ? 'crosshair' : 'default' }}>
              {masks.map((mask) => <polygon key={mask.id} points={pointsToSvg(mask.points)} fill="#fffbfe" stroke="#903f00" strokeWidth=".35" strokeDasharray="1.5 1" />)}
              {drawing && draft.length > 1 && <polyline points={pointsToSvg(draft)} fill="rgba(180,83,9,.08)" stroke="#903f00" strokeWidth=".35" strokeDasharray="1.5 1" />}
            </svg>
          </div>
        </section>
      </main>
      </div>
    </Document>
  )
}
