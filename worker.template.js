const version = '__VERSION__', nameEv = 'evolift-2-__BUILD__'
const base = new URL(self.registration.scope)
const documentURL = new URL('app.html', base).href
const assetCache = 'evolift-static-v21'
const entries = new Set(['', 'index.html', 'app.html'])
const preload = ["app.webmanifest", "assets/BarlowCondensed_700Bold.woff", "assets/Inter_700Bold_Italic.woff", "assets/Manrope_400Regular.woff", "assets/Manrope_700Bold.woff", "assets/bell.webp", "assets/fdc.js", "assets/mark.svg", "assets/pace.webp", "assets/BufferGeometryUtils.js", "assets/DRACOLoader.js", "assets/GLTFLoader.js", "assets/draco_decoder.wasm", "assets/draco_wasm_wrapper.js", "assets/fullbody.glb", "assets/mark192.png", "assets/mark512.png", "assets/skeleton.glb", "assets/three.module.js", "assets/ex/109-0.webp", "assets/ex/109-1.webp", "assets/ex/112-0.webp", "assets/ex/112-1.webp", "assets/ex/141-0.webp", "assets/ex/141-1.webp", "assets/ex/146-0.webp", "assets/ex/146-1.webp", "assets/ex/154-0.webp", "assets/ex/154-1.webp", "assets/ex/161-0.webp", "assets/ex/161-1.webp", "assets/ex/190-0.webp", "assets/ex/190-1.webp", "assets/ex/225-0.webp", "assets/ex/225-1.webp", "assets/ex/227-0.webp", "assets/ex/227-1.webp", "assets/ex/231-0.webp", "assets/ex/231-1.webp", "assets/ex/245-0.webp", "assets/ex/245-1.webp", "assets/ex/248-0.webp", "assets/ex/248-1.webp", "assets/ex/252-0.webp", "assets/ex/252-1.webp", "assets/ex/311-0.webp", "assets/ex/311-1.webp", "assets/ex/314-0.webp", "assets/ex/314-1.webp", "assets/ex/346-0.webp", "assets/ex/346-1.webp", "assets/ex/417-0.webp", "assets/ex/417-1.webp", "assets/ex/419-0.webp", "assets/ex/419-1.webp", "assets/ex/44-0.webp", "assets/ex/44-1.webp", "assets/ex/455-0.webp", "assets/ex/455-1.webp", "assets/ex/462-0.webp", "assets/ex/462-1.webp", "assets/ex/47-0.webp", "assets/ex/47-1.webp", "assets/ex/472-0.webp", "assets/ex/472-1.webp", "assets/ex/49-0.webp", "assets/ex/49-1.webp", "assets/ex/546-0.webp", "assets/ex/546-1.webp", "assets/ex/567-0.webp", "assets/ex/567-1.webp", "assets/ex/575-0.webp", "assets/ex/575-1.webp", "assets/ex/611-0.webp", "assets/ex/611-1.webp", "assets/ex/619-0.webp", "assets/ex/619-1.webp", "assets/ex/621-0.webp", "assets/ex/621-1.webp", "assets/ex/634-0.webp", "assets/ex/634-1.webp", "assets/ex/64-0.webp", "assets/ex/64-1.webp", "assets/ex/669-0.webp", "assets/ex/669-1.webp", "assets/ex/675-0.webp", "assets/ex/675-1.webp", "assets/ex/767-0.webp", "assets/ex/767-1.webp", "assets/ex/81-0.webp", "assets/ex/81-1.webp", "assets/ex/838-0.webp", "assets/ex/838-1.webp", "assets/ex/85-0.webp", "assets/ex/85-1.webp", "assets/ex/858-0.webp", "assets/ex/858-1.webp", "assets/ex/871-0.webp", "assets/ex/871-1.webp", "assets/ex/95-0.webp", "assets/ex/95-1.webp", "assets/ex/96-0.webp", "assets/ex/96-1.webp"]
const assets = new Set(preload)
let warming

// The cache key and network request never include user parameters or Telegram credentials.
async function getPage(cache, install = false) {
  const request = new URL(documentURL)
  request.searchParams.set('v', version)
  const response = await fetch(request.href, {cache:'no-store', credentials:'omit', redirect:'error'})
  if (!response.ok || !(response.headers.get('content-type') || '').includes('text/html')) throw Error('document')
  const text = await response.clone().text()
  if (!text.includes('<!-- EVOLIFT complete -->') || !text.trim().endsWith('</html>')) throw Error('incomplete')
  if (install && !text.includes('name="evolift-version" content="' + version + '"')) throw Error('version')
  if (cache) {
    // WebViews can report online just after an offline navigation. Mark the backup
    // so launch can defer its optional sync until reconnect or the next interval.
    const offline = text.replace('<head>', '<head><meta name="evolift-cached" content="1">')
    await cache.put(documentURL, new Response(offline, {
      headers: {'Content-Type':'text/html; charset=utf-8'}
    })).catch(() => {})
  }
  return response
}
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(nameEv)
  await getPage(cache, true)
  if (!(await cache.match(documentURL))) throw Error('cache')
  await self.skipWaiting()
})()))
self.addEventListener('activate', event => event.waitUntil((async () => {
  await self.clients.claim()
  for (const key of await caches.keys()) {
    if (key.startsWith('evolift-2-') && key !== nameEv) {
      const previous = await caches.open(key)
      const current = await caches.open(assetCache)
      const old = await previous.keys()
      for (const req of old) {
        const path = new URL(req.url).pathname.slice(base.pathname.length)
        if (path === "app.webmanifest" || !assets.has(path) || await current.match(req)) continue
        const hit = await previous.match(req)
        if (hit) await current.put(req,hit).catch(() => {})
      }
      await caches.delete(key)
    }
  }
})()))
async function loadAsset(path) {
  const cache = await caches.open(assetCache)
  const hit = await cache.match(path)
  if (hit) return hit
  const response = await fetch(path)
  if (response.ok && response.status === 200) await cache.put(path,response.clone()).catch(() => {})
  return response
}
self.addEventListener('message', event => {
  if (!event.data || event.data.type !== 'prepareOffline' || event.data.version !== version) return
  if (!warming) warming = (async () => {
    const cache = await caches.open(assetCache)
    if (await cache.match('offline-ready')) return
    let ok = true
    for (let i=0; i<preload.length; i+=4) {
      await Promise.all(preload.slice(i,i+4).map(async path => {
        try { if (!(await loadAsset(path)).ok) ok = false } catch { ok = false }
      }))
    }
    if (ok) await cache.put('offline-ready', new Response('ok'))
  })().finally(() => { warming = null })
  event.waitUntil(warming)
})
self.addEventListener('fetch', event => {
  const req = event.request, url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return
  const rel = url.pathname.slice(base.pathname.length)
  if (req.mode === 'navigate' && entries.has(rel)) {
    const cache = caches.open(nameEv).catch(() => null)
    const network = cache.then(c => getPage(c))
    event.waitUntil(network.catch(() => {}))
    event.respondWith((async () => {
      const fallback = await cache.then(c => c && c.match(documentURL)).catch(() => null)
      if (!fallback) return network.catch(() => fetch(req))
      return Promise.race([network.catch(() => fallback),new Promise(resolve => setTimeout(() => resolve(fallback),3500))])
    })())
  } else if (assets.has(rel) && !url.search && !req.headers.has('Range')) {
    event.respondWith(loadAsset(rel).catch(() => fetch(req)))
  }
})
