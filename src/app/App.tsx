const screens = {
  viewer: {
    title: 'Visor PDF — Lazo borrador',
    path: '/screens/pdf-viewer/VisorPDF.html',
  },
  upload: {
    title: 'Visor PDF — Subir documento',
    path: '/screens/pdf-upload/SubirPDF.html',
  },
  'viewer-mobile': {
    title: 'Visor PDF — Móvil',
    path: '/screens/pdf-viewer-mobile/VisorPDFMovil.html',
  },
  'upload-mobile': {
    title: 'Visor PDF — Subir documento (Móvil)',
    path: '/screens/pdf-upload-mobile/SubirPDFMovil.html',
  },
} as const

type ScreenId = keyof typeof screens

function getScreenId(): ScreenId {
  const requested = new URLSearchParams(window.location.search).get('screen')
  return requested && requested in screens ? (requested as ScreenId) : 'viewer'
}

export default function App() {
  const screen = screens[getScreenId()]

  return (
    <main className="screen-host">
      <iframe title={screen.title} src={screen.path} />
    </main>
  )
}
