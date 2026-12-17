import {xiaomi17} from './xiaomi17.mjs'
import {previousState,assertFreshStart} from './previous-save.mjs'
import {saveKey} from '../src/save.ts'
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
assert.equal(config.plugins.SystemBars.insetsHandling,'disable')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try{
  const page=await browser.newPage({storageState:previousState('https://localhost'),...xiaomi17})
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
    readFileSync(join(dir,'assets/native-bridge.js'),'utf8')+`
    // Exercise the packaged UI against the same interface as the Android plugin.
    window.updatesTest={checks:0,downloads:0,installs:0}
    Capacitor.Plugins??={}
    Capacitor.Plugins.WildlandsUpdates={
      addListener(_,fn){updatesTest.progress=fn},
      async check(){
        const calls=++updatesTest.checks
        if(calls===1)throw {code:'CHECK'}
        return {available:calls>2,ready:false,version:'1.2.3',bytes:9800000}
      },
      async download(){
        if(++updatesTest.downloads===1)throw {code:'VERIFY'}
        updatesTest.progress({percent:47})
        await new Promise(resolve=>updatesTest.finish=resolve)
      },
      async install(){if(++updatesTest.installs===1)throw {code:'PERMISSION'}}
    }`})

  const tap=action=>page.locator('[data-do="'+action+'"]').last().tap()
  const back=()=>page.evaluate(()=>window.dispatchEvent(new Event('wildkin-back',{cancelable:true})))
  await page.goto('https://localhost/')
  await page.locator('.cc-banner').waitFor()
  assert.equal(await page.title(),'Wildlands')
  assert.equal(await page.locator('.cc-banner').textContent(),'Wildlands')
  assert.equal(await page.locator('#launch').count(),0)
  await tap('create')
  await assertFreshStart(page)
  await tap('select1')
  await tap('choose')
  await tap('settings')
  assert.equal(await page.locator('[data-do=fullscreen]').count(),0)
  const card=page.locator('.updateCard')
  const capture=async name=>{
    if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})
  }
  await capture('settings')
  await tap('updates')
  assert.match(await card.textContent(),/connection/)
  await tap('checkUpdate')
  assert.match(await card.textContent(),/up to date/)
  await tap('checkUpdate')
  assert.match(await card.textContent(),/1.2.3/)
  await capture('found')
  await tap('downloadUpdate')
  assert.match(await card.textContent(),/could not be verified/)
  assert.equal(await page.locator('[data-do=installUpdate]').count(),0)
  await tap('checkUpdate')
  await tap('downloadUpdate')
  assert.match(await card.textContent(),/47%/)
  await capture('progress')
  assert.equal(await back(),false)
  await tap('updates')
  assert.match(await card.textContent(),/47%/)
  await page.evaluate(()=>window.updatesTest.finish())
  assert.match(await card.textContent(),/Ready to install/)
  assert.equal(await page.evaluate(()=>window.updatesTest.installs),0)
  await capture('ready')
  await tap('installUpdate')
  assert.match(await card.textContent(),/Allow installs/)
  await tap('installUpdate')
  assert.match(await card.textContent(),/Installer opened/)
  assert.equal(await page.evaluate(()=>window.updatesTest.downloads),2)
  assert.equal(await back(),false)
  assert.equal(await back(),false)
  assert.equal(await back(),true)
  await page.reload()
  await page.locator('[data-do=settings]').waitFor()
  assert.equal(await page.evaluate(saveKey=>JSON.parse(localStorage[saveKey]).party.length,saveKey),1)
  assert.equal(await page.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).length),0)
  assert.deepEqual(errors,[])
  // Android uses the release configuration and the native Google picker.
  // Simulate cancellation, without contacting any production provider.
  const webClientId='123-test.apps.googleusercontent.com'
  await page.route('https://raw.githubusercontent.com/**/public/firebase-config.json',route=>route.fulfill({
    headers:{'Access-Control-Allow-Origin':'*'},json:{webClientId,apiKey:'demo',appId:'1:123:web:abcd',
      databaseURL:'https://demo-valley-default-rtdb.firebaseio.com',authDomain:'demo-valley.firebaseapp.com',projectId:'demo-valley'}
  }))
  await page.evaluate(()=>{
    Capacitor.PluginHeaders=[{name:'GoogleAccount',methods:[{name:'signIn',rtype:'promise'}]}]
    Capacitor.nativePromise=async(plugin,method,options)=>{
      window.picker={plugin,method,options}
      throw Error('Cancelled')
    }
  })
  await tap('settings')
  await tap('account')
  await tap('cloud-login')
  await page.getByText(/Google sign-in failed or was cancelled/).waitFor()
  assert.deepEqual(await page.evaluate(()=>window.picker),{plugin:'GoogleAccount',method:'signIn',options:{clientId:webClientId}})
  assert.equal(await page.evaluate(()=>localStorage.getItem('wildkin/2/active')),null)
  assert.deepEqual(errors,[])
  console.log('Native Google sign-in bridge and cancellation passed.')
  console.log(`${files.length} packaged files verified. Offline start, companion choice, Back, simulated update flow, settings and save reload passed.`)
}finally{await browser.close()}
