// The playfield is always wide on a touch device, even where an installed
// web app is denied the orientation API (notably iOS). Canvas and controls
// use the same local coordinates. No second renderer or page reload.
// The Android activity owns rotation and immersive mode. Avoid asking
// the WebView for a second, gesture-dependent fullscreen session.
export const nativeAndroid=(window as Window & {
  Capacitor?:{getPlatform?:()=>string}
}).Capacitor?.getPlatform?.()==='android'
export const mobile=nativeAndroid||matchMedia('(pointer:coarse)').matches ||
  (navigator.maxTouchPoints>0&&matchMedia('(hover:none)').matches)
export const screenBox={width:innerWidth,height:innerHeight,turned:false}
export function measureDisplay(){
  const turned=mobile&&innerHeight>innerWidth
  const w=turned?innerHeight:innerWidth,h=turned?innerWidth:innerHeight
  const changed=w!==screenBox.width||h!==screenBox.height||turned!==screenBox.turned
  screenBox.width=w;screenBox.height=h;screenBox.turned=turned
  document.body.classList.toggle('mobile',mobile)
  document.body.classList.toggle('turned',turned)
  if(turned){
    document.body.style.width=w+'px';document.body.style.height=h+'px'
  }else if(changed){
    document.body.style.removeProperty('width');document.body.style.removeProperty('height')
  }
  return changed
}
export function localPoint(e:Pick<PointerEvent,'clientX'|'clientY'>){
  return screenBox.turned?{x:e.clientY,y:screenBox.height-e.clientX}:{x:e.clientX,y:e.clientY}
}

type AppleRoot=HTMLElement&{webkitRequestFullscreen?:()=>Promise<void>|void}
type AppleDoc=Document&{webkitFullscreenElement?:Element,webkitExitFullscreen?:()=>Promise<void>|void}
const root=document.documentElement as AppleRoot,doc=document as AppleDoc
// A standalone Android window can still have both system bars. Only
// display-mode fullscreen or a Fullscreen API element indicates immersion.
const immersive=matchMedia('(display-mode: fullscreen)')
const standalone=matchMedia('(display-mode: standalone)').matches ||
  !!(navigator as Navigator&{standalone?:boolean}).standalone
export const canExpand=mobile&&!nativeAndroid&&!!(doc.fullscreenEnabled||root.webkitRequestFullscreen)
export const expanded=()=>!!(doc.fullscreenElement||doc.webkitFullscreenElement)
let optedOut=false
async function lockWide(){
  const device=screen.orientation as ScreenOrientation&{lock?:(value:string)=>Promise<void>}
  try{await device?.lock?.('landscape')}catch{/* The rotated layout stays active. */}
}
async function expand(){
  // Keep the request synchronous with the tap. Waiting for orientation
  // lock first can consume the browser's transient user activation.
  try{
    if(doc.fullscreenEnabled)await root.requestFullscreen({navigationUI:'hide'})
    else if(root.webkitRequestFullscreen)await root.webkitRequestFullscreen()
    else return false
  }catch{return false}
  void lockWide()
  return true
}
export async function toggleDisplay(){
  if(!expanded()){
    optedOut=false
    return expand()
  }
  optedOut=true
  try{
    if(doc.exitFullscreen)await doc.exitFullscreen()
    else await doc.webkitExitFullscreen?.()
    return true
  }catch{optedOut=false;return false}
}
export function installDisplay(){
  if(!mobile||nativeAndroid)return
  // A launch from the home screen may already be immersive. A previous
  // installation can also keep an older standalone manifest for some time.
  // Some Android shells report the manifest's fullscreen mode while still
  // presenting a portrait window. Try element fullscreen in that case too.
  const needsRequest=()=>canExpand&&!expanded()&&(!immersive.matches||innerHeight>innerWidth)
  const resume=()=>{
    if(doc.hidden||optedOut)return
    if(standalone||immersive.matches||expanded())void lockWide()
    if(needsRequest())arm()
  }
  function arm(){
    window.addEventListener('click',first,true)
    window.addEventListener('pointerup',release)
  }
  function disarm(){
    window.removeEventListener('click',first,true)
    window.removeEventListener('pointerup',release)
  }
  // Drag steering may finish without a click. Run after the canvas has
  // resolved the release in its original orientation.
  function release(e:PointerEvent){
    if(e.target===document.getElementById('world'))first(e)
  }
  let retries=1
  function first(e:MouseEvent){
    if(!e.isTrusted||(e.target as Element)?.closest('input,#login,[data-do="fullscreen"]'))return
    disarm()
    if(optedOut||!needsRequest())return
    void expand().then(ok=>{
      // Avoid retrying on the synthetic click from the same touch.
      if(!ok&&retries>0){
        retries--
        setTimeout(arm,350)
      }
    })
  }
  const changed=()=>{
    if(expanded()||immersive.matches)disarm()
    const button=document.querySelector<HTMLButtonElement>('[data-do="fullscreen"]')
    if(button)button.textContent=expanded()?'Exit fullscreen':'Fullscreen'
  }
  doc.addEventListener('fullscreenchange',changed)
  doc.addEventListener('webkitfullscreenchange',changed)
  doc.addEventListener('visibilitychange',resume)
  window.addEventListener('pageshow',e=>{if(e.persisted)resume()})
  resume()
}
