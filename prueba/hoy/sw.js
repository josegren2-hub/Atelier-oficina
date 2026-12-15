const CACHE = 'mi-dia-v1';
const alcance = new URL(self.registration.scope);
const rutaDatos = new URL('datos.enc', alcance);
const shell = ['./', './index.html', './estilos.css', './app.js', './crypto.js', './manifest.webmanifest'];

self.addEventListener('install', evento => {
  evento.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(shell.map(ruta => cache.addAll([new URL(ruta, alcance)])));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', evento => {
  evento.waitUntil((async () => {
    const nombres = await caches.keys();
    await Promise.all(nombres.filter(nombre => nombre.startsWith('mi-dia-') && nombre !== CACHE)
      .map(nombre => caches.delete(nombre)));
    await self.clients.claim();
  })());
});

async function redPrimero(peticion, esDatos) {
  const cache = await caches.open(CACHE);
  const respaldo = esDatos ? rutaDatos.href : peticion;
  try {
    const respuesta = await fetch(peticion, {cache: 'no-store'});
    if (respuesta.ok) {
      await cache.put(respaldo, respuesta.clone()).catch(() => {});
    }
    return respuesta;
  } catch {
    const copia = await cache.match(respaldo);
    if (copia) return copia;
    if (esDatos) return new Response('{}', {
      status: 503,
      headers: {'Content-Type': 'application/json'},
    });
    return Response.error();
  }
}

self.addEventListener('fetch', evento => {
  const peticion = evento.request;
  const url = new URL(peticion.url);
  if (peticion.method !== 'GET' || url.origin !== alcance.origin || !url.pathname.startsWith(alcance.pathname)) return;
  evento.respondWith(redPrimero(peticion, url.pathname === rutaDatos.pathname));
});
