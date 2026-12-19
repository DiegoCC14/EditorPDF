# Instrucciones para agentes

## Contexto del proyecto

- Editor de PDF web desarrollado con React, TypeScript y Vite.
- La interfaz aprobada está en las pantallas de Stitch bajo `screens/`; Vite sirve las copias de `public/screens/` dentro de los `iframe`.
- El procesamiento ocurre en el navegador: PDF.js renderiza las páginas y `pdf-lib` crea el PDF exportado.

## Reglas de trabajo

1. Lee el código y los documentos pertinentes antes de cambiar comportamiento. No supongas funcionalidades que solo aparezcan en una maqueta estática.
2. Conserva el diseño, las etiquetas en español, la estructura desktop/móvil y los tokens de Stitch salvo que la solicitud pida un cambio visual.
3. Si cambias una pantalla HTML de `screens/`, sincroniza su correspondiente archivo en `public/screens/`; el runtime carga el archivo público.
4. Mantén la numeración original de página en las máscaras. Aplica los lazos a las páginas originales **antes** de retirar páginas seleccionadas, y después elimina páginas en orden descendente.
5. El lazo debe exportarse con el contorno poligonal trazado. No lo sustituyas por su rectángulo envolvente: borraría contenido ajeno al recorrido.
6. No envíes documentos a servicios externos ni agregues una API de subida. El flujo actual procesa los bytes localmente en el navegador.
7. No afirmes que el lazo es una redacción segura: hoy cubre el área con un polígono blanco; no garantiza eliminar texto, imágenes o datos subyacentes del PDF.
8. Usa los scripts y dependencias del proyecto; no agregues herramientas ni comandos ficticios. El lockfile es `package-lock.json`.
9. Mantén `README.md` y `DESIGN.md` al día cuando cambien los flujos, límites funcionales o reglas visuales documentadas.

## Comandos disponibles

- `npm run dev` — servidor de desarrollo Vite.
- `npm run build` — verificación TypeScript y build de producción.
- `npm run lint` — ESLint.
- `npm run typecheck` — verificación TypeScript.
- `npm run preview` — sirve el build de producción localmente.

No hay un script `test` configurado en `package.json`.
