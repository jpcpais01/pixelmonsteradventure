// Run only with local Firebase Auth, Firestore and RTDB emulators.
import assert from 'node:assert/strict'
import {initializeApp,deleteApp} from 'firebase/app'
import {getAuth,connectAuthEmulator,GoogleAuthProvider,signInWithCredential} from 'firebase/auth'
import {terminate,getFirestore,connectFirestoreEmulator,doc,getDoc,setDoc,serverTimestamp} from 'firebase/firestore/lite'
import {getDatabase,connectDatabaseEmulator,ref,get,set,remove,goOffline} from 'firebase/database'
import {WorldRoom} from '../src/realtime.ts'
import {walkVisitors} from '../src/visitors.ts'
import {setTimeout as wait} from 'node:timers/promises'

const projectId='demo-wildlands',apps=[],clients=[]
const run=Date.now()
async function client(i){
  const app=initializeApp({projectId,apiKey:'demo',databaseURL:'https://demo-wildlands-default-rtdb.firebaseio.com'},'keeper'+i)
  apps.push(app)
  const auth=getAuth(app),store=getFirestore(app),db=getDatabase(app)
  connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true})
  connectFirestoreEmulator(store,'127.0.0.1',8188)
  connectDatabaseEmulator(db,'127.0.0.1',9000)
  if(i===0){
    await assert.rejects(getDoc(doc(store,'players','other')))
    await assert.rejects(get(ref(db,'world')))
  }
  const id=JSON.stringify({sub:'keeper'+run+'-'+i,email:'test'+run+'-'+i+'@example.com',email_verified:true})
  const {user}=await signInWithCredential(auth,GoogleAuthProvider.credential(id))
  const g={hero:{x:12*i,y:30,angle:0},pet:{x:12*i+5,y:50,angle:0},level:4,
    save:{character:{name:'Rowan'+i,job:0,style:1,hair:0,skin:0},gear:{items:[],equipped:Array(8).fill(-1)}},
    party:[{id:2,level:5}],visitors:new Map()}
  const room=new WorldRoom(db,user.uid,g,()=>{})
  return {uid:user.uid,db,store,g,room}
}
async function until(fn){
  for(let n=0;n<200;n++){if(fn())return;await wait(60)}
  throw Error('Timed out '+fn+' '+clients.map(c=>[c.room.joined,c.room.count,c.room.error]).join(' | '))
}
try{
  for(let i=0;i<11;i++)clients.push(await client(i))
  const [a,b]=clients
  const mine=doc(a.store,'players',a.uid),theirs=doc(b.store,'players',a.uid)
  const record={state:'{"created":true}',revision:1,updated:serverTimestamp()}
  await setDoc(mine,record)
  assert.equal((await getDoc(mine)).data().revision,1)
  await assert.rejects(setDoc(mine,record))
  await assert.rejects(getDoc(theirs))
  await assert.rejects(setDoc(theirs,{...record,revision:2}))
  const writes=await Promise.allSettled([1,2].map(n=>setDoc(mine,{...record,state:JSON.stringify({n}),revision:2})))
  assert.equal(writes.filter(w=>w.status==='fulfilled').length,1)
  console.log('Private Firestore saves, revision checks and anonymous access passed')
  for(const c of clients.slice(0,10)){c.room.join();await until(()=>c.room.joined)}
  await until(()=>clients.slice(0,10).every(c=>c.g.visitors.size===9))
  const outsider=clients[10]
  outsider.room.join()
  await until(()=>outsider.room.error.includes('full'))
  const slot=(await get(ref(a.db,'world/0'))).val()
  await assert.rejects(set(ref(outsider.db,'world/10'),{...slot,uid:outsider.uid,at:{'.sv':'timestamp'}}))
  await assert.rejects(set(ref(b.db,'world/0'),{...slot,uid:b.uid,at:{'.sv':'timestamp'}}))
  await assert.rejects(remove(ref(b.db,'world/0')))
  a.g.hero.x=71;a.room.wave()
  await until(()=>b.g.visitors.get(0)?.tx===71&&b.g.visitors.get(0)?.waveUntil>Date.now())
  walkVisitors(b.g.visitors,1/60)
  assert.ok(b.g.visitors.get(0).x>0&&b.g.visitors.get(0).x<71)
  assert.equal(b.g.visitors.get(0).id,2)
  goOffline(a.db)
  await until(()=>b.g.visitors.size===8)
  outsider.room.join()
  await until(()=>outsider.room.joined&&b.g.visitors.size===9)
  console.log('10 keepers, full server, denied writes, movement, wave and disconnect replacement passed')
}finally{
  await Promise.all(clients.map(c=>c.room.leave()))
  await Promise.all(clients.map(c=>terminate(c.store)))
  await Promise.all(apps.map(app=>deleteApp(app)))
}

// The Node RTDB SDK leaves its internal timers alive after a forced outage.
process.exit(0)
