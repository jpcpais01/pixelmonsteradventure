import {dye} from './ascend'
import {forgeheart,ashveil,mosshelm} from './guardians'
import {relics} from './relics'
import {kilnox,flitash,glasscoil,brinicle,sootling} from './volcanic'
import {hart,ray} from './vale'
import type {Character} from '../progression'
import type {Gear} from '../gear'
import {outfitKey} from '../wornGear'
import {appearanceKey} from '../characterArt'
import {Rig,Transition,type Ascension,type Motion} from './rig'
import {Studio,upload,type Look,type Model,type Instance} from './studio'
import {keeper} from './keeper'
import {gale,aster,mount} from './birds'
import {bramble,cinder,emberTip} from './forest'
import {ripple,reefling} from './tide'
import {crag,gloam,sparkfoot} from './highlands'

const creatures=[
  cinder,bramble,ripple,gale,gloam,crag,sparkfoot,reefling,aster,hart,ray,
  kilnox,flitash,glasscoil,brinicle,sootling,forgeheart,ashveil,mosshelm,
  ...[19,20,21].map(id=>(r:Rig,evo:boolean)=>relics(r,id,evo))
]

export function buildModel(id:number,evo:boolean,wings=false,c?:Character,gear?:Gear,ascension?:Ascension,skin=0){
  const rig=new Rig(wings||id<0?undefined:ascension)
  if(rig.ascension)evo=true
  const carrier=id===9?hart:mount
  if(id<0)rig.pose=keeper(rig,c,gear)
  else if(wings&&c){
    // Rider and mount share one depth buffer, shadow map and seat transform.
    let ride!:(motion:Motion)=>void
    const flap=carrier(rig,evo,seat=>{
      const scale=1.15/(id===9?1.42:evo?1.64:1.55)
      seat.sx=seat.sy=seat.sz=scale
      const pose=keeper(rig,c,gear,seat)
      ride=m=>{
        const board=m.travel?.mount??1
        const base=id===9?27.1:22.4
        seat.dy=-15.3*scale*board-base*(1-board)+Math.sin(board*Math.PI)*7
        seat.dx=-(m.travel?.offset??0)
        seat.dz=-1.7*board
        pose(m)
      }
    })
    rig.pose=m=>{flap(m);ride({...m,state:'ride'})}
  }else rig.pose=wings?carrier(rig,evo,()=>{}):creatures[id](rig,evo)
  if(!wings&&id>=0&&(skin||ascension))dye(rig,skin)
  return rig
}
export class Cast {
  studio=new Studio()
  private models=new Map<string,Model>()
  batch:Instance[]=[]
  private transitions=new WeakMap<object,{rig:Rig,blend:Transition}>()
  instance(look:Look,c?:Character,gear?:Gear){
    const {id,evo,state,ascension,skin=0}=look
    const wings=state==='wings'
    const key=[id,+evo,+wings,ascension,skin,c?appearanceKey(c):0,gear?outfitKey(gear):0].join('/')
    let model=this.models.get(key)
    if(!model){
      model=upload(this.studio.gl,buildModel(id,evo,wings,c?{...c}:undefined,gear,ascension,skin))
      if(this.models.size>=creatures.length*2+4){
        const [old,asset]=this.models.entries().next().value!
        asset.dispose()
        this.models.delete(old)
      }
    }else this.models.delete(key)
    this.models.set(key,model)
    return {...look,model}
  }
  add(look:Look,actor:object,dt:number,c?:Character,gear?:Gear){
    const instance=this.instance(look,c,gear)
    const {rig}=instance.model
    let history=this.transitions.get(actor)
    if(!history||rig!==history.rig){
      history={rig,blend:new Transition()}
      this.transitions.set(actor,history)
    }
    instance.transition=history.blend
    instance.transition.dt=dt
    return this.batch.push(instance)-1
  }
  light(i:number){
    const {model,angle}=this.batch[i],tip=emberTip(model.rig)
    if(!tip)return
    const a=tip.id*16+12,v=this.studio.joints[i]
    const x=v[a],y=v[a+1],z=v[a+2],s=Math.sin(angle),c=Math.cos(angle)
    return {x:x*s+z*c,y:(this.batch[i].pitch??.4539905)*(s*z-c*x)-.8910065*y}
  }
}
let active:Cast|null|undefined
export function actorCast(){
  if(active===undefined){
    try{
      active=new Cast()
      const host=active.studio.canvas
      host.addEventListener('webglcontextlost',event=>{
        event.preventDefault()
        active=null
      })
      host.addEventListener('webglcontextrestored',()=>{active=undefined})
    }catch(error){
      console.warn('Using hand-painted sprites',error)
      active=null
    }
  }
  return active
}
