import test from 'node:test'
import assert from 'node:assert/strict'
import {soundtrack} from '../scripts/soundtrack.mjs'
import {requestFor,renderCue} from '../scripts/elevenlabs.mjs'

test('all 40 audio briefs have unique IDs and valid ElevenLabs parameters',()=>{
  assert.equal(new Set(soundtrack.map(c=>c.id)).size,40)
  assert.equal(soundtrack.length,40)
  for(const cue of soundtrack){
    const {url,body}=requestFor(cue)
    assert.equal(new URL(url).origin,'https://api.elevenlabs.io')
    assert.match(cue.id,/^[a-z0-9-]+$/)
    if(cue.kind==='music'){
      assert.equal(new URL(url).pathname,'/v1/music')
      assert.equal(body.force_instrumental,true)
      assert.equal(body.music_length_ms,cue.seconds*1000)
      assert.ok(body.prompt.length<4100)
    }else{
      assert.equal(new URL(url).pathname,'/v1/sound-generation')
      assert.equal(body.loop,cue.kind==='ambience')
      assert.ok(body.duration_seconds>=.5&&body.duration_seconds<=30)
    }
  }
})

test('no provider call without a key, no automatic retries or secret in errors',async()=>{
  let count=0
  const send=async(url,options)=>{
    count++
    assert.equal(options.headers['xi-api-key'],'mock-key')
    assert.equal(options.redirect,'error')
    assert.equal(options.method,'POST')
    assert.ok(!(url+options.body).includes('mock-key'))
    return new Response('mock-key',{status:429})
  }
  await assert.rejects(renderCue(soundtrack[0],undefined,send),/Missing ELEVENLABS_API_KEY/)
  assert.equal(count,0)
  await assert.rejects(renderCue(soundtrack[0],'mock-key',send),e=>e.message.includes('429')&&!e.message.includes('mock-key'))
  assert.equal(count,1)
  await assert.rejects(renderCue(soundtrack[0],'mock-key',async()=>new Response('not audio')),/Expected audio/)
  await assert.rejects(renderCue(soundtrack[0],'mock-key',async()=>new Response('junk',{headers:{'content-type':'audio/mpeg'}})),/Invalid MP3/)
})
