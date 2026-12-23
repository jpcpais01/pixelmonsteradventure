import {chromium} from 'playwright'
import {xiaomi17} from './xiaomi17.mjs'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

import {initializeApp,deleteApp} from 'firebase/app'
import {getAuth,connectAuthEmulator,GoogleAuthProvider,signInWithCredential} from 'firebase/auth'
import {getDatabase,connectDatabaseEmulator,goOffline} from 'firebase/database'
import {getFirestore,connectFirestoreEmulator,doc,getDoc,setDoc,serverTimestamp} from 'firebase/firestore/lite'
import {decodeCloud,saveKey,slotKey} from '../src/save.ts'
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
const tap=async id=>page.locator('[data-do="'+id+'"]').last().tap()
const shot=async label=>{
  if(!process.env.SHOTS)return
  mkdirSync(process.env.SHOTS,{recursive:true})
  await page.waitForTimeout(300)
  await page.screenshot({path:process.env.SHOTS+'/'+label+'.png'})
}
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.log(String(e))})
const legacy=initializeApp(app.options,'old')
const legacyAuth=getAuth(legacy),store=getFirestore(legacy)
connectAuthEmulator(legacyAuth,'http://127.0.0.1:9099',{disableWarnings:true})
connectFirestoreEmulator(store,'127.0.0.1',8188)
const email='willow'+Date.now()+'@example.com'
const id=JSON.stringify({sub:email,email,email_verified:true})
const old=await signInWithCredential(legacyAuth,GoogleAuthProvider.credential(id))
const record=doc(store,'players',old.user.uid),profile=slotKey('demo-wildlands_'+old.user.uid)
const previous=JSON.stringify({created:true,character:{name:'Legacy'},xp:5000,party:[{id:7,level:14,hp:30}],pos:{x:12,y:13}})
await setDoc(record,{revision:1,updated:serverTimestamp(),state:previous})
const signIn=async()=>{
  await page.locator('#login').waitFor()
  assert.equal(await page.locator('.creation,#terrain').count(),0)
  const [chooser]=await Promise.all([page.waitForEvent('popup'),tap('cloud-login')])
  await chooser.waitForLoadState()
  assert.match(chooser.url(),/127.0.0.1:9099/)
  await chooser.getByText(email,{exact:true}).first().click()
  console.log('Google test account selected')
}
try{
  await page.addInitScript(previous=>{localStorage['wildkin/2']=previous},previous)
  await page.goto(url)
  await page.locator('#launch.ready').waitFor()
  await signIn()
  await shot('Loading')
  await page.locator('#launch').waitFor({state:'hidden',timeout:85000})
  await page.locator('.creation').waitFor()
  await page.locator('.cc-name input').fill('Lyra')
  await tap('create');await tap('select1');await tap('choose')
  const save=()=>page.evaluate(k=>JSON.parse(localStorage[k]),profile)
  assert.equal((await save()).xp,0)
  assert.equal((await save()).character.name,'Lyra')
  console.log('Reset legacy device and cloud campaign, auto-joined')
  room.join()
  await tap('settings');await tap('account')
  await page.locator('[data-do=cloud-roster]').waitFor()
  assert.equal(await page.locator('[data-do=cloud-leave],[data-do=cloud-copy]').count(),0)
  // Restore from the cloud if a checkpoint has damaged JSON.
  await page.evaluate(async({state,profile})=>{
    const {keeperState}=await import('/src/account.ts')
    const key='wildkin/3/'+profile
    localStorage[key]='{'
    localStorage[key+'/revision']='2'
    if(keeperState(profile,{revision:2,state}).state!==state)throw Error('Failed to recover cloud checkpoint')
    localStorage.removeItem(key)
    localStorage.removeItem(key+'/revision')
  },{state:JSON.stringify(await save()),profile:'broken-local-copy'})
  await tap('cloud-save')
  await page.getByText(/saved to your Google account/i).waitFor()
  const state=(await getDoc(record)).data().state
  assert.equal(JSON.parse(decodeCloud(state)).party.length,1)
  await shot('Joined')
  room.wave()
  await tap('cloud-wave')
  await shot('Wave')
  await page.locator('.worldBadge').tap()
  await tap('cloud-roster')
  await page.locator('.visitorList').getByText('Mina').waitFor()
  await shot('Roster')
  await tap('cloud-back')
  await tap('close')
  await tap('trackQuest')
  await page.locator('.routeCue').waitFor()
  // Tap immediately. A screenshot and a multi-frame stability wait on a
  // software GPU can let this short quest reach combat before the tap.
  const cue=await page.locator('.routeCue').boundingBox()
  await page.touchscreen.tap(cue.x+cue.width-15,cue.y+cue.height/2)
  await page.locator('.routeCue').waitFor({state:'hidden'})
  await page.waitForTimeout(300)
  assert.equal(await page.locator('#hud.roaming').count(),1)
  console.log('Stopped guided movement on foot')
  await page.context().setOffline(true)
  await page.locator('#launch').waitFor()
  assert.equal(await page.locator('#hud').evaluate(el=>el.inert),true)
  await page.context().setOffline(false)
  await page.locator('#launch').waitFor({state:'hidden'})
  await tap('account')
  await tap('cloud-logout')
  await Promise.all([page.waitForNavigation(),tap('cloud-signout')])
  await page.locator('#login').waitFor()
  console.log('Saved, met another player, paused offline, resumed, signed out')
  await page.close()
  page=await browser.newPage(xiaomi17)
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url)
  await signIn()
  await page.locator('#launch').waitFor({state:'hidden',timeout:85000})
  await page.locator('[data-do=settings]').waitFor()
  assert.equal((await save()).party.length,1)
  assert.equal((await save()).character.name,'Lyra')
  assert.deepEqual(errors,[])
  console.log('Second device restored current campaign automatically')
}catch(e){
  console.log((await page.locator('body').innerText()).slice(-400))
  throw e
}finally{await room.leave();goOffline(db);await deleteApp(app);await deleteApp(legacy);await browser.close()}
process.exit(0)
