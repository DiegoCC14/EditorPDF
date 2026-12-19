# Editor PDF Local

Aplicación web para abrir un PDF en el navegador, revisar sus páginas, cubrir áreas con un lazo, marcar páginas para eliminarlas y descargar el resultado.

## Requisitos

- Node.js y npm compatibles con las dependencias fijadas en `package-lock.json`.

## Desarrollo

```bash
npm ci
npm run dev
```

Vite mostrará la dirección local del servidor. La ruta raíz abre el flujo de carga para escritorio.

### Vistas

La interfaz elige la composición según el parámetro `screen`:

- `/?screen=upload` — carga para escritorio.
- `/?screen=viewer` — flujo de escritorio; inicia en carga si aún no hay PDF.
- `/?screen=upload-mobile` — carga móvil.
- `/?screen=viewer-mobile` — flujo móvil; inicia en carga si aún no hay PDF.

## Funciones

- Selección local de un archivo PDF.
- Renderizado de páginas y miniaturas mediante PDF.js.
- Lazo de borrado: el recorrido se guarda por página y se exporta como una cobertura blanca con el mismo contorno poligonal.
- Eliminación de páginas para el PDF exportado; las miniaturas eliminadas se conservan durante la sesión para poder restaurarlas.
- Zoom, ocultar/mostrar miniaturas, deshacer la última máscara y descargar el PDF resultante.
- “Nuevo PDF” abre el flujo de carga en otra pestaña.

## Arquitectura breve

- `src/app/App.tsx` controla las vistas, recibe el PDF y conecta la barra Stitch con el runtime.
- `src/features/pdf/PdfIframeRuntime.tsx` procesa máscaras, páginas y exportación.
- `screens/` contiene las vistas fuente de Stitch.
- `public/screens/` contiene las copias servidas por los `iframe`; mantenerlas sincronizadas con `screens/`.
- PDF.js renderiza el documento; `pdf-lib` aplica las coberturas y elimina páginas antes de exportar.

## Comandos

```bash
npm run build      # TypeScript + build de producción
npm run lint       # ESLint
npm run typecheck  # TypeScript
npm run preview    # vista previa del build
```

No hay un comando de pruebas automatizadas configurado actualmente.

## Privacidad y límites del borrado

El PDF se procesa en el cliente y no hay un backend de subida en este proyecto. Sin embargo, las vistas cargan Tailwind CSS y fuentes desde CDN, por lo que la interfaz depende de recursos externos para esos elementos.

El lazo cubre el área con un polígono blanco, pero **no debe considerarse una redacción segura**: texto u otros datos cubiertos pueden seguir presentes en la estructura del PDF y potencialmente extraerse. No usar esta función para ocultar información sensible cuando se requiera eliminación irreversible.

## Diseño

Consulta [DESIGN.md](./DESIGN.md) para los tokens, reglas visuales y criterios de adaptación. Las instrucciones para agentes y colaboradores están en [AGENTS.md](./AGENTS.md).
