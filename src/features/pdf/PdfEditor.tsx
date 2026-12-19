import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import './pdf-editor.css'

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc

type PdfEditorProps = {
  mobile: boolean
  initialMode: 'upload' | 'viewer'
}

type Point = { x: number; y: number }
type EraserMask = { id: number; points: Point[] }

function formatPageLabel(page: number, total: number) {
  return `Pág. ${page} / ${total}`
}

function toSvgPoints(points: Point[]) {
  return points.map((point) => `${point.x * 100},${point.y * 100}`).join(' ')
}

export function PdfEditor({ mobile, initialMode }: PdfEditorProps) {
  void initialMode
  const [file, setFile] = useState<File | null>(null)
  const [numPages, setNumPages] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [deletedPages, setDeletedPages] = useState<Set<number>>(new Set())
  const [scale, setScale] = useState(1)
  const [lassoEnabled, setLassoEnabled] = useState(true)
  const [masks, setMasks] = useState<EraserMask[]>([])
  const [draftPoints, setDraftPoints] = useState<Point[]>([])
  const [isDrawing, setIsDrawing] = useState(false)
  const [pageWidth, setPageWidth] = useState(mobile ? 358 : 720)
  const [error, setError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const pageSurfaceRef = useRef<HTMLDivElement>(null)

  const activePages = useMemo(
    () => Array.from({ length: numPages }, (_, index) => index + 1).filter((page) => !deletedPages.has(page)),
    [deletedPages, numPages],
  )

  const handleFile = useCallback((nextFile: File | undefined) => {
    if (!nextFile) return
    if (nextFile.type !== 'application/pdf' && !nextFile.name.toLowerCase().endsWith('.pdf')) {
      setError('Seleccioná un archivo PDF válido.')
      return
    }
    setError('')
    setFile(nextFile)
    setNumPages(0)
    setCurrentPage(1)
    setDeletedPages(new Set())
    setMasks([])
    setScale(1)
  }, [])

  useEffect(() => {
    const element = pageSurfaceRef.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      setPageWidth(Math.max(280, Math.min(720, entry.contentRect.width)))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [file, currentPage, mobile])

  const handleDocumentLoad = ({ numPages: loadedPages }: { numPages: number }) => {
    setNumPages(loadedPages)
    setCurrentPage(1)
  }

  const togglePageDeleted = (page: number) => {
    setDeletedPages((previous) => {
      const next = new Set(previous)
      if (next.has(page)) next.delete(page)
      else if (activePages.length > 1) next.add(page)
      return next
    })
    if (!deletedPages.has(page) && page === currentPage) {
      setCurrentPage(activePages.find((candidate) => candidate !== page) ?? page)
    }
  }

  const pointFromEvent = (event: ReactPointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
    }
  }

  const startLasso = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!lassoEnabled) return
    event.currentTarget.setPointerCapture(event.pointerId)
    setIsDrawing(true)
    setDraftPoints([pointFromEvent(event)])
  }

  const moveLasso = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!isDrawing) return
    const point = pointFromEvent(event)
    setDraftPoints((points) => [...points, point])
  }

  const finishLasso = () => {
    if (!isDrawing) return
    setIsDrawing(false)
    if (draftPoints.length >= 3) setMasks((previous) => [...previous, { id: Date.now(), points: draftPoints }])
    setDraftPoints([])
  }

  const renderPage = (page: number, width: number) => (
    <Page
      pageNumber={page}
      width={width}
      scale={scale}
      renderTextLayer
      renderAnnotationLayer
      loading={<div className="pdf-page-loading">Renderizando página…</div>}
    />
  )

  if (!file) {
    return <UploadState mobile={mobile} fileInputRef={fileInputRef} onFile={handleFile} error={error} />
  }

  return (
    <Document
      file={file}
      onLoadSuccess={handleDocumentLoad}
      onLoadError={() => setError('No se pudo leer el PDF. Probá con otro archivo.')}
      loading={<UploadState mobile={mobile} fileInputRef={fileInputRef} onFile={handleFile} error={error} />}
      error={<UploadState mobile={mobile} fileInputRef={fileInputRef} onFile={handleFile} error={error || 'No se pudo leer el PDF.'} />}
      className="pdf-document"
    >
      {numPages > 0 && (
        <div className={`pdf-editor ${mobile ? 'pdf-editor-mobile' : ''}`}>
          <header className="pdf-toolbar">
            <div className="pdf-toolbar-row pdf-toolbar-top">
              <div className="pdf-document-name">
                <span className="material-symbols-outlined" aria-hidden="true">description</span>
                <h1>{file.name}</h1>
              </div>
              <button type="button" className="pdf-secondary-button" onClick={() => fileInputRef.current?.click()}>
                <span className="material-symbols-outlined" aria-hidden="true">upload_file</span>
                Cambiar PDF
              </button>
            </div>
            <div className="pdf-toolbar-row pdf-toolbar-actions">
              <div className="pdf-tool-group">
                <button type="button" className={`pdf-primary-button ${lassoEnabled ? 'is-active' : ''}`} aria-pressed={lassoEnabled} onClick={() => setLassoEnabled((enabled) => !enabled)}>
                  <span className="material-symbols-outlined" aria-hidden="true">ink_eraser</span>
                  Borrador
                </button>
                <button type="button" className="pdf-icon-button" aria-label="Deshacer borrado" onClick={() => setMasks((previous) => previous.slice(0, -1))} disabled={!masks.length}>
                  <span className="material-symbols-outlined" aria-hidden="true">undo</span>
                </button>
                <button type="button" className="pdf-icon-button" aria-label="Rehacer borrado" disabled>
                  <span className="material-symbols-outlined" aria-hidden="true">redo</span>
                </button>
              </div>
              <div className="pdf-page-controls">
                {!mobile && (
                  <>
                    <button type="button" className="pdf-icon-button" aria-label="Alejar página" onClick={() => setScale((value) => Math.max(0.7, value - 0.1))}>
                      <span className="material-symbols-outlined" aria-hidden="true">remove</span>
                    </button>
                    <span>{Math.round(scale * 100)}%</span>
                    <button type="button" className="pdf-icon-button" aria-label="Acercar página" onClick={() => setScale((value) => Math.min(1.5, value + 0.1))}>
                      <span className="material-symbols-outlined" aria-hidden="true">add</span>
                    </button>
                  </>
                )}
                <span>{formatPageLabel(Math.max(1, activePages.indexOf(currentPage) + 1), activePages.length)}</span>
              </div>
            </div>
          </header>

          <div className="pdf-workspace">
            <aside className="pdf-thumbnail-rail" aria-label="Miniaturas de páginas">
              {Array.from({ length: numPages }, (_, index) => index + 1).map((page) => {
                const isDeleted = deletedPages.has(page)
                return (
                  <div className={`pdf-thumbnail ${isDeleted ? 'is-deleted' : ''} ${page === currentPage ? 'is-current' : ''}`} key={page}>
                    <button type="button" aria-label={`Ir a página ${page}`} onClick={() => !isDeleted && setCurrentPage(page)}>
                      {renderPage(page, 56)}
                    </button>
                    <button type="button" className="pdf-thumbnail-delete" onClick={() => togglePageDeleted(page)} aria-label={isDeleted ? `Restaurar página ${page}` : `Eliminar página ${page}`}>
                      <span className="material-symbols-outlined" aria-hidden="true">{isDeleted ? 'restore' : 'delete'}</span>
                    </button>
                    <span>{page}</span>
                  </div>
                )
              })}
            </aside>

            <main className="pdf-canvas-area">
              <section className="pdf-page-section" aria-label="Visor de documento PDF">
                <div className="pdf-page-surface" ref={pageSurfaceRef}>
                  <button type="button" className="pdf-current-delete" onClick={() => togglePageDeleted(currentPage)} aria-label="Eliminar página actual">
                    <span className="material-symbols-outlined" aria-hidden="true">delete</span>
                  </button>
                  {renderPage(currentPage, pageWidth)}
                  <svg
                    className={`pdf-eraser-layer ${lassoEnabled ? 'is-enabled' : ''}`}
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    onPointerDown={startLasso}
                    onPointerMove={moveLasso}
                    onPointerUp={finishLasso}
                    onPointerCancel={finishLasso}
                    aria-label="Dibujar lazo para borrar localmente"
                  >
                    {masks.map((mask) => <polygon key={mask.id} points={toSvgPoints(mask.points)} className="pdf-eraser-mask" />)}
                    {isDrawing && draftPoints.length > 1 && <polyline points={toSvgPoints(draftPoints)} className="pdf-lasso-draft" />}
                  </svg>
                </div>
                <p className="pdf-local-hint">El borrado y las páginas eliminadas se mantienen localmente en esta sesión.</p>
              </section>
            </main>
          </div>
        </div>
      )}
    </Document>
  )
}

function UploadState({ mobile, fileInputRef, onFile, error }: { mobile: boolean; fileInputRef: RefObject<HTMLInputElement | null>; onFile: (file: File | undefined) => void; error: string }) {
  const [dragging, setDragging] = useState(false)
  const chooseFile = () => fileInputRef.current?.click()

  return (
    <div className={`pdf-upload-state ${mobile ? 'pdf-upload-state-mobile' : ''}`}>
      <input ref={fileInputRef} type="file" accept="application/pdf,.pdf" hidden onChange={(event) => onFile(event.target.files?.[0])} />
      <div
        className={`pdf-dropzone ${dragging ? 'is-dragging' : ''}`}
        role="button"
        tabIndex={0}
        onClick={chooseFile}
        onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') chooseFile() }}
        onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => { event.preventDefault(); setDragging(false); onFile(event.dataTransfer.files[0]) }}
      >
        <span className="material-symbols-outlined pdf-upload-icon" aria-hidden="true">description</span>
        <span className="material-symbols-outlined pdf-upload-arrow" aria-hidden="true">arrow_upward</span>
        <h1>PDF 100% local</h1>
        <p>Tus archivos no se suben.</p>
        <strong>Haz clic para subir, o arrastra el PDF aquí</strong>
        <button type="button" className="pdf-primary-button" onClick={(event) => { event.stopPropagation(); chooseFile() }}>
          <span className="material-symbols-outlined" aria-hidden="true">upload</span>
          Subir PDF
        </button>
        {error && <p className="pdf-error" role="alert">{error}</p>}
      </div>
    </div>
  )
}
