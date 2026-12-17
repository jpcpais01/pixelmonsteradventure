import {Soundbank} from './soundbank'

export const channels=['music','ambience','sfx'] as const
export type Channel=typeof channels[number]
const settingsKey='wildkin/audio'

// Notes are MIDI pitches. Each bar starts with the bass and three upper voices.
// The melody is a separate line of [eighth, pitch, length in eighths] phrases.
type Phrase = [number, number, number][]
const chords = {
  G: [43, 59, 62, 67], D: [38, 57, 62, 66], E: [40, 55, 59, 64],
  C: [36, 55, 60, 64], A: [45, 57, 60, 64], B: [35, 54, 59, 62],
  F: [42, 57, 62, 66], S: [38, 57, 62, 67], I: [47, 55, 62, 67],
  H: [35, 54, 59, 63]
}
type Chord = keyof typeof chords
const valley: Chord[] = [
  'G','F','E','C','A','I','C','D', 'G','D','E','C','I','A','S','G',
  'B','C','G','D','A','C','S','D', 'E','C','I','D','E','A','D','G'
]
const song: Phrase[] = [
  [[2,67,2],[4,71,3],[7,74,1]], [[0,76,2],[2,74,4],[6,69,2]],
  [[0,71,5],[5,69,1],[6,67,2]], [[0,64,5]],
  [[1,64,1],[2,67,1],[3,69,2],[5,72,3]], [[0,71,4],[4,67,2],[6,62,2]],
  [[0,64,3],[3,67,1],[4,69,3]], [[0,66,4],[6,62,1],[7,64,1]],
  [[0,67,3],[3,69,1],[4,71,2],[6,74,2]], [[0,76,2],[2,74,3],[5,69,2]],
  [[0,71,3],[3,74,1],[4,79,3]], [[0,76,5],[6,72,2]],
  [[0,71,3],[3,69,1],[4,67,3]], [[0,64,3],[3,67,1],[4,69,3]],
  [[0,62,2],[2,67,2],[4,66,3]], [[0,67,6]],
  [], [[4,67,1],[5,72,1],[6,76,2]], [], [[3,69,2],[5,74,1],[6,78,2]],
  [[0,76,5],[6,72,2]], [[0,67,3],[3,64,1],[4,62,3]],
  [[2,69,2],[4,67,3]], [[0,66,4],[5,62,1],[6,66,2]],
  [[0,67,2],[2,71,2],[4,76,3]], [[0,74,3],[3,72,1],[4,67,3]],
  [[2,71,2],[4,74,2],[6,79,2]], [[0,78,5],[6,74,2]],
  [[0,76,3],[3,74,1],[4,71,2]], [[0,72,3],[3,71,1],[4,69,3]],
  [[0,66,2],[2,62,2],[4,69,3]], [[0,67,6]]
]
const chase: Chord[] = ['E','C','G','D','E','A','C','H','E','G','A','D','C','A','E','H']
const call: Phrase[] = [
  [[0,64,2],[3,71,1],[4,76,3]], [[0,74,2],[2,72,2],[5,67,2]],
  [[0,71,3],[3,69,1],[4,67,2]], [[0,66,4],[6,62,2]],
  [[0,64,2],[3,71,1],[4,76,2],[6,79,2]], [[0,76,3],[3,72,1],[4,69,2]],
  [[0,67,2],[2,72,2],[4,76,2]], [[0,75,4],[6,71,1],[7,69,1]],
  [[0,67,4],[4,64,2]], [[0,62,2],[3,67,1],[4,71,2]],
  [[0,72,2],[3,76,1],[4,81,3]], [[0,78,4],[4,74,2]],
  [[0,76,3],[3,74,1],[4,72,2]], [[0,69,2],[3,72,1],[4,76,2]],
  [[0,71,3],[3,67,1],[4,64,2]], [[0,63,4],[5,59,1],[6,63,2]]
]
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)
type Cue = 'beacon'|'lighthouse'|'call'|'step-wood'|'link'|'dodge'|'tap'|'heal'|'buff'|'bolt'|'capture'|'fail'|'summon'|'win'|'lose'|'xp'|'evolve'|'hit'|'step'|'attack'|'pickup'|'open'
const jingles: Partial<Record<Cue, number[]>> = {
  beacon: [74,81,83], lighthouse: [62,69,74,81,83,86],
  tap: [74], open: [67,74], pickup: [76,83], xp: [79,83,86],
  heal: [67,71,74,79], buff: [57,64,69,76], summon: [59,66,71,74],
  capture: [67,74,79,83,86], fail: [65,62], win: [67,71,74,79,78,81,79],
  lose: [67,66,62,59], evolve: [55,62,67,71,74,76,79,83,86,91]
}

// Revoice the existing recordings for the southern creatures and relics. Keep each
// strike to one main sample so a full team stays within the mixer budget.
const remixedVoices=[
  {call:5,rate:.86,attacks:['5','0','7-2'],pitch:[.91,.79,.84]},
  {call:3,rate:1.16,attacks:['3','0','8-2'],pitch:[1.14,1.21,1.06]},
  {call:4,rate:1.22,attacks:['8','4','6-2'],pitch:[1.19,1.13,1.14]},
  {call:7,rate:.93,attacks:['7','2','7-2'],pitch:[.88,.84,1.1]},
  {call:1,rate:1.08,attacks:['5','7-1','1'],pitch:[1.17,.95,1.24]},
  {call:5,rate:.76,attacks:['5','7','0'],pitch:[1.15,.84,.78]},
  {call:4,rate:.91,attacks:['4','8-1','4'],pitch:[1.23,.86,.75]},
  {call:1,rate:.78,attacks:['1','5','1'],pitch:[.91,.73,.75]},
  {call:8,rate:1.28,attacks:['8','8-2','8-1'],pitch:[1.31,1.14,1.21]},
  {call:6,rate:.82,attacks:['6','6-1','6-2'],pitch:[1.14,.91,.85]},
  {call:7,rate:1.14,attacks:['7','7-1','2'],pitch:[1.18,.85,1.12]}
]
type Voice = OscillatorType | PeriodicWave

/** Safe to construct before the first gesture. Audio never gates gameplay. */
export class Sound {
  private ctx?: AudioContext
  private samples?: Soundbank
  private ambience=true
  private environment:[number,boolean,number,number,number]=[0,false,300,0,0]

  // Bank distance controls the stream. Eastward travel brings up the surf.
  scene(area:number,night:boolean,riverDistance:number,side:number,heroX=0){
    this.environment=[area,night,riverDistance,side,heroX]
    this.samples?.position(...this.environment)
    this.samples?.update(this.music,this.ambience,this.fight)
  }
  private score!: GainNode
  private effects!: GainNode
  private wind!: GainNode
  private noise!: AudioBuffer
  private reed!: PeriodicWave
  private string!: PeriodicWave
  private music = true
  private sfx = true
  private fight = false
  private timer?: number
  private phase = 0
  private next = 0
  private bird = 0
  private lastStep = -1
  private lastHit = -1

  unlock(): void {
    if (!this.ctx) {
      if (typeof AudioContext === 'undefined') return
      try {
        this.init(new AudioContext({ latencyHint: 'interactive' }))
      } catch {
        return
      }
    }
    const ctx = this.ctx
    if (ctx && ctx.state !== 'running' && !document.hidden && (this.music || this.sfx || this.ambience))
      void ctx.resume().catch(() => {})
  }

  // Keep the last audible level for one-tap unmute. The old mix is 100%.
  footsteps=true
  private levels={music:100,ambience:100,sfx:100}

  restore(defaults:Record<Channel,boolean>){
    let saved:Partial<Record<Channel,{level:number,enabled:boolean}>>&{footsteps?:boolean}={}
    try{saved=JSON.parse(localStorage.getItem(settingsKey)??'{}')??{}}catch{}
    this.footsteps=saved.footsteps!==false
    for(const channel of channels){
      const entry=saved[channel]
      this[channel]=typeof entry?.enabled==='boolean'?entry.enabled:defaults[channel]
      if(entry&&Number.isInteger(entry.level)&&entry.level>0&&entry.level<=100)
        this.levels[channel]=entry.level
    }
    this.sync()
  }

  remember(){
    // Audio preferences are independent of checkpoints and party state.
    const entries=channels.map(key=>[key,{level:this.levels[key],enabled:this[key]}])
    try{localStorage.setItem(settingsKey,JSON.stringify({...Object.fromEntries(entries),footsteps:this.footsteps}))}catch{}
  }

  volume(key:Channel){return this[key]?this.levels[key]:0}

  toggle(key:Channel){
    this.setVolume(key,this[key]?0:this.levels[key])
  }

  setVolume(key:Channel,percent:number){
    const value=Math.max(0,Math.min(100,Math.round(percent)))
    if(!Number.isFinite(value)||this.volume(key)===value)return
    const enabled=value>0,changed=enabled!==this[key]
    this[key]=enabled
    if(enabled)this.levels[key]=value
    if(changed)this.sync()
    else this.adjust(key)
  }

  private adjust(key:Channel){
    if(!this.ctx)return
    const bus=key==='music'?this.score:key==='ambience'?this.wind:this.effects
    const base=key==='music'?.76:key==='ambience'?(this.fight?.16:.64):1
    const gain=base*this.volume(key)/100
    bus.gain.setTargetAtTime(gain,this.ctx.currentTime,.018)
  }

  battle(active: boolean): void {
    if (active === this.fight) return
    this.samples?.stopCall()
    this.fight = active
    this.phase = 0
    // Allow the previous harmony to decay into the new downbeat.
    this.next = (this.ctx?.currentTime ?? 0) + .21
    this.sync()
  }

  private init(ctx: AudioContext) {
    this.ctx = ctx
    const master = ctx.createGain()
    master.gain.value = .52
    const limiter=ctx.createDynamicsCompressor()
    limiter.threshold.value=-8
    limiter.ratio.value=8
    limiter.knee.value=6
    limiter.attack.value=.004
    limiter.release.value=.15
    master.connect(limiter).connect(ctx.destination)
    // Short, dark stereo echoes give the plucked strings a little space.
    this.score = ctx.createGain()
    this.effects = ctx.createGain()
    this.wind = ctx.createGain()
    for (const bus of [this.score, this.effects, this.wind]) {
      bus.gain.value = 0
      bus.connect(master)
    }
    for (const side of [-1, 1]) {
      const delay = ctx.createDelay()
      delay.delayTime.value = .161 + side * .038
      const damp = ctx.createBiquadFilter()
      damp.frequency.value = 1950
      const send = ctx.createGain()
      send.gain.value = .16
      const pan = ctx.createStereoPanner()
      pan.pan.value = side * .7
      this.score.connect(delay)
      this.effects.connect(delay)
      delay.connect(damp).connect(send).connect(pan).connect(master)
      send.connect(delay)
    }
    const wave = (harmonics: number[]) =>
      ctx.createPeriodicWave(new Float32Array(harmonics.length), Float32Array.from(harmonics))
    this.reed = wave([0,1,.16,.085,.02,.018])
    this.string = wave([0,1,.46,.24,.14,.08,.04,.018])
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    this.samples=new Soundbank(ctx,this.score,this.effects,this.wind)
    this.samples.position(...this.environment)
    document.addEventListener('visibilitychange', this.sync)
    this.sync()
  }

  private paused=false
  setPaused(value:boolean){this.paused=value;this.sync()}

  private sync = () => {
    const ctx = this.ctx
    if (!ctx) return
    for(const key of channels)this.adjust(key)
    this.samples?.update(this.music,this.ambience,this.fight)
    if(this.sfx)this.samples?.warm()
    if (this.paused || document.hidden || !(this.music || this.sfx || this.ambience)) {
      window.clearInterval(this.timer)
      this.timer = undefined
      void ctx.suspend().catch(() => {})
    } else if (this.timer === undefined) {
      void ctx.resume().catch(() => {})
      this.timer = window.setInterval(this.schedule, 85)
      this.schedule()
    }
  }

  private tone(bus: GainNode, at: number, freq: number, length: number, level: number,
               voice: Voice = 'sine', attack = .008, end = freq, sustain = 0) {
    const ctx = this.ctx!
    const osc = ctx.createOscillator()
    if (typeof voice === 'string') osc.type = voice as OscillatorType
    else osc.setPeriodicWave(voice)
    osc.frequency.setValueAtTime(freq, at)
    if (end !== freq) osc.frequency.exponentialRampToValueAtTime(end, at + length)
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0, at)
    amp.gain.linearRampToValueAtTime(level, at + attack)
    if (sustain) amp.gain.linearRampToValueAtTime(level * .76, at + sustain)
    amp.gain.exponentialRampToValueAtTime(.0001, at + length)
    osc.connect(amp).connect(bus)
    osc.start(at)
    osc.stop(at + length)
  }

  private rustle(bus: GainNode, at: number, length: number, freq: number, level: number, rise = .008) {
    const ctx = this.ctx!
    const noise = ctx.createBufferSource()
    noise.buffer = this.noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = freq
    filter.Q.value = .73
    const env = ctx.createGain()
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(level, at + rise)
    env.gain.exponentialRampToValueAtTime(.0001, at + length)
    noise.connect(filter).connect(env).connect(bus)
    noise.start(at, Math.random() * .4, length)
  }

  rift(side:number,id:number,landing:boolean){
    if(!this.ctx||!this.sfx||document.hidden)return
    const at=this.ctx.currentTime,pan=Math.max(-.84,Math.min(.84,side))
    const bus=this.ctx.createGain()
    const position=this.ctx.createStereoPanner()
    position.pan.value=pan
    bus.connect(position).connect(this.effects)
    const pitch=.87+(id*7%11)*.026
    if(landing){
      this.samples?.play('hit',pan,0,.79*pitch,.4)
      this.tone(bus,at,123*pitch,.24,.135,'sine',.011,49)
      return
    }
    this.samples?.play('dodge',pan,0,.95*pitch,.82)
    // Two bands of air: a bright intake and a broad descending rush.
    this.rustle(bus,at,.38,1990*pitch,.12,.07)
    this.rustle(bus,at+.08,.49,533*pitch,.24,.16)
    this.tone(bus,at+.05,388*pitch,.49,.038,'sine',.13,84)
  }

  wing(speed:number){
    if(!this.ctx||document.hidden)return
    const at=this.ctx.currentTime
    if(this.sfx){
      this.rustle(this.effects,at,.48,255,.17-speed*.08,.13)
      this.rustle(this.effects,at+.08,.45,986,.061-speed*.035,.12)
    }
    if(this.ambience&&speed>.1)this.rustle(this.wind,at,1.66,540,.084*speed,.57)
  }

  // Schedule against the audio clock so rendering hitches don't change the tempo.
  private schedule = () => {
    const now = this.ctx!.currentTime
    if (this.next < now) this.next = now + .025
    while (this.next < now + .2) {
      const step = this.phase % 8
      const length = 30 / (this.fight ? 124 : 82)
      if (this.music && !this.samples?.hasScore) this.bar(Math.floor(this.phase / 8), step, this.next, length)
      if (this.ambience && !this.fight && !this.samples?.hasArea) {
        if (step % 3 === 0)
          this.rustle(this.wind, this.next, 1.52, 460 + Math.random() * 400, .065, .68)
        if (this.bird < this.next) {
          this.bird = this.next + 6 + Math.random() * 13
          const pitch = 1320 + Math.random() * 510
          this.tone(this.wind, this.next, pitch, .18, .018, 'sine', .032, pitch * 1.43)
          this.tone(this.wind, this.next + .19, pitch * 1.27, .23, .015, 'sine', .03, pitch * .89)
        }
      }
      this.next += length
      this.phase++
    }
  }

  private bar(index: number, step: number, at: number, length: number) {
    const fast = this.fight
    const bus = this.score
    const progression = fast ? chase : valley
    const n = index % progression.length
    const chord = chords[progression[n]]
    const phrase = (fast ? call : song)[n]
    if (step === 0 || step === 4 || (fast && step === 6)) {
      const bass = chord[0] + (step === 4 && n % 2 ? 12 : 0)
      this.tone(bus, at, hz(bass), length * (fast ? 2 : 5), fast ? .133 : .09, this.reed, .028)
    }
    const pattern = fast ? [1,2,3,1,2,3,1,2] : n % 2 ? [1,3,2,0,1,2,3,0] : [1,2,3,0,2,0,1,3]
    const voice = pattern[step]
    if (voice && (fast || n % 8 !== 7 || step < 3)) {
      const note = chord[voice] + (!fast && n >= 16 && n < 24 && step % 2 ? 12 : 0)
      this.tone(bus, at + .008, hz(note), length * (fast ? 2.4 : 4), step % 2 ? .05 : .068, this.string)
    }
    for (const [pos, pitch, beats] of phrase) {
      if (pos !== step) continue
      const f = hz(pitch)
      const hold = length * beats * .7
      this.tone(bus, at, f * .991, hold + .37, fast ? .076 : .059, this.reed, .061, f * 1.005, hold)
      if (beats > 2) this.tone(bus, at, f * .501, hold + .49, .03, 'triangle', .12, f * .499, hold)
    }
    if (fast) {
      if (step === 0 || step === 3 || step === 6)
        this.tone(bus, at, 143, .39, step ? .13 : .21, 'sine', .004, 47)
      if (step === 2 || step === 6) this.rustle(bus, at, .23, 1000, .13)
      if (step % 2) this.rustle(bus, at, .12, 3400, .036)
    }
  }

  strike(species:number,move:0|1|2,pan:number,duration:number,bounce=false){
    if(!this.ctx||!this.sfx||document.hidden)return
    const voice=remixedVoices[species-11]
    if(voice){
      const cue=voice.attacks[move]
      const delay=bounce||cue.includes('-')?0:Math.max(0,duration-.23/voice.pitch[move])
      if(this.samples?.play('attack-'+cue,pan,delay,voice.pitch[move],bounce?.4:move?.79:.69))return
    }
    // Retune meadow and coast recordings for the stag and the ray.
    if(species===9||species===10){
      const stag=species===9
      const cue=(stag?['5','6-1','1']:['8','4','8-2'])[move]
      if(this.samples?.play('attack-'+cue,pan,0,stag?.89:move===2?.84:1.13,bounce?.45:.76)){
        if(move===2&&!bounce)this.samples.play(stag?'heal':'link',pan,duration*.75,stag?1.18:.82,.28)
        return
      }
    }
    // Sunspire attacks include their windup, with contact at .30/.50/.65s.
    // Ricochets use just a softer basic attack, without a second full windup.
    if(species>=6&&species<=8&&!bounce){
      const cue='attack-'+species+(move?'-'+move:'')
      if(this.samples?.play(cue,pan,0,1,move?.94:.8))return
    }
    // Each elemental cue includes its own attack and contact sounds.
    // Avoid layering full keeper spell recordings over simultaneous hits.
    const rate=bounce?1.06:[1.035,1,.95][move]
    const level=bounce?.48:move?1:.8
    const delay=Math.max(0,Math.min(.11,duration-.18))
    if(!this.samples?.play('attack-'+species,pan,delay,rate,level))
      this.play('attack',species,pan,delay)
  }

  // A newly lit beacon answers the victory fanfare before the XP cue.
  play(id: Cue, species = 0, pan = 0, delay = id==='beacon' ? .9 : 0): void {
    if (!this.ctx || !this.sfx || document.hidden) return
    const at = this.ctx.currentTime + .004 + delay
    if(id==='step'||id==='step-wood'){
      if(!this.footsteps||at-this.lastStep<.15)return
      this.lastStep=at
      if(this.samples?.play(id,pan,delay,.86+Math.random()*.15,.16+Math.random()*.06))return
      this.rustle(this.effects,at,.14,560+Math.random()*240,.016)
      this.tone(this.effects,at,140+Math.random()*24,.083,.008,'sine',.006,78)
      return
    }
    if(id==='hit'){
      if(at-this.lastHit<.1)return
      this.lastHit=at
    }
    const voice=remixedVoices[species-11]
    if(id==='call'&&voice&&this.samples?.play('call-'+voice.call,pan,delay,voice.rate,.74))return
    if(id==='call'&&(species===9||species===10)){
      const stag=species===9
      if(this.samples?.play(stag?'call-1':'call-8',pan,delay,stag?.83:1.19,.84))return
    }
    const key=id==='attack'||id==='call'?id+'-'+species:id
    if(this.samples?.play(key,pan,delay))return
    if(id==='dodge'||id==='link'){
      this.rustle(this.effects,at,.23,id==='link'?1850:740,.12)
      return
    }
    const bus = this.effects
    const line = jingles[id]
    if (line) {
      const fanfare = id === 'lighthouse' || id === 'win' || id === 'lose' || id === 'evolve'
      const pace = id === 'lose' ? .24 : fanfare ? .137 : .066
      line.forEach((note, i) => {
        const start = at + i * pace
        const quiet = id === 'tap' || id === 'xp'
        const volume = quiet ? .053 : .1
        const length = id === 'tap' ? .115 : fanfare ? .86 : .5
        this.tone(bus, start, hz(note), length, volume, this.reed)
        this.tone(bus, start, hz(note) * .5, length, volume * .68, 'triangle')
      })
      if (id === 'summon' || id === 'heal' || id === 'evolve')
        this.rustle(bus, at, 1.18, 1230, .116, .2)
    } else if (id === 'hit') {
      this.tone(bus, at, 203, .18, .18, 'triangle', .003, 54)
      this.rustle(bus, at, .17, 890, .24, .004)
    } else if (id === 'bolt') {
      this.tone(bus, at, 1090, .34, .095, 'triangle', .023, 139)
      this.rustle(bus, at, .35, 2600, .14, .053)
    } else if (id === 'attack') {
      const [from, to, filter] = [
        [230,75,970], [329,587,650], [380,112,1480],
        [730,1050,2150], [415,196,540], [101,48,325],
        [698,163,2160], [192,84,750], [587,880,1360]
      ][species] ?? [226,93,800]
      this.rustle(bus, at, .42, filter, .21, .075)
      this.tone(bus, at, from, .31, .092, this.reed, .04, to)
    }
  }
}
