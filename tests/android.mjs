// Smoke-test the actual packaged assets with no connection to a game server.
// Simulate the native transport and let the bundled Capacitor bridge detect it.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,readdirSync,mkdirSync,mkdtempSync} from 'node:fs'
import {join,resolve,sep} from 'node:path'
import {chromium} from 'playwright'

const apk=process.argv[2]||'android/app/build/outputs/apk/release/app-release.apk'
mkdirSync('test-results',{recursive:true})
const dir=mkdtempSync('test-results/apk-')
execFileSync('unzip',['-q',apk,'assets/*','-d',dir])
const root=resolve(dir,'assets/public')
const files=readdirSync('dist',{recursive:true,withFileTypes:true}).filter(f=>f.isFile())
for(const f of files){
  const name=join(f.parentPath,f.name)
  assert.ok(readFileSync(name).equals(readFileSync(resolve(root,name.slice(5)))),name)
}
const config=JSON.parse(readFileSync(join(dir,'assets/capacitor.config.json')))
assert.equal(config.server?.url,undefined)
assert.equal(config.appName,'Wildlands')
assert.equal(config.appId,'com.jpcpais.wildkin')
const manifest=JSON.parse(readFileSync(join(root,'manifest.webmanifest')))
assert.equal(manifest.name,'Wildlands')
assert.equal(manifest.short_name,'Wildlands')
assert.equal(manifest.id,'/')
assert.equal(config.plugins.SystemBars.hidden,true)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url())
    const file=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname))
    if(url.origin!=='https://localhost'||!file.startsWith(root+sep)){
      errors.push(url.href)
      return r.abort()
    }
    await r.fulfill({path:file})
  })
  await page.addInitScript({content:
    'window.androidBridge={postMessage(){}};window.WEBVIEW_SERVER_URL="https://localhost";'+
    readFileSync(join(dir,'assets/native-bridge.js'),'utf8')})
  const tap=action=>page.locator('[data-do="'+action+'"]').last().tap()
  const back=()=>page.evaluate(()=>window.dispatchEvent(new Event('wildkin-back',{cancelable:true})))
  await page.goto('https://localhost/')
  await page.locator('.cc-banner').waitFor()
  assert.equal(await page.title(),'Wildlands')
  assert.equal(await page.locator('.cc-banner').textContent(),'Wildlands')
  assert.equal(await page.locator('#launch').count(),0)
  await tap('create')
  await tap('select1')
  await tap('choose')
  await tap('settings')
  assert.equal(await page.locator('[data-do=fullscreen]').count(),0)
  assert.equal(await back(),false)
  assert.equal(await back(),true)
  await page.reload()
  await page.locator('[data-do=settings]').waitFor()
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage['wildkin/1']).party.length),1)
  assert.equal(await page.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).length),0)
  assert.deepEqual(errors,[])
  console.log(`${files.length} packaged files verified. Offline start, companion choice, Back, settings and save reload passed.`)
}finally{await browser.close()}
