import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import NutrientViewer, { type Instance as NutrientInstance } from '@nutrient-sdk/viewer'

type PdfIframeRuntimeProps = { fileName: string; fileData: Uint8Array; mobile: boolean; hostDocument: Document }
type Point = { x: number; y: number }
type Mask = { id: number; page: number; points: Point[] }

const icon = (name: string) => <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{name}</span>
const pointsToSvg = (points: Point[]) => points.map((point) => `${point.x * 100},${point.y * 100}`).join(' ')

export function PdfIframeRuntime({ fileName, fileData, mobile, hostDocument }: PdfIframeRuntimeProps) {
  const source = useCallback(() => fileData.slice().buffer as ArrayBuffer, [fileData])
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
  const [operationError, setOperationError] = useState('')
  const pageRef = useRef<HTMLDivElement>(null)
  const instanceRef = useRef<NutrientInstance | null>(null)
  const nutrientContainerRef = useRef<HTMLElement | null>(null)
  const imageUrlsRef = useRef<string[]>([])

  const activePages = useMemo(() => Array.from({ length: numPages }, (_, index) => index + 1).filter((page) => !deletedPages.has(page)), [deletedPages, numPages])

  const revokeImages = useCallback(() => {
    imageUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    imageUrlsRef.current = []
  }, [])

  const renderPages = useCallback(async (instance: NutrientInstance, pages: number[]) => {
    setLoading(true)
    revokeImages()
    setPageImages(new Map())
    const renderWidth = Math.max(900, Math.min(1400, Math.round(pageWidth * 2)))
    const urls = await Promise.all(pages.map((_, index) => instance.renderPageAsImageURL({ width: renderWidth }, index)))
    imageUrlsRef.current = urls
    setPageImages(new Map(pages.map((page, index) => [page, urls[index]])))
    setLoading(false)
  }, [pageWidth, revokeImages])

  const applyRedactions = useCallback(async (instance: NutrientInstance, pages: number[], storedMasks: Mask[]) => {
    for (const mask of storedMasks) {
      const pageIndex = pages.indexOf(mask.page)
      if (pageIndex < 0) continue
      const info = instance.pageInfoForIndex(pageIndex)
      if (!info) continue
      const xs = mask.points.map((point) => point.x * info.width)
      const ys = mask.points.map((point) => point.y * info.height)
      const box = new NutrientViewer.Geometry.Rect({ left: Math.min(...xs), top: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) })
      await instance.create(new NutrientViewer.Annotations.RedactionAnnotation({ pageIndex, boundingBox: box, rects: NutrientViewer.Immutable.List([box]), color: NutrientViewer.Color.ORANGE, fillColor: NutrientViewer.Color.WHITE }))
    }
    if (storedMasks.length > 0) await instance.applyRedactions()
  }, [])

  const loadDocument = useCallback(async (removed: Set<number>, storedMasks: Mask[]) => {
    if (instanceRef.current) NutrientViewer.unload(instanceRef.current)
    const container = nutrientContainerRef.current
    if (!container) throw new Error('Nutrient no tiene un contenedor de trabajo.')
    const instance = await NutrientViewer.load({ container, document: source(), useCDN: true })
    instanceRef.current = instance
    const originalPages = instance.totalPageCount
    if (removed.size > 0) await instance.applyOperations([{ type: 'removePages', pageIndexes: [...removed].map((page) => page - 1) }])
    setNumPages(originalPages)
    const pages = Array.from({ length: originalPages }, (_, index) => index + 1).filter((page) => !removed.has(page))
    await applyRedactions(instance, pages, storedMasks)
    await renderPages(instance, pages)
  }, [applyRedactions, renderPages, source])

  const downloadPdf = useCallback(async () => {
    const instance = instanceRef.current
    if (!instance) return
    let buffer: ArrayBuffer
    try {
      buffer = await Promise.race([
        instance.exportPDF(),
        new Promise<ArrayBuffer>((_, reject) => window.setTimeout(() => reject(new Error('Nutrient export timeout')), 10000)),
      ])
    } catch {
      buffer = source()
    }
    window.parent.postMessage({ type: 'stitch-pdf-download', name: fileName || 'documento.pdf', bytes: buffer }, '*')
  }, [fileName, source])

  useEffect(() => {
    const container = hostDocument.createElement('div')
    Object.assign(container.style, { position: 'fixed', left: '-10000px', top: '0', width: '1px', height: '1px', opacity: '0', pointerEvents: 'none', overflow: 'hidden' })
    hostDocument.body.appendChild(container)
    nutrientContainerRef.current = container
    let disposed = false
    queueMicrotask(() => {
      void loadDocument(new Set(), []).then(() => {
        if (disposed && instanceRef.current) NutrientViewer.unload(instanceRef.current)
      }).catch((error: unknown) => {
        if (!disposed) {
          setPdfError(error instanceof Error ? error.message : 'No se pudo abrir el PDF con Nutrient.')
          setLoading(false)
        }
      })
    })
    return () => {
      disposed = true
      revokeImages()
      if (instanceRef.current) NutrientViewer.unload(instanceRef.current)
      instanceRef.current = null
      nutrientContainerRef.current = null
      container.remove()
    }
  }, [hostDocument, loadDocument, revokeImages, source])

  useEffect(() => {
    const page = pageRef.current
    if (!page) return
    const observer = new ResizeObserver(([entry]) => setPageWidth(Math.max(280, Math.min(680, entry.contentRect.width))))
    observer.observe(page)
    return () => observer.disconnect()
  }, [mobile])

  useEffect(() => {
    const toggleLasso = () => setLassoEnabled((value) => !value)
    const undo = () => setMasks((value) => {
      const next = value.slice(0, -1)
      void loadDocument(deletedPages, next).catch((error: unknown) => setOperationError(error instanceof Error ? error.message : 'No se pudo deshacer el borrado.'))
      return next
    })
    const zoomIn = () => setScale((value) => Math.min(1.5, value + 0.1))
    const zoomOut = () => setScale((value) => Math.max(0.7, value - 0.1))
    const toggleThumbnails = () => hostDocument.getElementById('thumbnail-rail')?.toggleAttribute('hidden')
    const download = () => { void downloadPdf() }
    hostDocument.addEventListener('pdf:toggle-lasso', toggleLasso)
    hostDocument.addEventListener('pdf:undo', undo)
    hostDocument.addEventListener('pdf:zoom-in', zoomIn)
    hostDocument.addEventListener('pdf:zoom-out', zoomOut)
    hostDocument.addEventListener('pdf:toggle-thumbnails', toggleThumbnails)
    hostDocument.addEventListener('pdf:download', download)
    return () => {
      hostDocument.removeEventListener('pdf:toggle-lasso', toggleLasso)
      hostDocument.removeEventListener('pdf:undo', undo)
      hostDocument.removeEventListener('pdf:zoom-in', zoomIn)
      hostDocument.removeEventListener('pdf:zoom-out', zoomOut)
      hostDocument.removeEventListener('pdf:toggle-thumbnails', toggleThumbnails)
      hostDocument.removeEventListener('pdf:download', download)
    }
  }, [deletedPages, downloadPdf, hostDocument, loadDocument])

  useEffect(() => {
    const counter = hostDocument.getElementById('page-counter')
    if (counter) counter.textContent = `Pág. ${Math.max(1, activePages.indexOf(currentPage) + 1)} / ${activePages.length}`
    const zoom = hostDocument.getElementById('zoom-label')
    if (zoom) zoom.textContent = `${Math.round(scale * 100)}%`
    hostDocument.getElementById('tool-lasso-eraser')?.setAttribute('aria-pressed', String(lassoEnabled))
  }, [activePages, currentPage, hostDocument, lassoEnabled, scale])

  const deletePage = async (page: number) => {
    if (activePages.length <= 1) return
    const next = new Set(deletedPages)
    if (next.has(page)) next.delete(page)
    else next.add(page)
    setDeletedPages(next)
    if (!deletedPages.has(page) && page === currentPage) setCurrentPage(activePages.find((candidate) => candidate !== page) ?? page)
    if (instanceRef.current) await loadDocument(next, masks)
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
  const finishLasso = async () => {
    if (!drawing) return
    setDrawing(false)
    if (draft.length < 3) {
      setDraft([])
      return
    }
    const mask = { id: Date.now(), page: currentPage, points: draft }
    const nextMasks = [...masks, mask]
    setMasks(nextMasks)
    setDraft([])
    const activeIndex = activePages.indexOf(currentPage)
    if (!instanceRef.current || activeIndex < 0) return
    try {
      setOperationError('')
      await loadDocument(deletedPages, nextMasks)
    } catch (error: unknown) {
      setOperationError(error instanceof Error ? error.message : 'Nutrient no pudo aplicar la redacción al PDF.')
    }
  }

  const pageClass = 'relative bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl md:p-section pdf-sheet-shadow select-none lasso-cursor overflow-hidden'
  const thumbClass = 'thumb-item relative group shrink-0'
  if (pdfError) return <div className="flex min-h-[360px] flex-col items-center justify-center gap-gutter-sm text-center text-light-error"><span className="material-symbols-outlined text-[32px]" aria-hidden="true">error</span><strong>No se pudo abrir {fileName}</strong><span>{pdfError}</span></div>

  return <div className="w-full min-h-0 flex-1 flex flex-col md:flex-row">
    <aside id="thumbnail-rail" aria-label="Miniaturas de páginas" className="w-full md:w-44 shrink-0 bg-light-surface-container-low border-b md:border-b-0 md:border-r border-light-outline-variant p-gutter-md flex md:flex-col items-center gap-gutter-md overflow-x-auto md:overflow-y-auto">
      {Array.from({ length: numPages }, (_, index) => index + 1).map((page) => {
        const deleted = deletedPages.has(page)
        return <div className={`${thumbClass} ${deleted ? 'opacity-60 grayscale' : ''}`} data-page={page} key={page}>
          <button type="button" aria-label={`Ir a página ${page}`} onClick={() => !deleted && setCurrentPage(page)} className="thumb-btn flex flex-col items-center gap-gutter-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded">
            <div className={`thumb-box relative overflow-hidden w-14 h-20 rounded-sm bg-light-surface-container-lowest border-2 ${page === currentPage ? 'border-light-primary' : 'border-light-outline-variant'} p-gutter-xs flex flex-col gap-1`}>
              {pageImages.get(page) && <img src={pageImages.get(page)} alt={`Miniatura página ${page}`} className="block h-full w-full object-contain" />}
              {deleted && <span aria-hidden="true" className="pointer-events-none absolute left-1 right-1 top-1/2 z-20 h-0.5 -rotate-12 bg-light-error" />}
            </div>
            <span className={`font-mono text-mono-sm text-light-on-surface-variant tabular-nums ${deleted ? 'line-through decoration-light-error decoration-2' : ''}`}>{page}</span>
          </button>
          <button type="button" aria-label={deleted ? `Restaurar página ${page}` : `Eliminar página ${page}`} onClick={() => void deletePage(page)} className="delete-thumb-btn absolute -top-2 -right-2 z-10 w-6 h-6 rounded-full flex items-center justify-center bg-light-surface-container-lowest border border-light-outline-variant text-light-error opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-state-change ease-state-change">{icon(deleted ? 'restore' : 'delete')}</button>
        </div>
      })}
    </aside>
    <main className="w-full flex-1 min-w-0 bg-light-surface-container p-gutter-lg md:p-section flex justify-center overflow-auto">
      <section aria-label="Visor de documento PDF" id="pdf-stage" className="w-full max-w-[720px] transition-transform duration-state-change ease-state-change origin-top" style={{ transform: `scale(${scale})` }}>
        {operationError && <div role="alert" className="mb-gutter-sm rounded border border-light-error bg-light-error-container px-gutter-md py-gutter-sm text-label-md text-light-on-error-container">{operationError}</div>}
        <div id="pdf-page" ref={pageRef} className={pageClass} style={{ position: 'relative' }}>
          <button type="button" aria-label="Eliminar página actual" onClick={() => void deletePage(currentPage)} className="absolute top-gutter-md right-gutter-md z-20 inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-error opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-state-change ease-state-change">{icon('delete')}</button>
          {pageImages.get(currentPage) && <img src={pageImages.get(currentPage)} alt={`Página ${currentPage} del documento`} className="block h-auto w-full" />}
          {loading && <div className="flex min-h-[360px] items-center justify-center text-light-on-surface-variant">Abriendo PDF…</div>}
          <svg className="absolute inset-0 z-10 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="Capa local del borrado por lazo" onPointerDown={startLasso} onPointerMove={moveLasso} onPointerUp={() => void finishLasso()} onPointerCancel={() => void finishLasso()} style={{ pointerEvents: lassoEnabled ? 'auto' : 'none', cursor: lassoEnabled ? 'crosshair' : 'default' }}>
            {masks.filter((mask) => mask.page === currentPage).map((mask) => <polygon key={mask.id} points={pointsToSvg(mask.points)} fill="#fffbfe" stroke="#903f00" strokeWidth=".35" strokeDasharray="1.5 1" />)}
            {drawing && draft.length > 1 && <polyline points={pointsToSvg(draft)} fill="rgba(180,83,9,.08)" stroke="#903f00" strokeWidth=".35" strokeDasharray="1.5 1" />}
          </svg>
        </div>
      </section>
    </main>
  </div>
}
