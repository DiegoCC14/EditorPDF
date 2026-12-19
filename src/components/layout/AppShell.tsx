import type { PropsWithChildren } from 'react'

export function AppShell({ children }: PropsWithChildren) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <strong>Editor PDF Local</strong>
        <span className="app-status">Listo para abrir un documento</span>
      </header>
      <main>{children}</main>
    </div>
  )
}
