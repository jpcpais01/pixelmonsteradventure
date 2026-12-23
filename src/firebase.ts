import {initializeApp,type FirebaseOptions} from 'firebase/app'
import {getAuth,connectAuthEmulator,GoogleAuthProvider,signInWithPopup,signInWithCredential,signOut,onAuthStateChanged} from 'firebase/auth'
import {getFirestore,connectFirestoreEmulator,doc,getDoc,runTransaction,serverTimestamp} from 'firebase/firestore/lite'
import {getDatabase,connectDatabaseEmulator} from 'firebase/database'
import {registerPlugin} from '@capacitor/core'
import {encodeCloud,decodeCloud} from './save'
import {nativeAndroid} from './display'
import {WorldRoom} from './realtime'
import type {Game} from './game'

const emulate=import.meta.env.DEV&&import.meta.env.VITE_FIREBASE_EMULATORS==='1'
type Config=FirebaseOptions&{webClientId?:string}
export type Snapshot={revision:number,state:string}
const path='https://raw.githubusercontent.com/jpcpais01/pixelmonsteradventure/main/public/firebase-config.json'
async function config():Promise<Config>{
  if(emulate)return {projectId:'demo-wildlands',authDomain:'demo-wildlands.firebaseapp.com',
    apiKey:'demo',databaseURL:'https://demo-wildlands-default-rtdb.firebaseio.com'}
  // The signed APK can be configured after publication. Only read data,
  // never executable code, and only accept Firebase service endpoints.
  const key='wildlands/firebase-config'
  let c:Config
  try{
    const response=await fetch(nativeAndroid?path:'/firebase-config.json',{cache:'no-store',signal:AbortSignal.timeout(9000)})
    if(!response.ok)throw Error()
    c=await response.json()
  }catch{c=JSON.parse(localStorage.getItem(key)||'{}')}
  if(!c.projectId||!c.apiKey||!c.appId||!c.databaseURL||
    !/^[a-z0-9-]+$/.test(c.projectId)||c.authDomain!==c.projectId+'.firebaseapp.com'||
    !/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)?\.(?:firebaseio\.com|firebasedatabase\.app)\/?$/.test(c.databaseURL))
    throw Error('setup')
  try{localStorage.setItem(key,JSON.stringify(c))}catch{/* The online config is already valid. */}
  return c
}

export async function connect(){
  const cfg=await config()
  const app=initializeApp(cfg)
  const auth=getAuth(app),store=getFirestore(app),db=getDatabase(app)
  if(emulate){
    connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true})
    connectFirestoreEmulator(store,'127.0.0.1',8188)
    connectDatabaseEmulator(db,'127.0.0.1',9000)
  }
  await auth.authStateReady()
  const current=()=>{
    if(!auth.currentUser)throw Error('signed-out')
    return auth.currentUser.uid
  }
  const player=()=>doc(store,'players',current())
  return {
    get uid(){return auth.currentUser?.uid},
    get profile(){return cfg.projectId+'_'+current()},
    get email(){return auth.currentUser?.email??'Google account'},
    watch(fn:()=>void){return onAuthStateChanged(auth,fn)},
    logout:()=>signOut(auth),
    room:(g:Game,changed:()=>void)=>new WorldRoom(db,current(),g,changed),
    async login(){
      if(nativeAndroid){
        if(!cfg.webClientId)throw Error('android-setup')
        const plugin=registerPlugin<{signIn(options:{clientId:string}):Promise<{token:string}>}>('GoogleAccount')
        const {token}=await plugin.signIn({clientId:cfg.webClientId})
        await signInWithCredential(auth,GoogleAuthProvider.credential(token))
      }else{
        const provider=new GoogleAuthProvider()
        provider.setCustomParameters({prompt:'select_account'})
        await signInWithPopup(auth,provider)
      }
    },
    async read(){
      const snap=await getDoc(player())
      if(!snap.exists())return {state:'',revision:0}
      const {state,revision}=snap.data() as Snapshot
      return {state:decodeCloud(state),revision}
    },
    async write(state:string,revision:number){
      state=encodeCloud(state)
      const ref=player()
      return runTransaction(store,async tx=>{
        const old=await tx.get(ref)
        if(old.data()?.state===state)return old.data()!.revision as number
        if((old.data()?.revision??0)!==revision)throw Error('conflict')
        tx.set(ref,{state,revision:revision+1,updated:serverTimestamp()})
        return revision+1
      })
    }
  }
}
export type Backend=Awaited<ReturnType<typeof connect>>
