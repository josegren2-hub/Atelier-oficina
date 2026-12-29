# Atelier · oficina 3D — código fuente v0.29.0 / source v0.29.0

## Español

Esta rama contiene el **código fuente de Atelier v0.29.0**, publicado únicamente para revisión. Atelier es una oficina virtual 3D hecha con Vite y Three.js.

- `index.html` y `avatars.html`: páginas de entrada de la oficina y de la galería de avatares.
- `src/`: lógica de la aplicación, escena 3D, pisos, avatares, paneles de datos y estilos.
- `public/`: modelos 3D, imágenes de avatares, iconos, fuentes y archivos de la aplicación instalable (PWA).
- `tests/`: pruebas automatizadas.
- `docs/`: documentación; parte describe versiones anteriores y es histórica.
- `THIRD_PARTY/`: licencias de terceros.

Se excluyeron los archivos cifrados y los datos personales; la versión publicada de la oficina los carga por separado.

Instalar dependencias y compilar (Node 20.19+ o 22.12+):

```bash
npm ci && npm run build
```

El resultado queda en `dist/`. Para desarrollo: `npm run dev`. Para las pruebas: `npm test`. `npm run build:pages` compila con rutas relativas.

## English

This branch contains the **Atelier v0.29.0 source code**, published for review only. Atelier is a 3D virtual office built with Vite and Three.js.

- `index.html` and `avatars.html`: entry pages for the office and the avatar gallery.
- `src/`: application logic, 3D scene, floors, avatars, data panels, and styles.
- `public/`: 3D models, avatar images, icons, fonts, and installable web app (PWA) files.
- `tests/`: automated tests.
- `docs/`: documentation; some files describe earlier versions and are kept for historical reference.
- `THIRD_PARTY/`: third-party licenses.

Encrypted files and personal data are excluded; the live office loads them separately.

Run `npm ci && npm run build` (Node 20.19+ or 22.12+) to generate `dist/`. Use `npm run dev` for development and `npm test` to run tests. `npm run build:pages` builds with relative paths.
