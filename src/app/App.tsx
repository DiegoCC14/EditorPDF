import { useState } from 'react'
import { AppShell } from '@/components/layout/AppShell'

const screens = [
  {
    label: 'Lazo borrador',
    path: '/screens/pdf-viewer/VisorPDF.html',
  },
  {
    label: 'Subir documento',
    path: '/screens/pdf-upload/SubirPDF.html',
  },
  {
    label: 'Visor móvil',
    path: '/screens/pdf-viewer-mobile/VisorPDFMovil.html',
  },
  {
    label: 'Subir documento móvil',
    path: '/screens/pdf-upload-mobile/SubirPDFMovil.html',
  },
] as const

export default function App() {
  const [selectedScreen, setSelectedScreen] = useState(0)
  const screen = screens[selectedScreen]

  return (
    <AppShell>
      <section className="screen-preview" aria-label="Vistas de Stitch">
        <nav className="screen-selector" aria-label="Seleccionar vista">
          {screens.map((item, index) => (
            <button
              key={item.path}
              type="button"
              className={index === selectedScreen ? 'active' : ''}
              onClick={() => setSelectedScreen(index)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="screen-frame">
          <iframe
            key={screen.path}
            title={screen.label}
            src={screen.path}
          />
        </div>
      </section>
    </AppShell>
  )
}
