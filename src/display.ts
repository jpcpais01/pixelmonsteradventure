// The playfield is always wide on a touch device, even where an installed
// web app is denied the orientation API (notably iOS). Canvas and controls
// use the same local coordinates. No second renderer or page reload.
export const mobile=matchMedia('(pointer:coarse)').matches ||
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
const installed=matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ||
  !!(navigator as Navigator&{standalone?:boolean}).standalone
export const canExpand=mobile&&!installed&&!!(doc.fullscreenEnabled||root.webkitRequestFullscreen)
export const expanded=()=>!!(doc.fullscreenElement||doc.webkitFullscreenElement)
async function lockWide(){
  const device=screen.orientation as ScreenOrientation&{lock?:(value:string)=>Promise<void>}
  try{await device?.lock?.('landscape')}catch{/* The rotated layout stays active. */}
}
export async function expand(){
  if(!expanded()&&!installed){
    if(doc.fullscreenEnabled){
      try{await root.requestFullscreen({navigationUI:'hide'})}catch{return false}
    }else if(root.webkitRequestFullscreen){
      try{await root.webkitRequestFullscreen()}catch{return false}
    }else return false
  }
  await lockWide()
  return true
}
export async function toggleDisplay(){
  if(!expanded())return expand()
  try{
    if(doc.exitFullscreen)await doc.exitFullscreen()
    else await doc.webkitExitFullscreen?.()
    return true
  }catch{return false}
}
export function installDisplay(){
  if(!mobile)return
  if(installed){void lockWide();return}
  // A browser needs a trusted gesture. Leave text entry and preference
  // controls alone, and respect an explicit exit from fullscreen.
  const first=(e:MouseEvent)=>{
    if(!e.isTrusted||(e.target as Element)?.closest('input,[data-do="fullscreen"]'))return
    window.removeEventListener('click',first,true)
    void expand()
  }
  if(canExpand)window.addEventListener('click',first,true)
  const changed=()=>{
    const button=document.querySelector<HTMLButtonElement>('[data-do="fullscreen"]')
    if(button)button.textContent=expanded()?'Exit fullscreen':'Fullscreen'
  }
  doc.addEventListener('fullscreenchange',changed)
  doc.addEventListener('webkitfullscreenchange',changed)
}
