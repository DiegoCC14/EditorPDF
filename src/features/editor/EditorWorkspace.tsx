export function EditorWorkspace() {
  return (
    <section className="editor-workspace" aria-label="Área de trabajo del editor PDF">
      <aside className="sidebar">
        <h2>Páginas</h2>
        <div className="empty-state">Abrí un PDF para ver sus páginas.</div>
      </aside>
      <div className="canvas-area">
        <div className="toolbar">
          <button type="button">Abrir PDF</button>
          <button type="button" disabled>Guardar</button>
          <span className="toolbar-spacer" />
          <span>Página 0 de 0</span>
        </div>
        <div className="document-canvas">
          <p>El documento aparecerá aquí.</p>
        </div>
      </div>
      <aside className="properties-panel">
        <h2>Propiedades</h2>
        <div className="empty-state">Seleccioná un elemento para editarlo.</div>
      </aside>
    </section>
  )
}
