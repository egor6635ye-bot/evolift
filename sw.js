const nameEv='evolift-2-5d85c42f5e58e8',preload=["app.webmanifest", "assets/BarlowCondensed_700Bold.woff", "assets/BufferGeometryUtils.js", "assets/DRACOLoader.js", "assets/GLTFLoader.js", "assets/Inter_700Bold_Italic.woff", "assets/Manrope_400Regular.woff", "assets/Manrope_700Bold.woff", "assets/bell.webp", "assets/draco_decoder.wasm", "assets/draco_wasm_wrapper.js", "assets/fdc.js", "assets/fullbody.glb", "assets/mark.svg", "assets/mark192.png", "assets/mark512.png", "assets/pace.webp", "assets/skeleton.glb", "assets/three.module.js", "legacy/index.html", "legacy/script.js", "legacy/style.css", "licenses/Body.txt", "licenses/BodyPaths.txt", "licenses/Draco.txt", "licenses/Lucide.txt", "licenses/Three.txt", "licenses/barlow-condensed.txt", "licenses/inter.txt", "licenses/manrope.txt", "assets/ex/109-0.webp", "assets/ex/109-1.webp", "assets/ex/112-0.webp", "assets/ex/112-1.webp", "assets/ex/141-0.webp", "assets/ex/141-1.webp", "assets/ex/146-0.webp", "assets/ex/146-1.webp", "assets/ex/154-0.webp", "assets/ex/154-1.webp", "assets/ex/161-0.webp", "assets/ex/161-1.webp", "assets/ex/190-0.webp", "assets/ex/190-1.webp", "assets/ex/225-0.webp", "assets/ex/225-1.webp", "assets/ex/227-0.webp", "assets/ex/227-1.webp", "assets/ex/231-0.webp", "assets/ex/231-1.webp", "assets/ex/245-0.webp", "assets/ex/245-1.webp", "assets/ex/248-0.webp", "assets/ex/248-1.webp", "assets/ex/252-0.webp", "assets/ex/252-1.webp", "assets/ex/311-0.webp", "assets/ex/311-1.webp", "assets/ex/314-0.webp", "assets/ex/314-1.webp", "assets/ex/346-0.webp", "assets/ex/346-1.webp", "assets/ex/417-0.webp", "assets/ex/417-1.webp", "assets/ex/419-0.webp", "assets/ex/419-1.webp", "assets/ex/44-0.webp", "assets/ex/44-1.webp", "assets/ex/455-0.webp", "assets/ex/455-1.webp", "assets/ex/462-0.webp", "assets/ex/462-1.webp", "assets/ex/47-0.webp", "assets/ex/47-1.webp", "assets/ex/472-0.webp", "assets/ex/472-1.webp", "assets/ex/49-0.webp", "assets/ex/49-1.webp", "assets/ex/546-0.webp", "assets/ex/546-1.webp", "assets/ex/567-0.webp", "assets/ex/567-1.webp", "assets/ex/575-0.webp", "assets/ex/575-1.webp", "assets/ex/611-0.webp", "assets/ex/611-1.webp", "assets/ex/619-0.webp", "assets/ex/619-1.webp", "assets/ex/621-0.webp", "assets/ex/621-1.webp", "assets/ex/634-0.webp", "assets/ex/634-1.webp", "assets/ex/64-0.webp", "assets/ex/64-1.webp", "assets/ex/669-0.webp", "assets/ex/669-1.webp", "assets/ex/675-0.webp", "assets/ex/675-1.webp", "assets/ex/767-0.webp", "assets/ex/767-1.webp", "assets/ex/81-0.webp", "assets/ex/81-1.webp", "assets/ex/838-0.webp", "assets/ex/838-1.webp", "assets/ex/85-0.webp", "assets/ex/85-1.webp", "assets/ex/858-0.webp", "assets/ex/858-1.webp", "assets/ex/871-0.webp", "assets/ex/871-1.webp", "assets/ex/95-0.webp", "assets/ex/95-1.webp", "assets/ex/96-0.webp", "assets/ex/96-1.webp"];
// Cache the complete application document atomically. Optional assets may recover on first use.
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(nameEv)
 const save=async path=>{
   const response=await fetch(new Request(path,{cache:'reload'}))
   if(!response.ok)throw Error(path)
   await c.put(path,response)
 }
 await save('./')
 for(let i=0;i<preload.length;i+=6)await Promise.allSettled(preload.slice(i,i+6).map(save))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(let k of await caches.keys())if(k.startsWith('evolift-2-')&&k!==nameEv)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url),base=self.registration.scope
 if(req.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(base))return
 const rel=u.pathname.slice(new URL(base).pathname.length)
 const key=rel===''||rel==='index.html'?'./':rel
 if(key!=='./'&&!preload.includes(key))return
 event.respondWith(caches.open(nameEv).then(async c=>{
  const hit=await c.match(key)
  if(hit)return hit
  const response=await fetch(req)
  if(response.ok&&key!=='./')await c.put(key,response.clone()).catch(()=>{})
  return response
 }))
})
