import { PdfEditor } from '../features/pdf/PdfEditor'

const screens = {
  viewer: false,
  upload: false,
  'viewer-mobile': true,
  'upload-mobile': true,
} as const

type ScreenId = keyof typeof screens

function getScreenId(): ScreenId {
  const requested = new URLSearchParams(window.location.search).get('screen')
  return requested && requested in screens ? (requested as ScreenId) : 'viewer'
}

export default function App() {
  const screenId = getScreenId()

  return (
    <main className="screen-host">
      <PdfEditor mobile={screens[screenId]} initialMode={screenId.includes('upload') ? 'upload' : 'viewer'} />
    </main>
  )
}
