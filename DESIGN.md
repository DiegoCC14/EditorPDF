# Sistema visual — Editor PDF Local

## Propósito y modo

Herramienta web para abrir, revisar y modificar páginas de un PDF en el navegador. La prioridad es **operar**: el documento y las acciones frecuentes deben ser fáciles de localizar, con una interfaz sobria que no compita visualmente con la página.

## Fuente visual de verdad

Las cuatro vistas originadas en Stitch son la referencia visual:

- Escritorio: carga y visor en `screens/pdf-upload/` y `screens/pdf-viewer/`.
- Móvil: carga y visor en `screens/pdf-upload-mobile/` y `screens/pdf-viewer-mobile/`.
- Las copias en `public/screens/` son las que Vite sirve al `iframe`; conservarlas sincronizadas con sus originales.

El runtime React reemplaza el área de contenido de la maqueta cuando se selecciona un documento. No rediseñar la estructura exterior ni cambiar los tokens sin una solicitud expresa.

## Dirección visual

- Superficies claras cálidas, con la hoja PDF blanca y como foco principal.
- Acento primario terracota/naranja oscuro para el borrador y los controles activos.
- Rojo reservado para errores y páginas marcadas como eliminadas.
- Barra superior compacta, miniaturas en una guía lateral en escritorio y en una tira horizontal en móvil.
- La página se centra en un área de trabajo gris cálida; sombras suaves y bordes finos separan hoja y superficie.
- Iconografía Material Symbols. No reemplazarla por emojis ni glifos improvisados.

## Tokens existentes

Los tokens se declaran en la configuración Tailwind embebida en las vistas Stitch.

- Primario: `#903F00`; contenedor primario: `#B45309`.
- Superficie/base clara: `#FBF9F6`; contenedor bajo: `#F5F3F0`; contenedor: `#EFEEEB`.
- Texto principal: `#1B1C1A`; texto secundario: `#564338`.
- Error: `#BA1A1A`; contenedor de error: `#FFDAD6`.
- Titulares: Plus Jakarta Sans. Cuerpo y etiquetas: Instrument Sans. Datos pequeños: Source Code Pro.
- Espaciado: escala `gutter-xs` (4 px), `gutter-sm` (8 px), `gutter-md` (16 px), `gutter-lg` (24 px), `gutter-xl` (32 px), secciones (48 px).
- Radios frecuentes: 4, 8, 12 y 16 px. Cambios de estado breves (120 ms) y suaves.

## Composición y adaptación

### Escritorio

- Encabezado persistente con nombre de archivo, borrador/deshacer y controles de zoom, página, nuevo PDF y descarga.
- Miniaturas en columna izquierda.
- Hoja blanca centrada en el espacio de trabajo.

### Móvil

- Encabezado en filas compactas; el título puede truncarse.
- Miniaturas como tira horizontal sobre la hoja.
- Controles con objetivos táctiles y sin desbordar el ancho de pantalla.

## Estados e interacciones visuales

- El lazo se previsualiza como un contorno discontinuo naranja y se cierra al terminar el gesto.
- La exportación cubre de blanco el **polígono trazado**; no debe rellenar el rectángulo envolvente ni borrar fuera del recorrido.
- Una página marcada para eliminación conserva su miniatura, fondo rojo claro, X diagonal y el botón de basurero visible para restaurarla.
- Mantener estados de carga, documento vacío y error de lectura; los controles no disponibles deben estar realmente deshabilitados.
- Etiquetas accesibles en español, foco de teclado visible y botones con nombres que describan su acción.

## Límites actuales

- La aplicación implementa tema claro; que existan tokens oscuros en la configuración no implica un tema oscuro funcional.
- Las vistas cargan Tailwind CSS y fuentes desde CDN. No afirmar que toda la interfaz funciona sin conexión.
- El lazo es una cobertura blanca de apariencia visual; no es una redacción de seguridad ni elimina necesariamente el contenido subyacente.
