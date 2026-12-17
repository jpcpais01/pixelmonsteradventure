import {chromium} from 'playwright'
import {xiaomi17} from './xiaomi17.mjs'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

import {initializeApp,deleteApp} from 'firebase/app'
import {getAuth,connectAuthEmulator,GoogleAuthProvider,signInWithCredential} from 'firebase/auth'
import {getDatabase,connectDatabaseEmulator,goOffline} from 'firebase/database'
import {WorldRoom} from '../src/realtime.ts'
const app=initializeApp({projectId:'demo-wildlands',apiKey:'demo',databaseURL:'https://demo-wildlands-default-rtdb.firebaseio.com'})
const auth=getAuth(app),db=getDatabase(app)
connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true})
connectDatabaseEmulator(db,'127.0.0.1',9000)
const {user}=await signInWithCredential(auth,GoogleAuthProvider.credential(JSON.stringify({sub:'mina',email:'mina@example.com',email_verified:true})))
const other={hero:{x:65,y:30,angle:2.5},pet:{x:94,y:50,angle:3},level:12,
  save:{character:{name:'Mina',job:1,style:2,hair:5,skin:0},gear:{items:[],equipped:Array(8).fill(-1)}},
  party:[{id:5,level:5}],visitors:new Map()}
const room=new WorldRoom(db,user.uid,other,()=>{})
const url='http://127.0.0.1:3033'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
// The local RTDB WebSocket bypasses any host proxy used by Chromium.
for(const key of ['HTTP_PROXY','HTTPS_PROXY','http_proxy','https_proxy'])delete process.env[key]
let page=await browser.newPage(xiaomi17)
page.setDefaultTimeout(40000)
page.on('requestfailed',r=>console.log('failed',r.url().split('?')[0]))
const tap=async id=>page.locator('[data-do="'+id+'"]').last().tap()
const shot=async label=>{
  if(!process.env.SHOTS)return
  mkdirSync(process.env.SHOTS,{recursive:true})
  await page.waitForTimeout(300)
  await page.screenshot({path:process.env.SHOTS+'/'+label+'.png'})
}
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.log(String(e))})
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,170))})
try{
  await page.goto(url)
  await page.locator('.creation').waitFor()

  await tap('create');await tap('select1');await tap('choose')
  await tap('settings');await tap('account')
  await page.locator('[data-do=cloud-login]').waitFor()

  const popup=page.waitForEvent('popup')
  await tap('cloud-login')
  const chooser=await popup
  await chooser.waitForLoadState()
  assert.match(chooser.url(),/127.0.0.1:9099/)
  await chooser.getByText('Add new account',{exact:false}).first().click({timeout:5000})
  const email='willow'+Date.now()+'@example.com'
  await chooser.locator('#email-input').fill(email)
  await chooser.locator('#sign-in').click()
  console.log('Google test account selected')
  await page.locator('[data-do=cloud-copy]').waitFor()
  await shot('Choose')
  await Promise.all([page.waitForNavigation(),tap('cloud-copy')])
  await page.locator('[data-do=settings]').waitFor()
  const profile=await page.evaluate(()=>localStorage['wildkin/2/active'])
  assert.match(profile,/^demo-wildlands_/)
  await tap('settings');await tap('account')
  await tap('cloud-save')
  await page.getByText(/saved to your Google account/i).waitFor()
  room.join()
  await tap('cloud-join')
  await page.locator('[data-do=cloud-wave]').waitFor()
  await page.locator('[data-do=cloud-roster]').waitFor()
  await shot('Joined')
  room.wave()
  await tap('cloud-wave')
  await shot('Wave')
  await tap('account')
  await tap('cloud-leave')
  await tap('cloud-logout')
  await Promise.all([page.waitForNavigation(),tap('cloud-signout')])
  await page.locator('[data-do=settings]').waitFor()
  assert.equal(await page.evaluate(()=>localStorage.getItem('wildkin/2/active')),null)
  assert.ok(await page.evaluate(()=>JSON.parse(localStorage['wildkin/2']).party.length===1))
  await page.close()
  page=await browser.newPage(xiaomi17)
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url)
  await page.locator('.creation').waitFor()
  await tap('account')
  await page.locator('[data-do=cloud-login]').waitFor()
  await shot('SignIn')
  const [restored]=await Promise.all([page.waitForEvent('popup'),tap('cloud-login')])
  await restored.getByText(email,{exact:true}).first().click()
  await tap('cloud-restore')
  await Promise.all([page.waitForNavigation(),tap('cloud-load')])
  await page.locator('[data-do=settings]').waitFor()
  assert.equal(await page.evaluate(()=>localStorage['wildkin/2/active']),profile)
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage['wildkin/2/'+localStorage['wildkin/2/active']]).party.length),1)
  assert.deepEqual(errors,[])
  console.log('Login, separate guest slot, save, join, wave, leave, logout and restore passed')
}catch(e){
  console.log((await page.locator('body').innerText()).slice(-400))
  throw e
}finally{await room.leave();goOffline(db);await deleteApp(app);await browser.close()}
process.exit(0)
