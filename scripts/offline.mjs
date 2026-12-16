// The manifest is tied to file contents. A release only takes over after all
// existing tabs have closed, so a save cannot be interrupted mid-encounter.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const files=readdirSync('dist',{recursive:true,withFileTypes:true})
 .filter(f=>f.isFile()&&f.name!=='sw.js')
 .map(f=>(f.parentPath+'/'+f.name).slice(4)).sort()
const hash=createHash('sha256')
for(const file of files)hash.update(file).update(readFileSync('dist'+file))
const version=hash.digest('hex').slice(0,14)
writeFileSync('dist/sw.js',`
const cacheName='wildkin-${version}'
const assets=${JSON.stringify(files)}
self.addEventListener('install', event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets.map(path=>new Request(path,{cache:'reload'})))))
})
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('wildkin-')&&name!==cacheName)await caches.delete(name)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url)
  if(request.method!=='GET'||url.origin!==self.location.origin)return
  const path=url.pathname==='/'?'/index.html':url.pathname
  if(!assets.includes(path))return
  event.respondWith(caches.open(cacheName).then(cache=>cache.match(path)).then(res=>res||fetch(request)))
})
`)
console.log('Precached '+files.length+' local resources · '+version)
