import {existsSync, mkdirSync, writeFileSync, renameSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {soundtrack} from './soundtrack.mjs'

const store='audio-input', destination='src/sounds'

export function requestFor(cue) {
  const music=cue.kind==='music'
  const path=music?'music':'sound-generation'
  const body=music
    ? {model_id:'music_v1',prompt:cue.prompt,force_instrumental:true,music_length_ms:cue.seconds*1000}
    : {model_id:'eleven_text_to_sound_v2',text:cue.prompt,duration_seconds:cue.seconds,
        loop:cue.kind==='ambience',prompt_influence:.42}
  return {url:'https://api.elevenlabs.io/v1/'+path+'?output_format=mp3_44100_128',body}
}

export async function renderCue(cue, key, send=fetch) {
  if(!key)throw Error('Missing ELEVENLABS_API_KEY. Use an environment secret or .env.local.')
  const {url,body}=requestFor(cue)
  const response=await send(url,{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(300000),
    headers:{'xi-api-key':key,'Content-Type':'application/json','Accept':'audio/mpeg'},
    body:JSON.stringify(body)
  })
  // Expose recognized failure codes and counts only. Avoid writing keys,
  // HTTP headers or arbitrary response messages into shell logs.
  if(!response.ok){
    const detail=(await response.json().catch(()=>({})))?.detail
    const code=['quota_exceeded','missing_permissions','invalid_api_key','rate_limit_exceeded','too_many_concurrent_requests'].includes(detail?.status)?detail.status:'request_failed'
    const counts=/(\d+) credits remaining, while (\d+) credits are required/.exec(String(detail?.message))
    const quota=counts?' ('+counts[1]+' remaining, '+counts[2]+' required)':''
    throw Error('ElevenLabs returned HTTP '+response.status+' for '+cue.id+' - '+code+quota)
  }
  if(!response.headers.get('content-type')?.match(/^(audio\/|application\/octet-stream)/i))
    throw Error('Expected audio for '+cue.id)
  const bytes=Buffer.from(await response.arrayBuffer())
  if(bytes.length<1024 || !(bytes.toString('ascii',0,3)==='ID3'||bytes[0]===255&&(bytes[1]&224)===224))
    throw Error('Invalid MP3 response for '+cue.id)
  return bytes
}

function run(cmd,args,input,encoding="utf8"){
  // A local encoder has no reason to inherit a provider credential.
  const env={...process.env}
  delete env.ELEVENLABS_API_KEY
  return execFileSync(cmd,args,{encoding,env,input,maxBuffer:96*1024*1024})
}
function duration(path){
  return Number(run('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',path]).trim())
}
function master(cue,source,out){
  const seconds=duration(source)
  if(!Number.isFinite(seconds)||seconds<cue.seconds*.6||seconds>cue.seconds*1.6)
    throw Error(cue.id+' has an unexpected duration. Check '+source+' before continuing.')
  const effect=cue.kind==='effect'
  const level=cue.kind==='music'?-18:-23
  // Very low rumble can dominate a normalizer, especially in wind, water
  // and impact recordings. Remove it before measuring anything.
  const cutoff=effect?64:cue.kind==='music'?32:92
  const filter=['highpass=f='+cutoff,'highpass=f='+cutoff]
  if(!effect)filter.push('loudnorm=I='+level+':TP=-3:LRA=9')
  filter.push('aresample=44100')
  // Normalize into interleaved floats first, so that loop seams use the
  // decoded sample count and are independent of MP3 padding and timestamps.
  const channels=effect?1:2
  const pcm=run('ffmpeg',['-v','error','-i',source,'-af',filter.join(','),'-vn',
    '-ac',String(channels),'-ar','44100','-f','f32le','pipe:1'],undefined,null)
  const samples=new Float32Array(pcm.buffer,pcm.byteOffset,pcm.length/4)
  // Measure transient cues separately. Integrated loudness is unreliable
  // for UI ticks shorter than a loudness meter's analysis window.
  let start=0
  if(effect){
    let peak=0,power=0,active=0
    for(const n of samples)peak=Math.max(peak,Math.abs(n))
    for(const n of samples){
      if(Math.abs(n)>peak*.014){power+=n*n;active++}
    }
    if(!active)throw Error('Silent effect '+cue.id)
    const gain=Math.min(.79/peak,.14/Math.sqrt(power/active))
    const onset=cue.id==='tap'?.38:.075
    start=Math.max(0,samples.findIndex(n=>Math.abs(n)>=peak*onset)-220)
    for(let i=start;i<samples.length;i++){
      const fade=Math.min(1,(i-start)/48,(samples.length-i)/480)
      samples[i]*=gain*fade
    }
  }
  const blend=effect?0:Math.round(44100*(cue.kind==='music'?1.5:.08))
  const frames=samples.length/channels
  if(frames<Math.max(3500,blend*2))throw Error('Insufficient audio for '+cue.id)
  for(let i=0;i<blend;i++){
    const angle=Math.PI*.5*i/blend
    for(let c=0;c<channels;c++){
      const end=(frames-blend+i)*channels+c
      samples[end]=samples[end]*Math.cos(angle)+samples[i*channels+c]*Math.sin(angle)
    }
  }
  // Leave headroom for MP3 reconstruction even at a crossfade peak.
  let ceiling=0
  for(const sample of samples)ceiling=Math.max(ceiling,Math.abs(sample))
  if(ceiling>.78)for(let i=0;i<samples.length;i++)samples[i]*=.78/ceiling
  const tmp=out+'.part'
  run('ffmpeg',['-v','error','-y','-f','f32le','-ac',String(channels),'-ar','44100',
    '-i','pipe:0','-map_metadata','-1','-c:a','libmp3lame','-b:a',effect?'96k':'128k','-f','mp3',tmp],
    pcm.subarray((start+blend)*channels*4))
  if(!(duration(tmp)>.08))throw Error('Empty master for '+cue.id)
  renameSync(tmp,out)
}

export async function runBatch(args){
  const [mode,...ids]=args
  if(!['plan','generate','import','remaster'].includes(mode))throw Error('Use plan, generate, import or remaster followed by optional cue IDs.')
  for(const id of ids)if(!soundtrack.some(c=>c.id===id))throw Error('Unknown cue '+id)
  const selected=soundtrack.filter(c=>!ids.length||ids.includes(c.id))
  const ready=[],local=[],pending=[]
  for(const cue of selected){
    const out=destination+'/'+cue.id+'.mp3'
    const source=store+'/'+cue.id+'.mp3'
    const job={cue,out,source}
    if(mode==='remaster'&&existsSync(source))local.push(job)
    else if(existsSync(out))ready.push(job)
    else if(existsSync(source))local.push(job)
    else pending.push(job)
  }
  console.log(ready.length+' mastered, '+local.length+' local originals, '+pending.length+' missing.')
  for(const kind of ['music','ambience','effect']){
    const cues=pending.filter(j=>j.cue.kind===kind)
    if(cues.length)console.log(kind,cues.reduce((n,j)=>n+j.cue.seconds,0).toFixed(1)+' seconds',cues.map(j=>j.cue.id).join(' '))
  }
  if(mode==='plan')return
  const jobs=mode==='generate'?[...local,...pending]:local
  if(!jobs.length)return
  run('ffmpeg',['-version']);run('ffprobe',['-version'])
  mkdirSync(store,{recursive:true});mkdirSync(destination,{recursive:true})
  for(const {cue,out,source} of jobs){
    if(!existsSync(source)){
      console.log('Requesting',cue.id)
      // No automatic retries. Keep each original before processing so that
      // an interrupted mastering run can resume without buying it twice.
      const audio=await renderCue(cue,process.env.ELEVENLABS_API_KEY)
      writeFileSync(source,audio,{flag:'wx'})
    }
    master(cue,source,out)
    console.log('Prepared',out)
  }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  runBatch(process.argv.slice(2)).catch(error=>{console.error(error.message);process.exitCode=1})
}
