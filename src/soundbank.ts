// Vite only emits finished masters. No provider SDK, prompts or keys ship.
const assets=import.meta.glob<string>('./sounds/*.mp3',{
  eager:true,query:'?url&no-inline',import:'default'
})
const urls=new Map(Object.entries(assets).map(([file,url])=>[file.slice('./sounds/'.length,-4),url]))
const zones=['willowbrook','amberwood','ridge','bloomfen','mistwater','sunspire']
type Channel='score'|'area'|'river'
type Layer={id:string,start:number,source:AudioBufferSourceNode,gain:GainNode}
type Slot={wanted?:string,live?:Layer,revision:number}
const volume:Record<string,number>={
  tap:.25,open:.35,step:.24,'step-wood':.3,hit:.38,dodge:.3,link:.4,summon:.39,
  win:.84,lose:.84,evolve:.84,xp:.65,pickup:.53,beacon:.75,lighthouse:.87
}

export class Soundbank {
  private cache=new Map<string,Promise<AudioBuffer|undefined>>()
  private slots:Record<Channel,Slot>={score:{revision:0},area:{revision:0},river:{revision:0}}
  private positionInTrack=new Map<string,number>()
  private currentEffects=new Set<AudioBufferSourceNode>()
  private callRevision=0
  private voice?:{source:AudioBufferSourceNode,gain:GainNode}
  private attacks=0
  private lastAttack=new Map<string,number>()
  private riverVolume:GainNode
  private riverPan:StereoPannerNode
  private balance=0
  private water=0
  private area=0
  private night=false

  constructor(private ctx:AudioContext,private score:GainNode,private effects:GainNode,private ambience:GainNode){
    this.riverPan=ctx.createStereoPanner()
    this.riverVolume=ctx.createGain()
    this.riverVolume.gain.value=0
    this.riverVolume.connect(this.riverPan).connect(ambience)
  }

  private buffer(id:string){
    const url=urls.get(id)
    if(!url)return
    let promise=this.cache.get(id)
    if(!promise){
      promise=fetch(url).then(response=>{
        if(!response.ok)throw Error('Missing audio')
        return response.arrayBuffer()
      }).then(bytes=>this.ctx.decodeAudioData(bytes)).catch(()=>{
        // Broken or unavailable files fall back individually, without a
        // repeated request on every step or frame.
        urls.delete(id)
        this.cache.delete(id)
        console.warn('Audio unavailable for '+id)
        return undefined
      })
      this.cache.set(id,promise)
    }
    return promise
  }

  // Preload short one-shots after the first gesture, two at a time.
  private warmed=false
  warm(){
    if(this.warmed)return
    this.warmed=true
    const ids=[...urls.keys()].filter(id=>!['village','journey','battle','night','river','surf',...zones].includes(id))
    const worker=async()=>{while(ids.length)await this.buffer(ids.shift()!)}
    void worker();void worker()
  }

  private loop(bus:Channel,id?:string){
    const slot=this.slots[bus]
    if(slot.wanted===id)return
    const revision=++slot.revision
    slot.wanted=id
    // Keep only the active scene's long buffers. A fading source holds its
    // own buffer until the end of the fade.
    const fade=bus==='score'?1.15:.8
    const replace=(buffer?:AudioBuffer)=>{
      if(slot.revision!==revision)return
      const now=this.ctx.currentTime,old=slot.live
      if(old){
        if(bus==='score'&&old.id!=='battle')this.positionInTrack.set(old.id,now-old.start)
        old.gain.gain.setTargetAtTime(0,now,fade*.22)
        old.source.stop(now+fade*1.6)
        if(old.id!==id)this.cache.delete(old.id)
        slot.live=undefined
      }
      if(!buffer||!id)return
      const gain=this.ctx.createGain(),source=this.ctx.createBufferSource()
      source.buffer=buffer
      source.loop=true
      gain.gain.value=0
      gain.gain.setTargetAtTime(bus==='score'?.68:.84,now,fade*.27)
      source.connect(gain).connect(bus==='score'?this.score:bus==='area'?this.ambience:this.riverVolume)
      const offset=(this.positionInTrack.get(id)??0)%buffer.duration
      source.start(now,offset)
      slot.live={id,gain,source,start:now-offset}
    }
    if(id&&id===slot.live?.id)return
    if(!id){replace();return}
    const loading=this.buffer(id)
    if(!loading){replace();return}
    void loading.then(buffer=>{
      if(slot.wanted!==id){
        if(slot.live?.id!==id)this.cache.delete(id)
        return
      }
      replace(buffer)
    })
  }

  // Suppress the fallback as soon as a real loop starts loading, so a
  // fresh visit cannot briefly play the synth over a recorded downbeat.
  get hasScore(){return urls.has(this.slots.score.wanted??'')}
  get hasArea(){return urls.has(this.slots.area.wanted??'')}

  position(area:number,night:boolean,riverDistance:number,side:number,heroX=0){
    this.area=area;this.night=night
    // River and coast are far apart, so a single water channel can carry
    // either layer. Keep the waves wide and gradually open up near shore.
    if(area===5){
      const f=Math.min(1,Math.max(0,(heroX-1450)/240))
      this.water=f*f*(3-2*f)
      this.balance=.36-.26*f
      return
    }
    this.water=Math.max(0,1-Math.max(0,riverDistance)/135)**2
    this.balance=.54*Math.max(-1,Math.min(1,side/68))
  }

  update(music:boolean,ambient:boolean,battle:boolean){
    const town=this.area===0
    this.loop('score',music?(battle?'battle':town?'village':'journey'):undefined)
    this.loop('area',ambient?(this.night?'night':zones[this.area]):undefined)
    this.loop('river',ambient&&this.water>.003?(this.area===5?'surf':'river'):undefined)
    const now=this.ctx.currentTime
    this.riverVolume.gain.setTargetAtTime(this.water*.92,now,.25)
    this.riverPan.pan.setTargetAtTime(this.balance,now,.25)
  }

  // A new lead or an immediate battle can supersede a scheduled greeting.
  stopCall(){
    this.callRevision++
    if(!this.voice)return
    const now=this.ctx.currentTime
    this.voice.gain.gain.setTargetAtTime(0,now,.018)
    this.voice.source.stop(now+.09)
    this.voice=undefined
  }

  play(id:string,pan:number,delay=0,rate=1,level=1){
    const pending=this.buffer(id)
    if(!pending)return false
    const when=this.ctx.currentTime+delay
    const attack=id.startsWith('attack-'),call=id.startsWith('call-')
    if(call)this.stopCall()
    const revision=this.callRevision
    void pending.then(buffer=>{
      const now=this.ctx.currentTime
      if(!buffer||document.hidden||now-when>.32||this.currentEffects.size>=14)return
      if(call&&revision!==this.callRevision)return
      if(attack){
        // Identical simultaneous clips can phase against each other.
        if(when-(this.lastAttack.get(id)??-1)<.095||this.attacks>=4)return
        this.lastAttack.set(id,when)
        level/=Math.sqrt(1+this.attacks*.55)
        this.attacks++
      }
      const source=this.ctx.createBufferSource(),gain=this.ctx.createGain()
      source.buffer=buffer
      const moving=id.startsWith('step')||id==='hit'
      source.playbackRate.value=rate*(moving?.963+Math.random()*.074:attack?.987+Math.random()*.026:1)
      gain.gain.value=level*(volume[id]??(attack?.48:call?.54:.72))
      source.connect(gain)
      if(pan){
        const position=this.ctx.createStereoPanner()
        position.pan.value=Math.min(.85,Math.max(-.85,pan))
        gain.connect(position).connect(this.effects)
      }else gain.connect(this.effects)
      this.currentEffects.add(source)
      if(call)this.voice={source,gain}
      source.onended=()=>{
        this.currentEffects.delete(source)
        if(attack)this.attacks--
        if(source===this.voice?.source)this.voice=undefined
      }
      source.start(Math.max(when,now))
    })
    return true
  }
}
