
const CACHE_NAME = "zapastyle-v1";

const ARCHIVOS = [
    "./",
    "./index.html",
    "./manifest.json",
    "./icon-192.png",
    "./icon-512.png"
];

// INSTALACION

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(ARCHIVOS))
            .then(() => self.skipWaiting())
    );
});

// ACTIVACION

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys
                    .filter(key =>
                        key.startsWith("zapastyle-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

// CARGA DE RECURSOS

self.addEventListener("fetch", event => {

    const request = event.request;
    const url = new URL(request.url);

    if (request.method !== "GET") return;

    if (url.origin !== self.location.origin) return;

    const archivosPermitidos = ARCHIVOS.map(
        archivo => new URL(
            archivo,
            self.registration.scope
        ).pathname
    );

    if (!archivosPermitidos.includes(url.pathname)) return;

    event.respondWith(

        fetch(request)
            .then(response => {

                if (response.ok) {

                    const copia = response.clone();

                    event.waitUntil(
                        caches.open(CACHE_NAME)
                            .then(cache =>
                                cache.put(request, copia)
                            )
                    );
                }

                return response;
            })
            .catch(async () => {

                const guardado = await caches.match(request);

                if (guardado) return guardado;

                if (request.mode === "navigate") {
                    const inicio = await caches.match("./index.html");
                    if (inicio) return inicio;
                }

                return Response.error();
            })
    );
});
