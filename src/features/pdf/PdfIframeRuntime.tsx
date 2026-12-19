import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { PDFDocument, rgb } from 'pdf-lib'
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerSrc

type PdfIframeRuntimeProps = { fileName: string; fileData: Uint8Array; mobile: boolean; hostDocument: Document }
type Point = { x: number; y: number }
type Mask = { id: number; page: number; points: Point[] }

const icon = (name: string) => <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{name}</span>
const pointsToSvg = (points: Point[]) => points.map((point) => `${point.x * 100},${point.y * 100}`).join(' ')

export function PdfIframeRuntime({ fileName, fileData, mobile, hostDocument }: PdfIframeRuntimeProps) {
  const originalBytes = useMemo(() => new Uint8Array(fileData), [fileData])
  const [numPages, setNumPages] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [deletedPages, setDeletedPages] = useState<Set<number>>(new Set())
  const [scale, setScale] = useState(1)
  const [lassoEnabled, setLassoEnabled] = useState(true)
  const [masks, setMasks] = useState<Mask[]>([])
  const [draft, setDraft] = useState<Point[]>([])
  const [drawing, setDrawing] = useState(false)
  const [pageWidth, setPageWidth] = useState(mobile ? 358 : 680)
  const [pageImages, setPageImages] = useState<Map<number, string>>(new Map())
  const [loading, setLoading] = useState(true)
  const [pdfError, setPdfError] = useState('')
  const pageRef = useRef<HTMLDivElement>(null)
  const pdfRef = useRef<PDFDocumentProxy | null>(null)
  const workingBytesRef = useRef<Uint8Array>(originalBytes)
  const rebuildVersionRef = useRef(0)
  const rebuildPromiseRef = useRef<Promise<void> | null>(null)

  const activePages = useMemo(() => Array.from({ length: numPages }, (_, index) => index + 1).filter((page) => !deletedPages.has(page)), [deletedPages, numPages])

  const renderPdfPages = useCallback(async (bytes: Uint8Array, pages: number[], version: number) => {
    setLoading(true)
    const loadingTask = getDocument({
      data: new Uint8Array(bytes),
      cMapUrl: '/pdfjs/cmaps/',
      cMapPacked: true,
      standardFontDataUrl: '/pdfjs/standard_fonts/',
      useSystemFonts: true,
    })
    const pdf = await loadingTask.promise
    pdfRef.current = pdf
    const renderWidth = Math.max(900, Math.min(1400, Math.round(pageWidth * 2)))
    const urls = await Promise.all(pages.map(async (_, index) => {
      const page = await pdf.getPage(index + 1)
      const baseViewport = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: renderWidth / baseViewport.width })
      const canvas = hostDocument.createElement('canvas')
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      const context = canvas.getContext('2d')
      if (!context) throw new Error('No se pudo crear el canvas del PDF.')
      await page.render({ canvasContext: context, canvas, viewport }).promise
      return canvas.toDataURL('image/png')
    }))
    if (version !== rebuildVersionRef.current) return
    setPageImages(new Map(pages.map((page, index) => [page, urls[index]])))
    setLoading(false)
  }, [hostDocument, pageWidth])

  const rebuildDocument = useCallback((removed: Set<number>, storedMasks: Mask[]) => {
    const version = rebuildVersionRef.current + 1
    rebuildVersionRef.current = version
    const operation = (async () => {
      setPdfError('')
      const pdf = await PDFDocument.load(originalBytes)
      const originalPages = pdf.getPageCount()
      const pages = Array.from({ length: originalPages }, (_, index) => index + 1).filter((page) => !removed.has(page))

      storedMasks.forEach((mask) => {
        if (mask.page < 1 || mask.page > originalPages) return
        // Las máscaras usan la numeración original del documento. Aplícalas
        // antes de borrar páginas para que su índice nunca cambie.
        const page = pdf.getPage(mask.page - 1)
        const width = page.getWidth()
        const height = page.getHeight()
        if (mask.points.length < 3) return
        const [first, ...remaining] = mask.points
        const path = [
          `M ${first.x * width} ${first.y * height}`,
          ...remaining.map((point) => `L ${point.x * width} ${point.y * height}`),
          'Z',
        ].join(' ')
        // Use the traced polygon itself; an axis-aligned bounding box erases
        // content outside the user's lasso on diagonal or curved selections.
        page.drawSvgPath(path, { x: 0, y: height, color: rgb(1, 1, 1), opacity: 1 })
      })

      for (const pageNumber of [...removed].sort((a, b) => b - a)) pdf.removePage(pageNumber - 1)

      const bytes = new Uint8Array(await pdf.save())
      if (version !== rebuildVersionRef.current) return
      workingBytesRef.current = bytes
      setNumPages(originalPages)
      await renderPdfPages(bytes, pages, version)
    })()
    rebuildPromiseRef.current = operation
    return operation
  }, [originalBytes, renderPdfPages])

  useEffect(() => {
    queueMicrotask(() => {
      void rebuildDocument(new Set(), []).catch((error: unknown) => {
        setPdfError(error instanceof Error ? error.message : 'No se pudo abrir el PDF.')
        setLoading(false)
      })
    })
    return () => { pdfRef.current?.cleanup() }
  }, [rebuildDocument])

  useEffect(() => {
    const page = pageRef.current
    if (!page) return
    const observer = new ResizeObserver(([entry]) => setPageWidth(Math.max(280, Math.min(680, entry.contentRect.width))))
    observer.observe(page)
    return () => observer.disconnect()
  }, [mobile])

  const downloadPdf = useCallback(async () => {
    await rebuildPromiseRef.current?.catch(() => undefined)
    window.parent.postMessage({ type: 'stitch-pdf-download', name: fileName || 'documento.pdf', bytes: workingBytesRef.current.buffer }, '*')
  }, [fileName])

  useEffect(() => {
    const toggleLasso = () => setLassoEnabled((value) => !value)
    const undo = () => {
      const next = masks.slice(0, -1)
      setMasks(next)
      void rebuildDocument(deletedPages, next)
    }
    const zoomIn = () => setScale((value) => Math.min(1.5, value + 0.1))
    const zoomOut = () => setScale((value) => Math.max(0.7, value - 0.1))
    const toggleThumbnails = () => hostDocument.getElementById('thumbnail-rail')?.toggleAttribute('hidden')
    hostDocument.addEventListener('pdf:toggle-lasso', toggleLasso)
    hostDocument.addEventListener('pdf:undo', undo)
    hostDocument.addEventListener('pdf:zoom-in', zoomIn)
    hostDocument.addEventListener('pdf:zoom-out', zoomOut)
    hostDocument.addEventListener('pdf:toggle-thumbnails', toggleThumbnails)
    hostDocument.addEventListener('pdf:download', downloadPdf)
    return () => {
      hostDocument.removeEventListener('pdf:toggle-lasso', toggleLasso)
      hostDocument.removeEventListener('pdf:undo', undo)
      hostDocument.removeEventListener('pdf:zoom-in', zoomIn)
      hostDocument.removeEventListener('pdf:zoom-out', zoomOut)
      hostDocument.removeEventListener('pdf:toggle-thumbnails', toggleThumbnails)
      hostDocument.removeEventListener('pdf:download', downloadPdf)
    }
  }, [deletedPages, downloadPdf, hostDocument, masks, rebuildDocument])

  useEffect(() => {
    const counter = hostDocument.getElementById('page-counter')
    if (counter) counter.textContent = `Pág. ${Math.max(1, activePages.indexOf(currentPage) + 1)} / ${activePages.length}`
    const zoom = hostDocument.getElementById('zoom-label')
    if (zoom) zoom.textContent = `${Math.round(scale * 100)}%`
    hostDocument.getElementById('tool-lasso-eraser')?.setAttribute('aria-pressed', String(lassoEnabled))
  }, [activePages, currentPage, hostDocument, lassoEnabled, scale])

  const deletePage = (page: number) => {
    // No permitimos dejar el documento sin páginas, pero sí restaurar
    // una página eliminada cuando queda una sola página activa.
    if (!deletedPages.has(page) && activePages.length <= 1) return
    const next = new Set(deletedPages)
    if (next.has(page)) next.delete(page)
    else next.add(page)
    setDeletedPages(next)
    if (!deletedPages.has(page) && page === currentPage) setCurrentPage(activePages.find((candidate) => candidate !== page) ?? page)
    void rebuildDocument(next, masks)
  }

  const pointFromEvent = (event: ReactPointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
    }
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
    if (draft.length < 3) {
      setDraft([])
      return
    }
    const nextMasks = [...masks, { id: Date.now(), page: currentPage, points: draft }]
    setMasks(nextMasks)
    setDraft([])
    void rebuildDocument(deletedPages, nextMasks)
  }

  const pageClass = 'relative bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl md:p-section pdf-sheet-shadow select-none lasso-cursor overflow-hidden'
  const thumbClass = 'thumb-item relative group shrink-0'
  if (pdfError) return <div className="flex min-h-[360px] flex-col items-center justify-center gap-gutter-sm text-center text-light-error"><span className="material-symbols-outlined text-[32px]" aria-hidden="true">error</span><strong>No se pudo abrir {fileName}</strong><span>{pdfError}</span></div>

  return <div className="w-full min-h-0 flex-1 flex flex-col md:flex-row">
    <aside id="thumbnail-rail" aria-label="Miniaturas de páginas" className="w-full md:w-44 shrink-0 bg-light-surface-container-low border-b md:border-b-0 md:border-r border-light-outline-variant p-gutter-md flex md:flex-col items-center gap-gutter-md overflow-x-auto md:overflow-y-auto">
      {Array.from({ length: numPages }, (_, index) => index + 1).map((page) => {
        const deleted = deletedPages.has(page)
        return <div className={`${thumbClass} ${deleted ? 'opacity-100' : ''}`} data-page={page} key={page}>
          <button type="button" aria-label={`Ir a página ${page}`} onClick={() => !deleted && setCurrentPage(page)} className="thumb-btn flex flex-col items-center gap-gutter-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded">
            <div className={`thumb-box relative overflow-hidden w-14 h-20 rounded-sm border-2 ${deleted ? 'border-light-error bg-light-error-container' : `bg-light-surface-container-lowest ${page === currentPage ? 'border-light-primary' : 'border-light-outline-variant'}`} p-gutter-xs flex flex-col gap-1`}>
              {pageImages.get(page) && <img src={pageImages.get(page)} alt={`Miniatura página ${page}`} className={`block h-full w-full object-contain ${deleted ? 'opacity-35' : ''}`} />}
              {deleted && <>
                <span aria-hidden="true" className="pointer-events-none absolute left-0.5 right-0.5 top-1/2 z-20 h-0.5 -rotate-45 bg-light-error" />
                <span aria-hidden="true" className="pointer-events-none absolute left-0.5 right-0.5 top-1/2 z-20 h-0.5 rotate-45 bg-light-error" />
              </>}
            </div>
            <span className={`font-mono text-mono-sm tabular-nums ${deleted ? 'text-light-error font-semibold' : 'text-light-on-surface-variant'}`}>{page}</span>
          </button>
          <button type="button" aria-label={deleted ? `Restaurar página ${page}` : `Eliminar página ${page}`} title={deleted ? `Restaurar página ${page}` : `Eliminar página ${page}`} onClick={() => deletePage(page)} className={`delete-thumb-btn absolute -top-2 -right-2 z-10 w-6 h-6 rounded-full flex items-center justify-center bg-light-surface-container-lowest border border-light-outline-variant text-light-error ${deleted ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'} transition-opacity duration-state-change ease-state-change`}>{icon('delete')}</button>
        </div>
      })}
    </aside>
    <main className="w-full flex-1 min-w-0 bg-light-surface-container p-gutter-lg md:p-section flex justify-center overflow-auto">
      <section aria-label="Visor de documento PDF" id="pdf-stage" className="w-full max-w-[720px] transition-transform duration-state-change ease-state-change origin-top" style={{ transform: `scale(${scale})` }}>
        <div id="pdf-page" ref={pageRef} className={pageClass} style={{ position: 'relative' }}>
          <button type="button" aria-label="Eliminar página actual" onClick={() => deletePage(currentPage)} className="absolute top-gutter-md right-gutter-md z-20 inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-error opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-state-change ease-state-change">{icon('delete')}</button>
          {pageImages.get(currentPage) && (
            <div className="relative w-full">
              <img src={pageImages.get(currentPage)} alt={`Página ${currentPage} del documento`} className="block h-auto w-full" />
              <svg className="absolute inset-0 z-10 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="Capa local del borrado por lazo" onPointerDown={startLasso} onPointerMove={moveLasso} onPointerUp={finishLasso} onPointerCancel={finishLasso} style={{ pointerEvents: lassoEnabled ? 'auto' : 'none', cursor: lassoEnabled ? 'crosshair' : 'default' }}>
                {masks.filter((mask) => mask.page === currentPage).map((mask) => <polygon key={mask.id} points={pointsToSvg(mask.points)} fill="#ffffff" stroke="#903f00" strokeWidth=".35" strokeDasharray="1.5 1" />)}
                {drawing && draft.length > 1 && <polyline points={pointsToSvg(draft)} fill="rgba(180,83,9,.08)" stroke="#903f00" strokeWidth=".35" strokeDasharray="1.5 1" />}
              </svg>
            </div>
          )}
          {loading && <div className="flex min-h-[360px] items-center justify-center text-light-on-surface-variant">Abriendo PDF…</div>}
        </div>
      </section>
    </main>
  </div>
}
