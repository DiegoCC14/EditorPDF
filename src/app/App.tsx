import { AppShell } from '@/components/layout/AppShell'
import { EditorWorkspace } from '@/features/editor/EditorWorkspace'

export default function App() {
  return (
    <AppShell>
      <EditorWorkspace />
    </AppShell>
  )
}
